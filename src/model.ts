// Data model and scoring for JuleSpil. Pure functions only, so they can be tested.

export type Player = { id: string; name: string; emoji: string };

/** placering: tap players in finishing order. point: count points per player. */
export type ScoreMode = "placering" | "point";

export type Game = {
  id: string;
  name: string;
  emoji: string;
  description: string;
  /** What you need to play, one item per entry (fx "6 plastikkopper"). */
  equipment?: string[];
  mode: ScoreMode;
  /** How many from each team play at the same time; "alle" = the whole team. */
  perTeam?: number | "alle";
  /** For point mode: true when the lowest score wins (fx færrest strafpoint). */
  lowWins?: boolean;
  selected: boolean;
};

export type GameResult = {
  /** placering: player ids in finishing order. */
  order: string[];
  /** point: raw points per player id. */
  points: Record<string, number>;
  finished: boolean;
};

export type State = {
  players: Player[];
  games: Game[];
  results: Record<string, GameResult>;
};

export const emptyResult = (): GameResult => ({
  order: [],
  points: {},
  finished: false,
});

/**
 * Places for one game (1 = best). Players with the same raw score share a place
 * ("1, 1, 3"). Players without a result get no place.
 */
export function places(
  game: Game,
  result: GameResult,
  players: Player[],
): Record<string, number> {
  const out: Record<string, number> = {};
  if (game.mode === "placering") {
    result.order.forEach((id, i) => {
      if (players.some((p) => p.id === id)) out[id] = i + 1;
    });
    return out;
  }
  const scored = players.map((p) => ({
    id: p.id,
    score: result.points[p.id] ?? 0,
  }));
  scored.sort((a, b) => (game.lowWins ? a.score - b.score : b.score - a.score));
  scored.forEach((s, i) => {
    const prev = scored[i - 1];
    out[s.id] = prev && prev.score === s.score ? out[prev.id] : i + 1;
  });
  return out;
}

/** Star points for a place: 1st place gets as many stars as there are players. */
export const starsForPlace = (place: number, playerCount: number) =>
  Math.max(playerCount - place + 1, 0);

export type Standing = {
  player: Player;
  total: number;
  perGame: Record<string, number>;
  wins: number;
  place: number;
};

/** Overall standings over all finished games, best first, ties share a place. */
export function standings(state: State): Standing[] {
  const n = state.players.length;
  const rows: Standing[] = state.players.map((player) => ({
    player,
    total: 0,
    perGame: {},
    wins: 0,
    place: 0,
  }));
  for (const game of state.games) {
    // Only games chosen for the evening count, like the table in Stilling. An unticked
    // game keeps its result and counts again when it is ticked again.
    if (!game.selected) continue;
    const result = state.results[game.id];
    if (!result?.finished) continue;
    const pl = places(game, result, state.players);
    for (const row of rows) {
      const place = pl[row.player.id];
      if (place === undefined) continue;
      const stars = starsForPlace(place, n);
      row.perGame[game.id] = stars;
      row.total += stars;
      if (place === 1) row.wins += 1;
    }
  }
  rows.sort(
    (a, b) =>
      b.total - a.total ||
      b.wins - a.wins ||
      a.player.name.localeCompare(b.player.name, "da"),
  );
  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    r.place =
      prev && prev.total === r.total && prev.wins === r.wins
        ? prev.place
        : i + 1;
  });
  return rows;
}

/** Short label for cards, fx "👥 1 pr. hold". */
export function perTeamShort(game: Game) {
  if (game.perTeam === undefined) return "";
  return game.perTeam === "alle"
    ? "👥 Alle på én gang"
    : `👥 ${game.perTeam} pr. hold`;
}

/** Who plays, as a sentence. */
export function perTeamText(game: Game) {
  if (game.perTeam === undefined) return "";
  return game.perTeam === "alle"
    ? "Alle hold er med på én gang."
    : `${game.perTeam} fra hvert hold ad gangen.`;
}

/** Teams of different sizes: the smaller team sends someone more than once. */
export const FAIR_TEAMS =
  "Bedst med lige store hold. Er et hold mindre, spiller nogen fra det hold flere gange.";

/** Games played in pairs, when a team is a single person. */
export const PAIR_HINT =
  "Er I kun én på holdet, så lån en makker fra et andet hold.";

/** The extra advice for a game: none when everybody plays at once. */
export function teamHints(game: Game): string[] {
  if (typeof game.perTeam !== "number") return [];
  return game.perTeam >= 2 ? [FAIR_TEAMS, PAIR_HINT] : [FAIR_TEAMS];
}

/** One line explaining how the winner of a game is found. */
export function winText(game: Game) {
  if (game.mode === "placering")
    return "🏁 Placering: giv holdene 1., 2., 3. plads osv. Reglerne ovenfor siger, hvem der vinder.";
  return game.lowWins
    ? "🔢 Point: tæl point for hvert hold. Færrest point vinder."
    : "🔢 Point: tæl point for hvert hold. Flest point vinder.";
}

export const newId = () => Math.random().toString(36).slice(2, 10);
