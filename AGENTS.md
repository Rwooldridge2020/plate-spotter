# Plate Spotter

Offline-only Expo / React Native (TypeScript) game. After install it makes no network calls, has no accounts, and talks to no remote service. Players mark car plates, truck plates, or both on a map and a list; the score is derived from that on-device state.

## How the repo is actually laid out

There is one screen. `index.ts` registers `App.tsx` as the root component. This project does not use Expo Router, and there is no `src/app/` tree.

- `App.tsx` — trip state, Map/List toggle, score panel, bonus pop-ups, local persistence, share, and the theme picker.
- `share/` — web-only map image capture and sharing (native uses view-shot + expo-sharing in `App.tsx`).
- `components/` — presentational UI (map, lists, score, menu, about, pop-ups, zoom).
- `data/` — the 61 regions, tap cycle, score, hidden bonuses, themes, map geometry, zoom, and the AsyncStorage format. Jest tests live in `data/__tests__/`.
- `assets/` — app icons and theme pattern PNGs.
- `scripts/` — offline checks that the region list and map paths match the rules.

Saved trips use the AsyncStorage key `plate-spotter/persisted-v1` (`data/persistence.ts`). Do not rename it; existing installs would lose their trip and high score.

`ios/` and `android/` are not in the repo. Expo generates them (Continuous Native Generation). Do not create or edit them by hand; configure native behavior in `app.json` and config plugins.

The web build is `npx expo export -p web` (output directory `dist/`). Netlify deploys from `main`. There is no EAS project and no over-the-air update setup in this repo.

The installed Expo SDK is the `expo` version in `package.json`. Before calling an Expo or React Native API, read that SDK's docs at `https://docs.expo.dev/versions/v<major>.0.0/`. Do not add `expo-updates`.

## Rules for coding agents

- Offline only. No network calls, logins, OTA updates, or remote databases.
- Keep it simple. Use mainstream libraries, and install them with `npx expo install` so versions stay compatible with this SDK. Do not add screens, settings, or mechanics that are not specified.
- All 61 regions (50 US states + DC + 10 Canadian provinces) must stay present. Never hardcode a partial region list.
- Never invent scoring, colors, or region lists. The Notion page [Game Rules & Data (Source of Truth)](https://www.notion.so/3fda5f1e9a3181549ff8c5dfbfce8a30) is the source of truth. If a number or name is not on that page, stop and ask instead of guessing.
- Work on a branch, with one pull request per task. Never push to `main`. Netlify deploys from `main`; merging the PR is the approval.
- Before opening or updating a PR, run all of these and do not open the PR until every one passes:

  ```bash
  npx expo lint
  npx tsc --noEmit
  npm test
  npx expo export -p web
  ```

  GitHub Actions runs the same four commands on pull requests into `main` and on pushes to `main` (`.github/workflows/ci.yml`). The workflow uses Node LTS, `npm ci` with the npm cache, and no secrets. It does not deploy.

- Commit messages use the format `Task N: description`, where N is the task's Order in the Notion Tasks database.

## Leave these alone unless a task says otherwise

- `app.json` has no `ios.bundleIdentifier` and no `android.package`. Do not add them as part of a rename; that would mint a new native app identity.
- Do not change the AsyncStorage key, share-image filename, or region / score / color data to match a rename.
