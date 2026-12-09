# Zero-Cost Hosting Guide: GitHub + Vercel + Firebase

This application is configured for **$0/month** production hosting using:
- **GitHub** (Free public or private repository)
- **Vercel Hobby** (Free static SPA hosting + automatic Git deployments)
- **Firebase Spark Plan** (Free Firestore database + Google Sign-In)
- **Google Drive** (Free storage for scanned PDF files)

---

## 1. Push Code to GitHub
Create a new repository on GitHub, then push this project folder:

```bash
git init
git add .
git commit -m "Initial SPM NIWAS Digital Archive setup"
git branch -M main
git remote add origin https://github.com/<your-org-or-username>/<repo-name>.git
git push -u origin main
```

> `firebase-applet-config.json` contains public Firebase Web SDK identifiers (safe for client bundling) and `vercel.json` is already configured for Vite SPA routing.

---

## 2. Deploy on Vercel (Free Hobby Tier)
1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Import your GitHub repository.
3. Vercel automatically detects **Vite** (`npm run build` -> `dist`). Click **Deploy**.
4. Every future `git push` to `main` automatically redeploys your app at zero cost.

---

## 3. Authorize Your Vercel Domain in Firebase
For **Sign in with Google** to work on your deployed Vercel URL:
1. Open the [Firebase Console](https://console.firebase.google.com/project/gen-lang-client-0633855879/authentication/settings).
2. Under **Authentication → Settings → Authorized domains**, click **Add domain**.
3. Add your deployed Vercel domain (e.g., `your-app.vercel.app`).
4. Sign in with `director@spmniwas.in` to access Admin Settings and click **Sync Current Register to Firestore** inside **Google Drive Repository**.
