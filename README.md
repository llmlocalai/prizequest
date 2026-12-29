# Prize watch app

One codebase for the web app and the Android and iPhone apps. It shows open tech contests, how far each fact was checked, a plan for each one, and the person's own tracking list. There is no server and no account: contest data is a set of public JSON files, and everything about the person stays on their device.

## Run it
Node 24 or newer.

| Command | What it does |
| --- | --- |
| `npm ci && npm run dev` | Local copy |
| `npm run check` | Unit and data tests, type check, build, then every screen in Chrome (`CHROME=/path` if it is not found) |
| `PRIVATE_WORDS=<file> npm run data -- <research site folder> public/data` | Rebuild the contest data. It writes nothing when a check fails. The file lists names that must never appear. |
| `npm run text -- todo es 60` | Descriptions that still need Spanish (also `fr`, `ar`, `hi`) |
| `npm run text -- add es file.json` | Add translations as `{ "English": "translation" }` |
| `npm run android` | Test app (`android/app/build/outputs/apk/debug`) and store package (`.../bundle/release`) |
| `npm run ios` | Opens Xcode. Needs a Mac. |

## Where things are
- `pipeline/export.mjs` turns the research files into app data, removes private wording and closed contests, and refuses bad data.
- `pipeline/gate.mjs` decides how far a contest is confirmed. **Confirmed** needs an official source, a read date within 14 days, and proof for the deadline, prize, entry rules and submission. Do not loosen it to raise the number.
- `pipeline/corrections.json` replaces a wrong fact, and `pipeline/evidence.json` adds the organiser wording for a fact that had none. Both apply only while the original fact is unchanged.
- `pipeline/shapes.mjs` translates descriptions that follow a fixed pattern, such as theme lists.
- `pipeline/text/*.json` holds translated descriptions by their English wording, so a changed description never shows an old translation. Numbers must match.
- `src/lib` holds scoring, search, plans, storage and phone features. `src/i18n` holds the six languages. `src/ui` holds the screens.
- `src/lib/scene.ts` draws the 3D contest map and the odds board with three.js. It loads only when needed, and every screen also works without 3D.
- `src/lib/visits.ts` counts visits with Vercel Web Analytics, only on the hosted site. Contest addresses, searches and profiles are not sent.
- `vercel.json` holds the build settings and security headers. The browser tests run under the same content policy.

## Daily data
Run `npm run data`, then publish only `public/data/*`. Nothing else has to change. If the script refuses, keep yesterday's data: the app tells people how old it is.

Phone apps carry a copy of the data. Build them with `VITE_DATA_URL=https://prizequest.vercel.app/data/` so that they also download the newest list. That address must be public.

## Stores
- Android: the debug app uses a test key (`android/app/test.keystore`, kept out of the repository; without it Gradle uses its own). For Google Play set `UPLOAD_KEYSTORE`, `UPLOAD_PASSWORD` and `UPLOAD_ALIAS` before `npm run android`, and keep that key safe outside this folder. Raise `versionCode` for each upload.
- iPhone: open the project in Xcode, choose the Apple Developer team, then archive. `app.prizewatch` is the working app id and can change only before the first upload.
