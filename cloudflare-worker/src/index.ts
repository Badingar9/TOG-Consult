export interface Env {
  GEMINI_API_KEY?: string;
  RESEND_API_KEY?: string;
  ALLOWED_ORIGINS?: string;
  APP_URL?: string;
  ADMIN_NOTIFICATION_EMAIL?: string;
  EMAIL_FROM?: string;
}

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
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

const MODEL_NAME = 'gemini-3.5-flash-lite';
const GEMINI_INTERACTIONS_URL =
  'https://generativelanguage.googleapis.com/v1beta/interactions';
const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 1200;
const MAX_BODY_BYTES = 32_768;

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const GLOBAL_ASSISTANT_WINDOW_MS = 10 * 60_000;
const GLOBAL_ASSISTANT_MAX_REQUESTS = 150;

const NOTIFY_RATE_LIMIT_WINDOW_MS = 10 * 60_000;
const NOTIFY_RATE_LIMIT_MAX_REQUESTS = 5;
const GLOBAL_NOTIFY_WINDOW_MS = 60 * 60_000;
const GLOBAL_NOTIFY_MAX_REQUESTS = 30;

const DEFAULT_ADMIN_EMAIL = 'togconsult80@gmail.com';
const DEFAULT_EMAIL_FROM = 'TOG Consult <onboarding@resend.dev>';
const EMAIL_REGEX =
  /^[^\s@<>()[\]\\.,;:"]+@[^\s@<>()[\]\\.,;:"]+\.[^\s@<>()[\]\\.,;:"]+$/;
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

// Lightweight per-isolate rate limiters (note: Cloudflare WAF/Rate Limiting rules can also be added in the dashboard)
const assistantBuckets = new Map<string, number[]>();
const notifyBuckets = new Map<string, number[]>();
const globalAssistantTimestamps: number[] = [];
const globalNotifyTimestamps: number[] = [];

function checkIpRateLimit(
  map: Map<string, number[]>,
  ip: string,
  windowMs: number,
  maxRequests: number,
): boolean {
  const now = Date.now();
  const timestamps = (map.get(ip) ?? []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    map.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  map.set(ip, timestamps);

  if (map.size > 500) {
    for (const [key, list] of map.entries()) {
      const fresh = list.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) {
        map.delete(key);
      } else {
        map.set(key, fresh);
      }
    }
  }
  return false;
}

function checkGlobalRateLimit(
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

function parseAllowedOrigins(env: Env): Set<string> {
  const raw = env.ALLOWED_ORIGINS || '';
  const origins = new Set<string>();
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        origins.add(parsed.origin);
      }
    } catch {
      // Ignore malformed configured origin
    }
  }
  if (env.APP_URL) {
    try {
      const parsed = new URL(env.APP_URL.trim());
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        origins.add(parsed.origin);
      }
    } catch {
      // Ignore malformed APP_URL
    }
  }
  return origins;
}

function getCorsHeaders(
  request: Request,
  allowedOrigins: Set<string>,
): Record<string, string> {
  const origin = request.headers.get('Origin');
  const headers: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  if (origin && allowedOrigins.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, GET, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Accept';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}

function jsonResponse(
  payload: unknown,
  status: number,
  headers: Record<string, string>,
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...headers,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

async function readJsonBody(request: Request): Promise<unknown | null> {
  const contentLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return null;
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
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

function getSafeAdminUrl(env: Env): string | null {
  const raw = env.APP_URL?.trim();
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

function buildQuoteSummaryEmail(
  data: QuoteNotificationPayload,
  env: Env,
): { subject: string; text: string; html: string } {
  const shortRef = data.referenceId.slice(0, 8).toUpperCase();
  const submittedAt = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Africa/Ndjamena',
  }).format(new Date());

  const adminUrl = getSafeAdminUrl(env);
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

  return { subject, text: textLines.join('\n'), html };
}

function extractOutputTextFromInteraction(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const record = payload as Record<string, unknown>;
  if (typeof record.output_text === 'string' && record.output_text.trim()) {
    return record.output_text.trim();
  }
  const outputs = Array.isArray(record.outputs) ? record.outputs : [];
  const steps = Array.isArray(record.steps) ? record.steps : [];

  const textParts: string[] = [];
  for (let i = outputs.length - 1; i >= 0; i--) {
    const item = outputs[i] as Record<string, unknown>;
    if (item && item.type === 'text' && typeof item.text === 'string') {
      textParts.push(item.text);
    }
  }
  if (textParts.length > 0) {
    return textParts.reverse().join('').trim();
  }

  const stepTexts: string[] = [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i] as Record<string, unknown>;
    if (!step) continue;
    if (step.type === 'user_input') break;
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (let j = step.content.length - 1; j >= 0; j--) {
        const content = step.content[j] as Record<string, unknown>;
        if (
          content &&
          content.type === 'text' &&
          typeof content.text === 'string'
        ) {
          stepTexts.push(content.text);
        }
      }
    }
  }
  return stepTexts.reverse().join('').trim();
}

async function handleNotifyQuote(
  request: Request,
  env: Env,
  headers: Record<string, string>,
): Promise<Response> {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (
    checkIpRateLimit(
      notifyBuckets,
      ip,
      NOTIFY_RATE_LIMIT_WINDOW_MS,
      NOTIFY_RATE_LIMIT_MAX_REQUESTS,
    ) ||
    checkGlobalRateLimit(
      globalNotifyTimestamps,
      GLOBAL_NOTIFY_WINDOW_MS,
      GLOBAL_NOTIFY_MAX_REQUESTS,
    )
  ) {
    return jsonResponse(
      { sent: false, error: 'Trop de notifications récentes. Veuillez patienter.' },
      429,
      headers,
    );
  }

  const body = await readJsonBody(request);
  const data = validateQuoteNotification(body);
  if (!data) {
    return jsonResponse(
      { sent: false, error: 'Données de demande invalides.' },
      400,
      headers,
    );
  }

  const apiKey = env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return jsonResponse({ sent: false, configured: false }, 200, headers);
  }

  const rawAdminEmail =
    env.ADMIN_NOTIFICATION_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL;
  const recipient = EMAIL_REGEX.test(rawAdminEmail)
    ? rawAdminEmail
    : DEFAULT_ADMIN_EMAIL;
  const fromHeader = stripCrlf(env.EMAIL_FROM || '') || DEFAULT_EMAIL_FROM;
  const emailContent = buildQuoteSummaryEmail(data, env);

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
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error('Resend API rejected email', res.status, errText.slice(0, 300));
      return jsonResponse(
        {
          sent: false,
          configured: true,
          error: "Échec de l'envoi de l'e-mail de résumé.",
        },
        502,
        headers,
      );
    }

    return jsonResponse({ sent: true, configured: true }, 200, headers);
  } catch {
    return jsonResponse(
      {
        sent: false,
        configured: true,
        error: "Impossible de joindre le service d'envoi d'e-mails.",
      },
      502,
      headers,
    );
  }
}

async function handleAssistant(
  request: Request,
  env: Env,
  headers: Record<string, string>,
): Promise<Response> {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (
    checkIpRateLimit(
      assistantBuckets,
      ip,
      RATE_LIMIT_WINDOW_MS,
      RATE_LIMIT_MAX_REQUESTS,
    ) ||
    checkGlobalRateLimit(
      globalAssistantTimestamps,
      GLOBAL_ASSISTANT_WINDOW_MS,
      GLOBAL_ASSISTANT_MAX_REQUESTS,
    )
  ) {
    return jsonResponse(
      {
        error:
          'Trop de messages envoyés en peu de temps. Merci de patienter une minute.',
      },
      429,
      headers,
    );
  }

  const rawBody = (await readJsonBody(request)) as
    | { messages?: unknown }
    | null;
  const messages = validateMessages(rawBody?.messages);
  if (!messages) {
    return jsonResponse(
      {
        error: 'Veuillez saisir une question valide (1 200 caractères maximum).',
      },
      400,
      headers,
    );
  }

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return jsonResponse(
      {
        error:
          "L'assistant IA n'est pas encore configuré. Vous pouvez poser votre question via le formulaire de contact ou sur WhatsApp.",
      },
      503,
      headers,
    );
  }

  const prompt = buildConversationPrompt(messages);
  const wantsStream = (request.headers.get('Accept') || '').includes(
    'text/event-stream',
  );

  try {
    const upstream = await fetch(GEMINI_INTERACTIONS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: wantsStream ? 'text/event-stream' : 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        input: prompt,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'minimal' },
        stream: wantsStream,
        store: false,
      }),
    });

    if (!upstream.ok) {
      if (upstream.status === 429) {
        return jsonResponse(
          {
            error:
              'Le service est temporairement saturé. Réessayez dans quelques instants ou contactez-nous via WhatsApp.',
          },
          429,
          headers,
        );
      }
      if (upstream.status === 400 || upstream.status === 403) {
        return jsonResponse(
          {
            error:
              "La configuration de l'assistant IA est actuellement indisponible. Merci de nous contacter via le formulaire ou WhatsApp.",
          },
          502,
          headers,
        );
      }
      return jsonResponse(
        {
          error:
            "Une erreur est survenue lors de la réponse de l'assistant. Réessayez dans un instant.",
        },
        502,
        headers,
      );
    }

    if (!wantsStream) {
      const data = await upstream.json();
      const reply = extractOutputTextFromInteraction(data);
      if (!reply) {
        return jsonResponse(
          {
            error:
              "L'assistant n'a pas pu formuler de réponse. Reformulez votre question ou contactez-nous directement.",
          },
          502,
          headers,
        );
      }
      return jsonResponse({ reply }, 200, headers);
    }

    if (!upstream.body) {
      return jsonResponse(
        { error: 'Flux de réponse indisponible. Réessayez dans un instant.' },
        502,
        headers,
      );
    }

    const upstreamReader = upstream.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let buffer = '';
        let streamedText = false;

        const sendEvent = (payload: Record<string, unknown>) => {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
          );
        };

        try {
          while (true) {
            const { done, value } = await upstreamReader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const frames = buffer.split('\n\n');
            buffer = frames.pop() ?? '';

            for (const frame of frames) {
              const dataLine = frame
                .split('\n')
                .find((l) => l.startsWith('data:'));
              if (!dataLine) continue;
              const rawJson = dataLine.slice(5).trim();
              if (!rawJson || rawJson === '[DONE]') continue;

              let event: {
                event_type?: string;
                delta?: { type?: string; text?: string };
              };
              try {
                event = JSON.parse(rawJson);
              } catch {
                continue;
              }

              if (
                event.event_type === 'step.delta' &&
                event.delta?.type === 'text' &&
                event.delta.text
              ) {
                streamedText = true;
                sendEvent({ delta: event.delta.text });
              }
            }
          }

          if (!streamedText) {
            sendEvent({
              error:
                "L'assistant n'a pas pu formuler de réponse. Reformulez votre question ou contactez-nous directement.",
            });
          } else {
            sendEvent({ done: true });
          }
        } catch {
          sendEvent({
            error:
              "Une erreur est survenue lors de la réponse de l'assistant. Réessayez dans un instant.",
          });
        } finally {
          controller.close();
        }
      },
      async cancel() {
        await upstreamReader.cancel().catch(() => {});
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        ...headers,
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch {
    return jsonResponse(
      {
        error:
          "Une erreur est survenue lors de la réponse de l'assistant. Réessayez dans un instant.",
      },
      502,
      headers,
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const allowedOrigins = parseAllowedOrigins(env);
    const corsHeaders = getCorsHeaders(request, allowedOrigins);
    const origin = request.headers.get('Origin');

    if (request.method === 'OPTIONS') {
      if (!origin || !allowedOrigins.has(origin)) {
        return new Response(null, { status: 403, headers: corsHeaders });
      }
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (url.pathname === '/health' && request.method === 'GET') {
      return jsonResponse({ ok: true }, 200, corsHeaders);
    }

    if (origin && !allowedOrigins.has(origin)) {
      return jsonResponse(
        { error: 'Origine non autorisée.' },
        403,
        corsHeaders,
      );
    }

    if (url.pathname === '/api/assistant' && request.method === 'POST') {
      return handleAssistant(request, env, corsHeaders);
    }

    if (url.pathname === '/api/notify-quote' && request.method === 'POST') {
      return handleNotifyQuote(request, env, corsHeaders);
    }

    return jsonResponse({ error: 'Route introuvable.' }, 404, corsHeaders);
  },
};
