# Padel Americano — Timed Tournament Runner

A mobile-first, 100% client-side web application for running timed Padel Americano tournaments (defaults to 11 players, 2 courts, 8 rounds, 10 minutes per round) with `localStorage` persistence, Web Audio API end-of-round chimes, balanced partner/opponent rotation, optional Round 8 Championship Finale, and fair Average-Points-Per-Game standings.

## Local Development

```bash
npm install
npm run dev
```

## Tests & Production Build

```bash
npm test
npm run build
```

## Hosting on GitHub Pages

This project includes `.github/workflows/deploy.yml` and uses `base: './'` in `vite.config.ts`, so it works under any GitHub Pages repository URL.

1. Create a new repository on GitHub (e.g. `padel-americano`).
2. Initialize and push this folder to `main`:
   ```bash
   git init -b main
   git add .
   git commit -m "Initial Padel Americano app"
   git remote add origin https://github.com/<your-username>/padel-americano.git
   git push -u origin main
   ```
3. In GitHub: **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**.
4. Once the workflow completes, your app is live at `https://<your-username>.github.io/padel-americano/`.
