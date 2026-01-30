# WorkStudio Deployment

## Local setup
1) Install Node.js LTS and Firebase CLI.
2) Copy `.env.example` to `.env` and fill Firebase config.
3) (Recommended) Use Functions proxy:
   - Set secret: `firebase functions:secrets:set GEMINI_API_KEY`
   - Ensure `VITE_USE_FUNCTIONS=true` in root `.env`.

## Install and run
```bash
npm install
npm --prefix functions install
npm run dev
```

## Build and deploy
```bash
npm run build
firebase login
firebase deploy --only hosting,functions,firestore
```

## Notes
- Replace the Firebase project id in `.github/workflows/firebase-deploy.yml` if needed.
- Add `FIREBASE_SERVICE_ACCOUNT` secret in GitHub Actions.
- Generate PNG icons for PWA (`public/icon-192.png`, `public/icon-512.png`).
