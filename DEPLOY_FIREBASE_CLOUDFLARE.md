# Déploiement TOG Consult — Firebase Hosting + Cloudflare Workers (100 % gratuit, sans carte bancaire)

Architecture :
- **Frontend (React + Vite)** → **Firebase Hosting** (plan Spark, sans veille)
- **Base de données & Auth admin** → **Firebase Firestore & Auth** (déjà configurés)
- **API dynamique (`/api/assistant` et `/api/notify-quote`)** → **Cloudflare Workers** (100 000 requêtes/jour gratuites, sans veille, sans carte bancaire)

---

## Étape 1 — Déployer le Cloudflare Worker (API IA + E-mails)

1. Créez un compte gratuit sur [dash.cloudflare.com](https://dash.cloudflare.com) (sans carte bancaire).
2. Dans un terminal à la racine du projet :

```bash
cd cloudflare-worker
npx wrangler login
```

3. Ajoutez vos clés secrètes (elles restent stockées de façon chiffrée chez Cloudflare, jamais dans le code) :

```bash
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put RESEND_API_KEY
```

4. Déployez le Worker :

```bash
npx wrangler deploy
```

5. Notez l'URL affichée, par exemple :
   `https://tog-consult-api.<votre-sous-domaine>.workers.dev`
6. Testez rapidement : ouvrez `https://tog-consult-api.<votre-sous-domaine>.workers.dev/health` → vous devez voir `{"ok":true}`.

---

## Étape 2 — Construire et déployer le site sur Firebase Hosting

1. Revenez à la racine du projet et créez un fichier `.env.production` (ignoré par Git) :

```env
VITE_API_BASE_URL=https://tog-consult-api.<votre-sous-domaine>.workers.dev
```

2. Générez le build de production :

```bash
npm run build
```

3. Connectez-vous à Firebase CLI et déployez le site :

```bash
npx firebase-tools login
npx firebase-tools deploy --only hosting
```

Votre site sera en ligne sur :
- `https://gen-lang-client-0907657788.web.app`
- `https://gen-lang-client-0907657788.firebaseapp.com`

---

## Étape 3 — Vérifications finales

1. **Domaines autorisés Firebase Auth** : dans Firebase Console → **Authentication → Settings → Authorized domains**, vérifiez que `gen-lang-client-0907657788.web.app` et `gen-lang-client-0907657788.firebaseapp.com` (ainsi que votre domaine personnalisé si vous en ajoutez un) sont présents.
2. **Domaine personnalisé (optionnel)** : si vous reliez un domaine comme `https://togconsult.td`, ajoutez-le dans `ALLOWED_ORIGINS` (et `APP_URL`) dans `cloudflare-worker/wrangler.toml`, puis relancez `npx wrangler deploy`.
3. **E-mails Resend** : tant que vous utilisez `onboarding@resend.dev`, Resend n'envoie les notifications qu'à l'adresse e-mail propriétaire de votre compte Resend. Pour envoyer vers n'importe quelle adresse, vérifiez votre domaine dans Resend et mettez à jour `EMAIL_FROM` dans `cloudflare-worker/wrangler.toml`.
4. **Règles Firestore** : pour redéployer vos règles si vous les modifiez plus tard :
   `npx firebase-tools deploy --only firestore:rules`
