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
- `src/App.test.tsx`: hele appen i jsdom. Alle ✎- og ℹ️-knapper, editor, detaljer og en hel aften.
- `src/code-rules.test.ts`: forbyder `useEffect(() => noget())`, fordi en returværdi bliver kaldt som cleanup.
- `e2e/julespil.spec.ts`: Playwright mod production-buildet på bærbar (Chromium), iPhone og iPad (WebKit), også en test med tilfældige tryk.

## Faldgruber

- **Blank side i ny Chrome (rettet i PR #4):** `window.scrollTo` returnerer et Promise i Chrome 161+. `useEffect(() => window.scrollTo(0, 0))` gav derfor React et Promise som cleanup, og siden crashede, når man forlod skærmen (fx ved tryk på ✎). Skriv altid effects med blok-krop `{ ... }`.
- Fejlen viste sig kun i nye browsere. Test derfor altid i Playwrights aktuelle Chromium og WebKit, ikke kun i jsdom.
- `ErrorBoundary` viser en besked med "Tilbage til spillene" i stedet for en blank side. Data bevares.
- Teksterne siger "hold", aldrig "spillere". Et hold kan være én person. I koden hedder de stadig `players`, så gemte data passer.
