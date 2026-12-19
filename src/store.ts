import { useEffect, useState } from "react";
import { DEFAULT_GAMES } from "./defaults";
import type { State } from "./model";

const KEY = "julespil-v1";

const initial = (): State => ({
  players: [],
  games: DEFAULT_GAMES,
  results: {},
});

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial();
    const s = JSON.parse(raw) as State;
    return {
      players: s.players ?? [],
      games: s.games ?? DEFAULT_GAMES,
      results: s.results ?? {},
    };
  } catch {
    return initial();
  }
}

/** App state, saved to localStorage on every change so a closed browser tab loses nothing. */
export function useStore() {
  const [state, setState] = useState<State>(load);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);
  return [state, setState] as const;
}

export const freshState = initial;
