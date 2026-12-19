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
  selected: true,
});

/** What each game needs. Amounts are for two teams; scale up for more. */
const EQUIPMENT: Record<string, string[]> = {
  "kop-haender": [
    "4 plastikkopper pr. hold (én til hver hånd)",
    "En pose vatkugler",
    "1 spand eller skål pr. hold",
    "Stopur (telefonen)",
  ],
  "pust-dem-ned": [
    "10 plastikkopper",
    "10 skumfiduser eller bordtennisbolde",
    "Et langt bord",
  ],
  minefelt: [
    "15–20 plastikkopper",
    "1 bind for øjnene pr. hold",
    "Stopur (telefonen)",
  ],
  "bold-kop-til-kop": [
    "6–8 plastikkopper pr. hold",
    "Vand",
    "1 bordtennisbold pr. hold",
    "Køkkenrulle til spild",
  ],
  ballonspillet: [
    "1 ballon pr. hold (+ ekstra)",
    "5–6 plastikkopper pr. hold",
    "Et bord",
  ],
  "roer-ikke-farven": [
    "Farvede papirark (mindst 4 farver)",
    "En leder, der råber farverne",
  ],
  "stabl-i-blinde": [
    "6–10 plastikkopper pr. hold",
    "1 bind for øjnene pr. hold",
  ],
  "pust-lysene-ud": [
    "10–20 fyrfadslys",
    "Lighter eller tændstikker",
    "Et brandsikkert underlag",
  ],
  "sig-ikke-tallet": ["Intet udstyr – kun stemmer"],
  "flip-cup-kryds-bolle": [
    "Malertape til kryds-og-bolle-gitteret",
    "5 plastikkopper i hver af to farver",
    "Et bord",
  ],
  "ballon-airhockey": [
    "2 brædder eller bøger som bander",
    "1 plastikkop som puck",
    "Balloner (gerne mange)",
    "Et bord",
  ],
  "rul-serpentinen": ["1 rulle crepepapir eller serpentine pr. hold"],
  "skumfidus-sugeroer": [
    "10 plastikkopper",
    "10 skumfiduser",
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
 * Starting list: the 15 games from the user's Facebook list "Julelege".
 * Users can add, edit and remove games in the app.
 */
export const DEFAULT_GAMES: Game[] = [
  g(
    "kop-haender",
    "🥤",
    "Kop-hænder",
    "point",
    "Hold à to. Begge har en plastikkop på hver hånd og må kun samle vatkugler op med kopperne. Løb dem over i holdets spand, og skift så med din makker. Flest vatkugler i spanden, når tiden er gået, vinder.",
  ),
  g(
    "pust-dem-ned",
    "💨",
    "Pust dem ned",
    "placering",
    "En række kopper på hver side af bordet med en skumfidus eller bordtennisbold ovenpå hver. Pust tingene ned én kop ad gangen. Først færdig vinder.",
  ),
  g(
    "minefelt",
    "🙈",
    "Minefelt med bind for øjnene",
    "placering",
    "Kopper spredt ud på gulvet. Én har bind for øjnene, og makkeren guider kun med stemmen. Vælt ingen kopper! Hurtigste hold igennem vinder.",
  ),
  g(
    "bold-kop-til-kop",
    "🏓",
    "Bold fra kop til kop",
    "placering",
    "En række kopper med vand. Pust en bordtennisbold fra kop til kop hen ad rækken. Hurtigst ned i sidste kop vinder.",
  ),
  g(
    "ballonspillet",
    "🎈",
    "Ballonspillet",
    "placering",
    "Pust en ballon op, og slip luften, så den skubber kopperne ned fra bordet. Først til at rydde sine kopper vinder.",
  ),
  g(
    "roer-ikke-farven",
    "🎨",
    "Rør ikke farven",
    "placering",
    "Farvede papirark på bordet. Lederen råber en farve, og alle skal hurtigt røre et ark i en ANDEN farve. Rører du den råbte farve eller er for langsom, er du ude. Tryk vinderen (den sidste tilbage) først.",
  ),
  g(
    "stabl-i-blinde",
    "🧱",
    "Stabl kopper i blinde",
    "placering",
    "Hold. Én med bind for øjnene stabler holdets kopper, de andre må kun guide med ord. Først færdig med stablen vinder.",
  ),
  g(
    "pust-lysene-ud",
    "🕯️",
    "Pust lysene ud",
    "point",
    'En lang række fyrfadslys. Pust så mange ud som muligt i ét pust, mens du siger "Glædelig jul". Et point pr. slukket lys.',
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
    "ballon-airhockey",
    "🏒",
    "Ballon-airhockey",
    "point",
    'To brædder som bander på bordet. Skyd "pucken" (fx en kop) ved at slippe luften fra en ballon. Et point pr. mål.',
  ),
  g(
    "rul-serpentinen",
    "🎀",
    "Rul serpentinen af",
    "placering",
    "Hver får en rulle crepepapir eller serpentine og skal rulle den helt af så hurtigt som muligt. Først færdig vinder.",
  ),
  g(
    "skumfidus-sugeroer",
    "🍡",
    "Pust skumfidusen ned med sugerør",
    "placering",
    "To rækker kopper med en skumfidus ovenpå hver. Pust skumfiduserne ned gennem et sugerør. Først til at tømme sin række vinder.",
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
  "🥤",
  "🎈",
  "💨",
  "🏓",
  "🙈",
  "🎨",
  "🍡",
  "🏆",
];
