import { useEffect, useState } from "react";
import { DEFAULT_GAMES } from "./defaults";
import type { Game, GameResult, Player, State } from "./model";

export const STORAGE_KEY = "julespil-v1";

const initial = (): State => ({
  players: [],
  games: DEFAULT_GAMES,
  results: {},
});

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);
const str = (x: unknown, fallback = "") =>
  typeof x === "string" ? x : fallback;

function cleanPlayer(x: unknown): Player | null {
  if (!isObj(x) || typeof x.id !== "string" || !x.id) return null;
  return { id: x.id, name: str(x.name, "Hold"), emoji: str(x.emoji, "🎅") };
}

function cleanGame(x: unknown): Game | null {
  if (!isObj(x) || typeof x.id !== "string" || !x.id) return null;
  const known = DEFAULT_GAMES.find((d) => d.id === x.id);
  const equipment = Array.isArray(x.equipment)
    ? x.equipment.filter((e): e is string => typeof e === "string")
    : known?.equipment; // games saved before equipment existed get it from the defaults
  return {
    id: x.id,
    name: str(x.name, known?.name ?? "Spil"),
    emoji: str(x.emoji, known?.emoji ?? "🎄"),
    description: str(x.description, known?.description ?? ""),
    equipment,
    mode: x.mode === "point" ? "point" : "placering",
    lowWins: x.lowWins === true,
    selected: x.selected !== false,
    custom: x.custom === true,
  };
}

function cleanResult(x: unknown): GameResult | null {
  if (!isObj(x)) return null;
  const points: Record<string, number> = {};
  if (isObj(x.points))
    for (const [k, v] of Object.entries(x.points))
      if (typeof v === "number" && Number.isFinite(v)) points[k] = v;
  return {
    order: Array.isArray(x.order)
      ? x.order.filter((o): o is string => typeof o === "string")
      : [],
    points,
    finished: x.finished === true,
  };
}

const uniqueById = <T extends { id: string }>(xs: (T | null)[]) => {
  const seen = new Set<string>();
  return xs.filter((x): x is T => !!x && !seen.has(x.id) && !!seen.add(x.id));
};

/**
 * Turn whatever is in localStorage into a valid State. Old versions, hand-edited or
 * half-written data must never crash the app, so every field is checked.
 */
export function parseState(raw: string | null): State {
  if (!raw) return initial();
  let s: unknown;
  try {
    s = JSON.parse(raw);
  } catch {
    return initial();
  }
  if (!isObj(s)) return initial();
  const games = Array.isArray(s.games)
    ? uniqueById(s.games.map(cleanGame))
    : DEFAULT_GAMES;
  const results: Record<string, GameResult> = {};
  if (isObj(s.results))
    for (const [k, v] of Object.entries(s.results)) {
      const r = cleanResult(v);
      if (r) results[k] = r;
    }
  return {
    players: Array.isArray(s.players)
      ? uniqueById(s.players.map(cleanPlayer))
      : [],
    games: games.length ? games : DEFAULT_GAMES,
    results,
  };
}

function load(): State {
  try {
    return parseState(localStorage.getItem(STORAGE_KEY));
  } catch {
    return initial(); // localStorage can throw (private mode, blocked storage)
  }
}

/** App state, saved to localStorage on every change so a closed browser tab loses nothing. */
export function useStore() {
  const [state, setState] = useState<State>(load);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: keep playing, the state lives in memory.
    }
  }, [state]);
  return [state, setState] as const;
}

export const freshState = initial;
