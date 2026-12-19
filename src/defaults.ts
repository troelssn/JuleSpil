import type { Game } from "./model";

/** Starting list of Christmas games. Users can add, edit and remove games in the app. */
export const DEFAULT_GAMES: Game[] = [
  {
    id: "pebernodder",
    name: "Pebernødde-sug",
    emoji: "🍪",
    description:
      "Flyt flest mulige pebernødder fra én skål til en anden med et sugerør på 1 minut.",
    mode: "point",
    selected: true,
  },
  {
    id: "kiks-panden",
    name: "Småkage i panden",
    emoji: "😝",
    description:
      "Læg en småkage på panden og få den ned i munden uden at bruge hænderne. Først i mål vinder.",
    mode: "placering",
    selected: true,
  },
  {
    id: "snemand",
    name: "Toiletpapir-snemand",
    emoji: "⛄",
    description:
      "Pak en holdkammerat ind i toiletpapir som en snemand. Hurtigste (og flotteste) snemand vinder.",
    mode: "placering",
    selected: true,
  },
  {
    id: "gaet-sangen",
    name: "Gæt julesangen",
    emoji: "🎶",
    description:
      "Én nynner en julesang, de andre gætter. Et point for hvert rigtigt gæt.",
    mode: "point",
    selected: true,
  },
  {
    id: "julekugle-ske",
    name: "Julekugle på ske",
    emoji: "🥄",
    description:
      "Gå en bane med en (plastik-)julekugle på en ske i munden. Taber du den, starter du forfra.",
    mode: "placering",
    selected: true,
  },
  {
    id: "julequiz",
    name: "Julequiz",
    emoji: "❓",
    description:
      "Spørgsmål om jul, julefilm og traditioner. Et point pr. rigtigt svar.",
    mode: "point",
    selected: true,
  },
  {
    id: "tegn-blind",
    name: "Tegn julemanden blindt",
    emoji: "🎅",
    description:
      "Tegn julemanden med lukkede øjne (eller papiret på hovedet). De andre stemmer om den bedste.",
    mode: "placering",
    selected: false,
  },
  {
    id: "kringle-ring",
    name: "Ringkast på juletræet",
    emoji: "🎄",
    description:
      "Kast ringe (fx papir-ringe) over en flaske eller et lille juletræ. Et point pr. ring der sidder.",
    mode: "point",
    selected: false,
  },
  {
    id: "mandel",
    name: "Find mandlen",
    emoji: "🥣",
    description:
      "Klassikeren til risalamanden. Vinderen af mandelgaven får 1. pladsen.",
    mode: "placering",
    selected: false,
  },
];

export const PLAYER_EMOJIS = [
  "🎅",
  "🤶",
  "🧝",
  "⛄",
  "🦌",
  "🐧",
  "🎄",
  "⭐",
  "🍪",
  "🎁",
  "❄️",
  "🔔",
];
export const GAME_EMOJIS = [
  "🎄",
  "🎁",
  "⭐",
  "🍪",
  "❄️",
  "🔔",
  "🕯️",
  "🦌",
  "⛄",
  "🎅",
  "🎶",
  "🏃",
];
