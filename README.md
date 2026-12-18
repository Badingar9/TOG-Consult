# TOG Consult

Corporate website, blog, administration workspace, and AI assistant for **TOG Consult** (Togyanouba Baringaye) — accounting, payroll, DSF, tax declarations (E-Tax), NGO financial support, and audit preparation based in N'Djamena, Chad.

Built in French for clients across Chad and the OHADA/SYSCOHADA zone.

---

## Features

### Public Website
- **Home (`#accueil`)**: Editorial hero, overview of six core accounting services, commitments and confidentiality statement, target sectors, mastered software tools with custom vector icons, process steps, FAQ accordion, and direct contact / WhatsApp CTAs.
- **Services (`#services`)**: Filterable catalog covering *Comptabilité sur Sage*, *Paie et déclarations sociales*, *Gestion commerciale*, *États financiers et DSF*, *Appui aux projets et ONG*, and *Audit et préparation d'audit*, plus the full FAQ.
- **About (`#a-propos`)**: Practice presentation, working principles, detailed software matrix (Sage Saari, Sage Comptabilité i7, Sage Paie, Sage Gestion commerciale, Excel), and confidentiality pledge.
- **Blog (`#blog` / `#blog/<slug>`)**: Public articles fetched from Cloud Firestore with category filtering, search (title, excerpt, category, target audience), reading time, target audience metadata, safe rich-text rendering (`ArticleBody`), and full article reader view.
- **Contact & Quote Request (`#contact`)**: Validated quote request form stored directly in Cloud Firestore with reference confirmation and direct WhatsApp / email follow-up options.
- **Legal (`#mentions-legales`, `#confidentialite`)**: Regulatory notices and privacy policy.

### Administration Workspace (`#admin`)
- Protected by **Firebase Authentication (Google Sign-In)** and enforced by **`firestore.rules`**.
- **Quote Requests Management**: KPI counters, search and status filters (`nouveau`, `en_cours`, `traite`, `archive`), internal notes, inline delete confirmation, and quick WhatsApp / email links.
- **Blog CMS**: Create, edit, publish/unpublish, preview, and delete articles with:
  - Dedicated metadata fields: **Catégorie**, **Public cible** (with preset suggestions), and **Temps de lecture**.
  - Safe formatting toolbar (bold, italic, subheadings, bullet lists, and text colors — rendered purely with React JSX, no `dangerouslySetInnerHTML`).
  - Local cover image upload from desktop or mobile (JPG, PNG, WebP) with automatic resizing/compression, preview thumbnail, change/remove controls, built-in cover presets, and optional external `https://` URL support. Uploads target Firebase Storage and gracefully fall back to a compact compressed inline image when Storage rules are not enabled.

### Floating AI Assistant
- Bottom-right chat widget powered by a server-side Express endpoint (`POST /api/assistant`) calling the **Gemini API (`@google/genai`)** with **`gemini-3.5-flash-lite`** and **Server-Sent Events (SSE)** streaming for low-latency replies.
- Answers visitor questions in French about TOG Consult's services, Sage tools, payroll, DSF, E-Tax, NGO support, audits, and quote workflow, with starter prompts and direct escalation links to Contact and WhatsApp.
- Includes server-side input validation and per-IP rate limiting. The API key stays strictly on the server.

### Typography & Icons
- Unified sans-serif typography using **Instrument Sans** (`400`–`700`).
- Zero-dependency inline SVG icons (`ToolIcon`) for **Sage Saari**, **Sage Comptabilité i7**, **Sage Paie**, **Sage Gestion commerciale**, **Microsoft Excel**, and **E-Tax**.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js (v22+), Express 4, `tsx` (development server with Vite middleware)
- **Database, Auth & Storage**: Firebase (Authentication, Cloud Firestore, Cloud Storage)
- **AI**: Google GenAI SDK (`@google/genai` Interactions API with SSE streaming)

---

## Project Structure

```text
├── server.ts                    # Express + Vite server and /api/assistant SSE route
├── index.html                   # HTML entry point, meta tags, Instrument Sans font
├── vite.config.ts               # Vite configuration and static asset copy plugin
├── tsconfig.json                # TypeScript configuration
├── package.json                 # Scripts and dependencies
├── .env.example                 # Environment variable template
├── firestore.rules              # Cloud Firestore security rules
├── firebase-blueprint.json      # Firestore data model blueprint
├── firebase-applet-config.json  # Firebase client configuration (project-specific)
└── src/
    ├── main.tsx                 # React root mount
    ├── App.tsx                  # Hash-based client routing
    ├── index.css                # Tailwind v4 theme tokens and base styles
    ├── assets/                  # Local editorial images
    ├── data/
    │   └── siteContent.ts       # Services, commitments, tools, FAQs, contact info
    ├── lib/
    │   ├── firebase.ts          # Firebase app, Auth, Firestore, and Storage init
    │   ├── firestoreService.ts  # CRUD queries, validation, and data mappers
    │   └── imageUpload.ts       # Image compression, Storage upload, and inline fallback
    ├── components/
    │   ├── Layout.tsx           # Header, navigation, footer, and AI assistant mount
    │   ├── AiAssistantWidget.tsx# Floating streaming AI chat panel
    │   ├── ArticleBody.tsx      # Safe rich-text parser for blog articles
    │   ├── ToolIcon.tsx         # Vector icons for Sage, Excel, and E-Tax
    │   ├── FaqAccordion.tsx     # Accessible FAQ accordion
    │   ├── SafeImage.tsx        # Image wrapper with error fallback
    │   └── ErrorBoundary.tsx    # React error boundary
    └── pages/
        ├── HomePage.tsx
        ├── ServicesPage.tsx
        ├── AboutPage.tsx
        ├── BlogPage.tsx
        ├── ContactPage.tsx
        ├── LegalPage.tsx
        └── AdminPage.tsx
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 22.0.0` (required for `npm start` running `node server.ts` directly)
- **npm**
- A **Gemini API key** (for the AI assistant)
- A **Firebase project** with Authentication (Google provider) and Cloud Firestore enabled (and optionally Cloud Storage for cover images)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your-gemini-api-key"
APP_URL="http://localhost:3000"
```

> **Security note:** Never commit `.env` or expose `GEMINI_API_KEY` in client-side code. The server reads both `.env.local` and `.env` (without overriding variables already set in the runtime environment).

### 3. Configure Firebase

Ensure `firebase-applet-config.json` points to your Firebase project and deploy the Firestore security rules defined in `firestore.rules` before using the Contact form, Blog, or Admin workspace.

To grant admin access to additional Google accounts, update the authorization rules in `firestore.rules` and the admin check in `src/lib/firebase.ts`.

### 4. Run in development

```bash
npm run dev
```

The Express server starts with Vite middleware on `http://localhost:3000`.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the development server (`tsx server.ts`) on port `3000`. |
| `npm run build` | Builds the frontend production bundle into `dist/`. |
| `npm run start` | Runs the production server (`node server.ts`) serving `dist/` and `/api/assistant`. |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`). |
| `npm run preview` | Previews the built frontend with Vite. |
| `npm run clean` | Removes build artifacts (`dist`, `server.js`). |

---

## Deployment

1. Set `NODE_ENV=production` and `GEMINI_API_KEY` in your hosting environment.
2. Build the frontend:
   ```bash
   npm run build
   ```
3. Start the server:
   ```bash
   npm run start
   ```
   The server listens on `process.env.PORT` (defaults to `3000`), serves static assets from `dist/`, handles SPA fallback routes, and exposes `POST /api/assistant`.

---

## License

Private project for **TOG Consult** — all content, branding, and editorial assets belong to Togyanouba Baringaye.
