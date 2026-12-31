# Daily Tracker

A small personal tracker for sleep, energy, steps, workouts, eating, protein, fibre, supplements, habits and menstrual cycle phase. It runs in the browser and installs to a phone home screen. There is no account and no server.

## Privacy

All data is stored in your browser (localStorage) on the device you use. Nothing is sent anywhere. This repo contains no personal data. Because data is per device, use Settings > Save backup regularly. To move to a new phone, save a backup and import it there.

## Put it on GitHub Pages

1. Create a new public repository under your account, for example `daily-tracker`.
2. Upload every file in this folder to the repository root (keep the `js`, `icons` folders and the `.nojekyll` file).
3. In the repository go to Settings > Pages, set Source to "Deploy from a branch", branch `main`, folder `/ (root)`, then Save.
4. After a minute the app is at `https://<your-username>.github.io/<repo-name>/`.

## Install on your phone

Open the link in Safari (iPhone) or Chrome (Android), then use Share > Add to Home Screen.

## First run

Open Settings > Data > Import, choose `rachel-data-import.json` and pick Merge. Keep that file private and out of the repo.

## Editing the app

- Workout types, supplements and habits are edited in Settings. Rename, archive or delete as you go.
- Cycle length, period length and luteal length are in Settings. Log each period start so phases stay accurate.
- After changing any file, bump `VERSION` in `sw.js` so phones fetch the update.

## Cycle guidance

Phase notes are paraphrased from Dr Stacy Sims' public articles and the supplied ROAR resource pack. They are prompts, not rules, and not medical advice. Sims now suggests training by readiness (sleep, energy) and tracking about three cycles before reading a pattern.
