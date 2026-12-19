# JuleSpil – arbejdsregler for Claude Code

Julespils-app til telefon, iPad og bærbar (Vite + React + TypeScript, ingen server, alt i localStorage). Live: https://troelssn.github.io/JuleSpil/ via GitHub Pages ved merge til `main`.

## Arbejdsgang

1. Lav en branch, aldrig direkte på `main`. Ændringer kommer ind via PR, og ejeren merger.
2. Skriv eller ret tests sammen med koden (se nedenfor).
3. Kør alt lokalt: `npm run lint`, `npx tsc -b`, `npm test`, `npm run e2e`.
4. **Review før PR:** kør de tre review-agenter i `.claude/agents/` parallelt på ændringen:
   - `bug-reviewer`: fejl, der kan ødelægge en spilleaften (blank side, forkerte point, gemte data).
   - `ux-reviewer`: oplevelsen på iPhone, iPad og bærbar, danske tekster, tilgængelighed.
   - `test-reviewer`: om testene fanger det, hvis ændringen går i stykker.
   Ret det, de finder, eller skriv i PR'en, hvorfor det ikke rettes. Skriv et kort referat af deres fund i PR-beskrivelsen.
5. CI (`.github/workflows/deploy-pages.yml`) kører lint, typecheck, vitest og Playwright. Der deployes kun, hvis alt er grønt.

## Tests

- `src/model.test.ts`, `src/store.test.ts`: point og stilling, og reparation af gamle eller ødelagte gemte data.
- `src/App.test.tsx`: hele appen i jsdom. Alle ℹ️-knapper, udstyr på hvert kort, at intet kan redigeres, de fjernede spil er væk, en hel aften og blokeret lagring.
- `src/App.crash.test.tsx`: sikkerhedsnettet er koblet på appen. Det fanger en skærm, der crasher, også når den crasher, mens man forlader den.
- `src/code-rules.test.ts`: forbyder `useEffect(() => noget())` og `async` effects, også når de er delt over flere linjer.
- `e2e/julespil.spec.ts`: Playwright mod production-buildet på bærbar (Chromium), iPhone og iPad (WebKit), også en test med tilfældige tryk og en test af, at spilnavne kan være ved siden af ▶. Suiten kører med `reducedMotion: 'reduce'` (ellers flakede iPad-testene), men én test kører med sne og animationer slået til. `guard()` fejler ved JS-fejl, console.error, en synlig fejlbesked (`role=alert`), en blank side og en side, der er bredere end skærmen.

## Faldgruber

- **Blank side i ny Chrome (rettet i PR #4):** `window.scrollTo` returnerer et Promise i Chrome 161+. `useEffect(() => window.scrollTo(0, 0))` gav derfor React et Promise som cleanup, og siden crashede, når man forlod skærmen (fx ved tryk på ✎). Skriv altid effects med blok-krop `{ ... }`.
- Fejlen viste sig kun i nye browsere. Test derfor altid i Playwrights aktuelle Chromium og WebKit, ikke kun i jsdom.
- `ErrorBoundary` viser en besked med "Tilbage til spillene" i stedet for en blank side. Data bevares. Den må ikke have `key`, der skifter ved navigation: så fanger den ikke fejl i cleanup. Brug `resetKey`.
- Lange tekster i lister: grid-kolonner skal være `minmax(0, 1fr)`, ellers skubber teksten knapperne ud af skærmen.
- Teksterne siger "hold", aldrig "spillere". Et hold kan være én person. I koden hedder de stadig `players`, så gemte data passer.
- **Spillene ligger fast i koden** (`src/defaults.ts`, 9 spil siden 2026-12-19) og kan ikke redigeres i appen. Fra gemte data bruges kun, hvilke spil der er valgt. Resultater for spil, der ikke findes mere, eller hvis pointregel er ændret, smides væk ved indlæsning (`parseState`). Ændrer du et spils `mode` eller `lowWins`, forsvinder gemte resultater for det spil.
- Udstyr står på hvert spils kort: som små "chips" under "Vælg aftenens spil" og som én kort linje i "Aftenens spil" og på spilskærmen, så listerne ikke bliver for lange på en telefon.
