# Familie julespillet 🎄

En lille web-app til telefonen, der holder styr på juleaftenens spil.

1. **Spil**: vælg aftenens julespil. Hvert spil viser, hvilket udstyr det kræver.
2. **Hold**: opret holdene. Et hold kan godt være én person.
3. **Spil dem**: tryk på et spil og giv holdene placeringer eller point.
4. **Stilling**: se hvem der fører, og hvem der bliver årets julemester.

Hvert spil giver stjerner efter placering. 1. plads får lige så mange stjerner, som der er hold, 2. plads én mindre osv. Står to hold lige, vinder den med flest sejre.

Alt gemmes kun i telefonens browser (localStorage). Der er ingen server og ingen login.

Live: https://troelssn.github.io/JuleSpil/ (på iPhone: Del → *Føj til hjemmeskærm*).

## Udvikling

```sh
npm install
npm run dev
npm test
npm run build
```

Den deployes til GitHub Pages ved merge til `main`.
