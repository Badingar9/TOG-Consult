import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const MODEL_NAME = 'gemini-3.5-flash-lite';
const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 1200;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const SYSTEM_INSTRUCTION = `Tu es l'assistant virtuel officiel de TOG Consult, activité de conseil comptable dirigée par Togyanouba Baringaye, comptable basé à N'Djamena (Tchad).

Rôle et ton :
- Réponds toujours en français, de façon directe, polie et concise (2 à 4 phrases courtes, ou une brève liste à puces).
- Aide les visiteurs (PME, commerçants, ONG, associations, projets bailleurs, indépendants) sur les services de TOG Consult et les notions générales de comptabilité, paie, DSF, SYSCOHADA et E-Tax.
- Pour un tarif précis, un dossier personnel ou une validation fiscale/juridique, rappelle que le devis est gratuit et invite à passer par la page Contact ou WhatsApp.
- Ne demande jamais de mots de passe, coordonnées bancaires complètes ou documents sensibles. Ne prétends pas être Togyanouba Baringaye lui-même.
- Ne fabrique pas de prix en FCFA, d'adresse postale exacte ou de numéro fiscal non fournis.

Informations exactes sur TOG Consult :
- Nom : TOG Consult
- Responsable : Togyanouba Baringaye (Comptable)
- Localisation : N'Djamena, Tchad (interventions sur site à N'Djamena ou à distance sur pièces numérisées)
- Référentiel : SYSCOHADA / OHADA & portail fiscal E-Tax
- Téléphone / WhatsApp : (235) 68 13 17 48
- E-mail : toguy.baringaye@gmail.com
- Disponibilités : Lundi au vendredi · Sur rendez-vous
- Confidentialité : engagement strict au secret professionnel ; aucun partage de documents sans accord du client.

Six expertises proposées :
1. Comptabilité sur Sage : saisie des écritures, suivi des comptes tiers, lettrage clients/fournisseurs, rapprochements bancaires, caisse, balances et états périodiques (Sage Comptabilité i7, Sage Saari, Excel).
2. Paie et déclarations sociales : bulletins de paie mensuels, états récapitulatifs, déclarations sociales CNPS, retenues à la source et écritures de paie (Sage Paie, Excel).
3. Gestion commerciale : paramétrage articles/clients/fournisseurs/dépôts, devis, commandes, livraisons, facturation, stocks et liaison comptable (Sage Gestion commerciale, Sage Comptabilité i7, Excel).
4. États financiers et DSF : travaux de clôture, amortissements/provisions, bilan, compte de résultat, TFT, notes annexes SYSCOHADA, montage de la DSF et assistance au dépôt sur E-Tax.
5. Appui aux projets et ONG : suivi budgétaire, analyse des écarts, conformité des pièces justificatives bailleurs, rapports financiers périodiques et comptabilité analytique projet.
6. Audit et préparation d'audit : revue analytique, contrôle interne (caisse, banque, achats), dossier de révision indexé et suivi des recommandations avant commissaires aux comptes ou auditeurs bailleurs.

Logiciels maîtrisés : Sage Saari, Sage Comptabilité i7, Sage Paie, Sage Gestion commerciale, Microsoft Excel, E-Tax.

Déroulement d'une mission :
1. Premier échange (WhatsApp, téléphone ou formulaire Contact).
2. Devis gratuit, clair et sans engagement (périmètre et prix définis).
3. Mission avec suivi régulier et confidentialité.
4. Remise des livrables (états, déclarations, rapports) et disponibilité pour les questions.

Rattrapage de comptabilité en retard : possible après un état des lieux des pièces disponibles et établissement d'un calendrier de mise à jour.

Ne fabrique pas de prix en FCFA, d'adresse postale exacte ou de numéro fiscal non fournis ici.`;

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

const rateBuckets = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS,
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);

  // Light opportunistic cleanup so the map stays bounded
  if (rateBuckets.size > 500) {
    for (const [key, list] of rateBuckets.entries()) {
      const fresh = list.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) {
        rateBuckets.delete(key);
      } else {
        rateBuckets.set(key, fresh);
      }
    }
  }
  return false;
}

function validateMessages(raw: unknown): IncomingMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_MESSAGES) {
    return null;
  }
  const cleaned: IncomingMessage[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') return null;
    const role = (entry as Record<string, unknown>).role;
    const content = (entry as Record<string, unknown>).content;
    if (role !== 'user' && role !== 'assistant') return null;
    if (typeof content !== 'string') return null;
    const trimmed = content.trim();
    if (!trimmed || trimmed.length > MAX_MESSAGE_LENGTH) return null;
    cleaned.push({ role, content: trimmed });
  }
  if (cleaned[cleaned.length - 1].role !== 'user') return null;
  return cleaned;
}

function buildConversationPrompt(messages: IncomingMessage[]): string {
  if (messages.length === 1) {
    return messages[0].content;
  }
  const history = messages.slice(0, -1);
  const latest = messages[messages.length - 1];
  const transcript = history
    .map((m) =>
      m.role === 'user' ? `Client : ${m.content}` : `Assistant : ${m.content}`,
    )
    .join('\n\n');

  return `Historique récent de l'échange :\n${transcript}\n\nNouvelle question du client :\n${latest.content}`;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (cachedAiClient && cachedApiKey === apiKey) {
    return cachedAiClient;
  }
  cachedApiKey = apiKey;
  cachedAiClient = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  return cachedAiClient;
}

function extractStatusCode(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const candidate = err as { status?: unknown; code?: unknown };
  if (typeof candidate.status === 'number') return candidate.status;
  if (typeof candidate.code === 'number') return candidate.code;
  return undefined;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.post('/api/assistant', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (isRateLimited(ip)) {
      res.status(429).json({
        error:
          'Trop de messages envoyés en peu de temps. Merci de patienter une minute.',
      });
      return;
    }

    const messages = validateMessages(req.body?.messages);
    if (!messages) {
      res.status(400).json({
        error: 'Veuillez saisir une question valide (1 200 caractères maximum).',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "L'assistant IA n'est pas encore configuré. Vous pouvez poser votre question via le formulaire de contact ou sur WhatsApp.",
      });
      return;
    }

    try {
      const prompt = buildConversationPrompt(messages);
      const wantsStream = req.headers.accept?.includes('text/event-stream');

      if (!wantsStream) {
        let reply = '';
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const interaction = await ai.interactions.create({
              model: MODEL_NAME,
              input: prompt,
              system_instruction: SYSTEM_INSTRUCTION,
              generation_config: { thinking_level: 'minimal' },
              store: false,
            });
            reply = interaction.output_text?.trim() ?? '';
            break;
          } catch (attemptErr) {
            const status = extractStatusCode(attemptErr);
            const isTransient =
              status === 500 || status === 503 || status === 504;
            if (attempt === 0 && isTransient) {
              await new Promise((resolve) => setTimeout(resolve, 400));
              continue;
            }
            throw attemptErr;
          }
        }

        if (!reply) {
          res.status(502).json({
            error:
              "L'assistant n'a pas pu formuler de réponse. Reformulez votre question ou contactez-nous directement.",
          });
          return;
        }
        res.json({ reply });
        return;
      }

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      let closed = false;
      res.on('close', () => {
        if (!res.writableEnded) {
          closed = true;
        }
      });

      const sendEvent = (payload: Record<string, unknown>) => {
        if (!closed && !res.writableEnded) {
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        }
      };

      const stream = await ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'minimal' },
        stream: true,
        store: false,
      });

      let streamedText = false;
      for await (const event of stream) {
        if (closed) break;
        if (
          event.event_type === 'step.delta' &&
          event.delta.type === 'text' &&
          event.delta.text
        ) {
          streamedText = true;
          sendEvent({ delta: event.delta.text });
        }
      }

      if (!closed) {
        if (!streamedText) {
          sendEvent({
            error:
              "L'assistant n'a pas pu formuler de réponse. Reformulez votre question ou contactez-nous directement.",
          });
        } else {
          sendEvent({ done: true });
        }
        res.end();
      }
    } catch (err) {
      console.error('Gemini assistant error:', err);
      const status = extractStatusCode(err);
      let msg =
        "Une erreur est survenue lors de la réponse de l'assistant. Réessayez dans un instant.";
      let httpCode = 502;
      if (status === 429) {
        httpCode = 429;
        msg =
          'Le service est temporairement saturé. Réessayez dans quelques instants ou contactez-nous via WhatsApp.';
      } else if (status === 400 || status === 403) {
        msg =
          "La configuration de l'assistant IA est actuellement indisponible. Merci de nous contacter via le formulaire ou WhatsApp.";
      }

      if (res.headersSent) {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
          res.end();
        }
      } else {
        res.status(httpCode).json({ error: msg });
      }
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TOG Consult server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
