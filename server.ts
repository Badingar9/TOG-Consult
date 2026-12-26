import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config({ path: '.env.local' });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const MODEL_NAME = 'gemini-3.5-flash-lite';
const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 1200;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const DEFAULT_ADMIN_EMAIL = 'togconsult80@gmail.com';
const DEFAULT_EMAIL_FROM = 'TOG Consult <onboarding@resend.dev>';
const NOTIFY_RATE_LIMIT_WINDOW_MS = 10 * 60_000;
const NOTIFY_RATE_LIMIT_MAX_REQUESTS = 5;
const GLOBAL_ASSISTANT_WINDOW_MS = 10 * 60_000;
const GLOBAL_ASSISTANT_MAX_REQUESTS = 150;
const GLOBAL_NOTIFY_WINDOW_MS = 60 * 60_000;
const GLOBAL_NOTIFY_MAX_REQUESTS = 30;
const EMAIL_REGEX = /^[^\s@<>()[\]\\.,;:"]+@[^\s@<>()[\]\\.,;:"]+\.[^\s@<>()[\]\\.,;:"]+$/;
const REF_ID_REGEX = /^[A-Za-z0-9_-]{4,64}$/;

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
- Téléphone / WhatsApp : (+235) 68 13 17 48
- E-mail : togconsult80@gmail.com
- Disponibilités : Lundi au vendredi · Sur rendez-vous
- Confidentialité : engagement strict au secret professionnel ; aucun partage de documents sans accord du client.

Sept expertises proposées :
1. Comptabilité sur Sage : saisie des écritures, suivi des comptes tiers, lettrage clients/fournisseurs, rapprochements bancaires, caisse, balances et états périodiques (Sage Comptabilité i7, Sage Saari, Excel).
2. Paie et déclarations sociales : bulletins de paie mensuels, états récapitulatifs, déclarations sociales CNPS, retenues à la source et écritures de paie (Sage Paie, Excel).
3. Gestion commerciale : paramétrage articles/clients/fournisseurs/dépôts, devis, commandes, livraisons, facturation, stocks et liaison comptable (Sage Gestion commerciale, Sage Comptabilité i7, Excel).
4. États financiers et DSF : travaux de clôture, amortissements/provisions, bilan, compte de résultat, TFT, notes annexes SYSCOHADA, montage de la DSF et assistance au dépôt sur E-Tax.
5. Appui aux projets et ONG : suivi budgétaire, analyse des écarts, conformité des pièces justificatives bailleurs, rapports financiers périodiques et comptabilité analytique projet.
6. Audit et préparation d'audit : revue analytique, contrôle interne (caisse, banque, achats), dossier de révision indexé et suivi des recommandations avant commissaires aux comptes ou auditeurs bailleurs.
7. Conception de projets & micro-plans : rédaction de micro-plans et notes conceptuelles, montage de dossiers de projets pour associations et ONG, cadre logique, indicateurs de suivi, chronogramme et budget prévisionnel détaillé (Word, Excel).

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

const globalAssistantTimestamps: number[] = [];

function isGloballyRateLimited(
  bucket: number[],
  windowMs: number,
  maxRequests: number,
): boolean {
  const now = Date.now();
  while (bucket.length > 0 && now - bucket[0] >= windowMs) {
    bucket.shift();
  }
  if (bucket.length >= maxRequests) {
    return true;
  }
  bucket.push(now);
  return false;
}

function getClientIp(req: Request): string {
  // Relies on Express `trust proxy` = 1 so client-spoofed X-Forwarded-For values are ignored
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function isAllowedOrigin(req: Request): boolean {
  const originHeader = req.headers.origin;
  if (!originHeader) return true;
  try {
    const originHost = new URL(originHeader).host.toLowerCase();
    const forwardedHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim().toLowerCase()
        : '';
    const hostHeader = (req.get('host') || '').trim().toLowerCase();
    if (originHost && (originHost === forwardedHost || originHost === hostHeader)) {
      return true;
    }
    const appUrl = process.env.APP_URL?.trim();
    if (appUrl && appUrl !== 'MY_APP_URL') {
      const appHost = new URL(appUrl).host.toLowerCase();
      if (originHost === appHost) return true;
    }
    return false;
  } catch {
    return false;
  }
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

interface QuoteNotificationPayload {
  referenceId: string;
  fullName: string;
  organization: string;
  email: string;
  phone: string;
  sector: string;
  service: string;
  message: string;
}

const notifyRateBuckets = new Map<string, number[]>();
const globalNotifyTimestamps: number[] = [];

function isNotifyRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (notifyRateBuckets.get(ip) ?? []).filter(
    (ts) => now - ts < NOTIFY_RATE_LIMIT_WINDOW_MS,
  );
  if (timestamps.length >= NOTIFY_RATE_LIMIT_MAX_REQUESTS) {
    notifyRateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  notifyRateBuckets.set(ip, timestamps);

  if (notifyRateBuckets.size > 500) {
    for (const [key, list] of notifyRateBuckets.entries()) {
      const fresh = list.filter((ts) => now - ts < NOTIFY_RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) {
        notifyRateBuckets.delete(key);
      } else {
        notifyRateBuckets.set(key, fresh);
      }
    }
  }
  return false;
}

function stripCrlf(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSafeAdminUrl(): string | null {
  const raw = process.env.APP_URL?.trim();
  if (!raw || raw === 'MY_APP_URL') return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    parsed.hash = 'admin';
    return parsed.toString();
  } catch {
    return null;
  }
}

function validateQuoteNotification(
  raw: unknown,
): QuoteNotificationPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const body = raw as Record<string, unknown>;

  const asTrimmed = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

  const referenceId = asTrimmed(body.referenceId);
  const fullName = stripCrlf(asTrimmed(body.fullName));
  const organization = stripCrlf(asTrimmed(body.organization));
  const email = stripCrlf(asTrimmed(body.email));
  const phone = stripCrlf(asTrimmed(body.phone));
  const sector = stripCrlf(asTrimmed(body.sector));
  const service = stripCrlf(asTrimmed(body.service));
  const message = asTrimmed(body.message);

  if (!REF_ID_REGEX.test(referenceId)) return null;
  if (fullName.length < 2 || fullName.length > 120) return null;
  if (organization.length > 160) return null;
  if (!email && !phone) return null;
  if (email && (email.length > 160 || !EMAIL_REGEX.test(email))) return null;
  if (phone && (phone.length > 40 || phone.replace(/\D/g, '').length < 8)) {
    return null;
  }
  if (sector.length < 2 || sector.length > 80) return null;
  if (service.length < 2 || service.length > 120) return null;
  if (message.length < 15 || message.length > 3000) return null;

  return {
    referenceId,
    fullName,
    organization,
    email,
    phone,
    sector,
    service,
    message,
  };
}

function buildQuoteSummaryEmail(data: QuoteNotificationPayload): {
  subject: string;
  text: string;
  html: string;
} {
  const shortRef = data.referenceId.slice(0, 8).toUpperCase();
  const submittedAt = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Africa/Ndjamena',
  }).format(new Date());

  const adminUrl = getSafeAdminUrl();
  const phoneDigits = data.phone.replace(/\D/g, '');
  const telHref = data.phone
    ? `tel:${data.phone.replace(/[^\d+]/g, '')}`
    : '';
  const whatsappHref =
    phoneDigits.length >= 8
      ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
          `Bonjour ${data.fullName}, suite à votre demande de devis (réf. ${shortRef}) concernant « ${data.service} » sur TOG Consult.`,
        )}`
      : '';

  const subject = `Nouvelle demande de devis [${shortRef}] — ${data.fullName}`;

  const textLines = [
    'Nouvelle demande de devis reçue sur TOG Consult',
    `Référence : ${shortRef}`,
    `Date : ${submittedAt} (N'Djamena)`,
    '',
    `Nom complet : ${data.fullName}`,
    data.organization ? `Organisation : ${data.organization}` : '',
    `Type de structure : ${data.sector}`,
    `Service recherché : ${data.service}`,
    data.phone ? `Téléphone / WhatsApp : ${data.phone}` : '',
    data.email ? `E-mail : ${data.email}` : '',
    '',
    'Message du client :',
    data.message,
    adminUrl ? `\nConsulter dans l'espace admin : ${adminUrl}` : '',
  ].filter(Boolean);

  const safeRow = (label: string, valueHtml: string) =>
    `<tr>
      <td style="padding:10px 12px;border-bottom:1px solid #E5E7EB;font-size:13px;color:#4B5563;width:36%;vertical-align:top;">${escapeHtml(label)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #E5E7EB;font-size:14px;color:#111827;font-weight:600;vertical-align:top;">${valueHtml}</td>
    </tr>`;

  const phoneCell = data.phone
    ? `<a href="${escapeHtml(telHref)}" style="color:#0B1F3A;text-decoration:none;">${escapeHtml(data.phone)}</a>`
    : 'Non renseigné';

  const emailCell = data.email
    ? `<a href="mailto:${escapeHtml(data.email)}" style="color:#0B1F3A;text-decoration:none;">${escapeHtml(data.email)}</a>`
    : 'Non renseigné';

  const actionButtons = [
    adminUrl
      ? `<a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#0B1F3A;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:11px 18px;border-radius:6px;margin-right:8px;margin-bottom:8px;">Ouvrir l'espace admin</a>`
      : '',
    whatsappHref
      ? `<a href="${escapeHtml(whatsappHref)}" style="display:inline-block;background:#0B1F3A;color:#25D366;text-decoration:none;font-size:14px;font-weight:600;padding:11px 18px;border-radius:6px;margin-bottom:8px;">Répondre sur WhatsApp</a>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const html = `<!doctype html>
<html lang="fr">
  <body style="margin:0;padding:24px;background:#F4F4F5;font-family:Arial,Helvetica,sans-serif;color:#111827;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E7EB;border-radius:10px;overflow:hidden;">
      <tr>
        <td style="background:#0B1F3A;padding:22px 24px;color:#FFFFFF;">
          <div style="font-size:12px;letter-spacing:0.8px;text-transform:uppercase;color:#DCE6F4;margin-bottom:4px;">TOG Consult · Notification</div>
          <div style="font-size:20px;font-weight:700;">Nouvelle demande de devis</div>
          <div style="font-size:13px;color:#DCE6F4;margin-top:4px;">Référence ${escapeHtml(shortRef)} · ${escapeHtml(submittedAt)} (N'Djamena)</div>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;border:1px solid #E5E7EB;border-radius:8px;">
            ${safeRow('Nom complet', escapeHtml(data.fullName))}
            ${data.organization ? safeRow('Organisation', escapeHtml(data.organization)) : ''}
            ${safeRow('Type de structure', escapeHtml(data.sector))}
            ${safeRow('Service recherché', escapeHtml(data.service))}
            ${safeRow('Téléphone / WhatsApp', phoneCell)}
            ${safeRow('E-mail', emailCell)}
          </table>

          <div style="margin-top:20px;">
            <div style="font-size:13px;font-weight:700;color:#111827;margin-bottom:8px;">Message du client</div>
            <div style="background:#FAFAFA;border:1px solid #E5E7EB;border-radius:8px;padding:14px 16px;font-size:14px;line-height:1.6;color:#1F2937;white-space:pre-wrap;">${escapeHtml(data.message)}</div>
          </div>

          ${actionButtons ? `<div style="margin-top:22px;">${actionButtons}</div>` : ''}
        </td>
      </tr>
      <tr>
        <td style="padding:14px 24px;background:#FAFAFA;border-top:1px solid #E5E7EB;font-size:12px;color:#6B7280;">
          Message envoyé automatiquement suite à une soumission sur le formulaire de contact TOG Consult.
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return {
    subject,
    text: textLines.join('\n'),
    html,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((req: Request, res: Response, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()',
    );
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (
      IS_PROD &&
      (req.secure || req.headers['x-forwarded-proto'] === 'https')
    ) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains',
      );
    }
    next();
  });

  app.use(express.json({ limit: '32kb' }));

  app.post('/api/notify-quote', async (req: Request, res: Response) => {
    if (!isAllowedOrigin(req)) {
      res.status(403).json({
        sent: false,
        error: 'Origine non autorisée.',
      });
      return;
    }

    const ip = getClientIp(req);
    if (
      isNotifyRateLimited(ip) ||
      isGloballyRateLimited(
        globalNotifyTimestamps,
        GLOBAL_NOTIFY_WINDOW_MS,
        GLOBAL_NOTIFY_MAX_REQUESTS,
      )
    ) {
      res.status(429).json({
        sent: false,
        error: 'Trop de notifications récentes. Veuillez patienter.',
      });
      return;
    }

    const data = validateQuoteNotification(req.body);
    if (!data) {
      res.status(400).json({
        sent: false,
        error: 'Données de demande invalides.',
      });
      return;
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      console.info(
        'RESEND_API_KEY non configurée : e-mail de résumé non envoyé pour la référence',
        data.referenceId.slice(0, 8).toUpperCase(),
      );
      res.json({ sent: false, configured: false });
      return;
    }

    const rawAdminEmail =
      process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL;
    const recipient = EMAIL_REGEX.test(rawAdminEmail)
      ? rawAdminEmail
      : DEFAULT_ADMIN_EMAIL;
    const fromHeader =
      stripCrlf(process.env.EMAIL_FROM || '') || DEFAULT_EMAIL_FROM;

    const emailContent = buildQuoteSummaryEmail(data);

    const payload: Record<string, unknown> = {
      from: fromHeader,
      to: [recipient],
      subject: emailContent.subject,
      text: emailContent.text,
      html: emailContent.html,
    };
    if (data.email) {
      payload.reply_to = data.email;
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10_000),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        console.error(
          'Resend API error:',
          response.status,
          errBody.slice(0, 300),
        );
        res.status(502).json({
          sent: false,
          configured: true,
          error: "Échec de l'envoi de l'e-mail de résumé.",
        });
        return;
      }

      res.json({ sent: true, configured: true });
    } catch (err) {
      console.error('Admin email notification error:', err);
      res.status(502).json({
        sent: false,
        configured: true,
        error: "Impossible de joindre le service d'envoi d'e-mails.",
      });
    }
  });

  app.post('/api/assistant', async (req: Request, res: Response) => {
    if (!isAllowedOrigin(req)) {
      res.status(403).json({
        error: 'Origine non autorisée.',
      });
      return;
    }

    const ip = getClientIp(req);
    if (
      isRateLimited(ip) ||
      isGloballyRateLimited(
        globalAssistantTimestamps,
        GLOBAL_ASSISTANT_WINDOW_MS,
        GLOBAL_ASSISTANT_MAX_REQUESTS,
      )
    ) {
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
