import type { Game, ScoreMode } from "./model";

const g = (
  id: string,
  emoji: string,
  name: string,
  mode: ScoreMode,
  description: string,
): Game => ({
  id,
  emoji,
  name,
  mode,
  description,
  equipment: EQUIPMENT[id] ?? [],
  perTeam: PER_TEAM[id] ?? 1,
  selected: true,
});

/** How many from each team play at the same time ("alle" = the whole team). */
const PER_TEAM: Record<string, number | "alle"> = {
  "kop-haender": 2, // pairs that take turns
  "pust-dem-ned": 1,
  "bold-kop-til-kop": 1,
  "sig-ikke-tallet": "alle",
  "flip-cup-kryds-bolle": 1,
  "skumfidus-sugeroer": 1,
  "hungry-hippo": 2, // one on the floor, one holding the legs
  "snup-koppen": 1,
};

/** What each game needs. Amounts are for two teams; scale up for more. */
const EQUIPMENT: Record<string, string[]> = {
  "kop-haender": [
    "4 plastikkopper pr. hold (én til hver hånd)",
    "En stor pose skumfiduser",
    "1 spand eller skål pr. hold",
    "Stopur (telefonen)",
  ],
  "pust-dem-ned": [
    "5 plastikkopper pr. hold",
    "5 bordtennisbolde pr. hold",
    "Et langt bord",
  ],
  "bold-kop-til-kop": [
    "6–8 plastikkopper pr. hold",
    "Vand",
    "1 bordtennisbold pr. hold",
    "Køkkenrulle til spild",
  ],
  "sig-ikke-tallet": ["Intet udstyr – kun stemmer"],
  "flip-cup-kryds-bolle": [
    "Malertape til kryds-og-bolle-gitteret",
    "5 plastikkopper i hver af to farver",
    "Et bord",
  ],
  "skumfidus-sugeroer": [
    "5 plastikkopper pr. hold",
    "1 skumfidus pr. hold",
    "1 sugerør pr. hold",
  ],
  "hungry-hippo": [
    "1 plastikkop eller skål pr. hold",
    "Mange bolde eller skumfiduser",
    "Gulvplads (og et tæppe)",
    "Stopur (telefonen)",
  ],
  "snup-koppen": ["1 plastikkop pr. par", "En leder, der råber"],
};

/**
 * Starting list: the games from the user's Facebook list "Julelege", minus those
 * that need blindfolds, balloons, candles, boards or streamers (cut 2026-12-19).
 * The games are fixed: the app only lets you choose which ones to play.
 */
export const DEFAULT_GAMES: Game[] = [
  g(
    "kop-haender",
    "🥤",
    "Kop-hænder",
    "point",
    "Hold à to. Begge har en plastikkop på hver hånd og må kun samle skumfiduser op med kopperne. Løb dem over i holdets spand, og skift så med din makker. Flest skumfiduser i spanden, når tiden er gået, vinder.",
  ),
  g(
    "pust-dem-ned",
    "💨",
    "Pust dem ned",
    "placering",
    "Kopperne står på hovedet på en række med en bordtennisbold oven på bunden af hver kop. Løft én kop ad gangen, så bolden falder – den skal ramme en af de andre kopper. Først færdig med sin række vinder.",
  ),
  g(
    "bold-kop-til-kop",
    "🏓",
    "Bold fra kop til kop",
    "placering",
    "En række kopper med vand. Pust en bordtennisbold fra kop til kop hen ad rækken. Hurtigst ned i sidste kop vinder.",
  ),
  g(
    "sig-ikke-tallet",
    "🔢",
    "Sig ikke tallet samtidig",
    "placering",
    "Alle i en rundkreds tæller højt fra 1, uden fast rækkefølge. Siger to det samme tal samtidig, er de ude, og man starter forfra. Tryk vinderen (den sidste tilbage) først. Kan også spilles sammen: nå op til antallet af deltagere.",
  ),
  g(
    "flip-cup-kryds-bolle",
    "❌",
    "Flip-cup kryds og bolle",
    "placering",
    "Kryds-og-bolle-gitter tapet på bordet, to hold med hver sin farve kopper. Vip en kop, så den lander med bunden opad, før du må sætte den på et felt. Først tre på stribe vinder.",
  ),
  g(
    "skumfidus-sugeroer",
    "🍡",
    "Sug skumfidusen fra kop til kop",
    "placering",
    "Hvert hold har en række kopper og én skumfidus i den første kop. Sug gennem sugerøret, så skumfidusen sidder fast, og flyt den fra kop til kop uden at bruge hænderne. Først med skumfidusen i den sidste kop vinder.",
  ),
  g(
    "hungry-hippo",
    "🦛",
    "Hungry Hungry Hippo",
    "point",
    "Én ligger på maven med en kop og holdes i benene af makkeren, som skubber frem mod en bunke bolde/skumfiduser og trækker tilbage, når koppen er fuld. Flest samlet, når tiden er gået, vinder.",
  ),
  g(
    "snup-koppen",
    "🏆",
    "Snup koppen",
    "point",
    'To står over for hinanden med en kop imellem sig. Lederen råber "hoved", "skuldre", "knæ" … og man rører dem. Ved "kop!" gælder det om at snuppe koppen først. Et point pr. vundet runde.',
  ),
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
