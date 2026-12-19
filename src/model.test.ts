import { describe, expect, it } from "vitest";
import {
  places,
  standings,
  starsForPlace,
  type Game,
  type Player,
  type State,
} from "./model";

const players: Player[] = [
  { id: "a", name: "Anna", emoji: "🎅" },
  { id: "b", name: "Bo", emoji: "🤶" },
  { id: "c", name: "Cille", emoji: "⛄" },
];
const race: Game = {
  id: "race",
  name: "Race",
  emoji: "🏃",
  description: "",
  mode: "placering",
  selected: true,
};
const quiz: Game = {
  id: "quiz",
  name: "Quiz",
  emoji: "❓",
  description: "",
  mode: "point",
  selected: true,
};

describe("places", () => {
  it("uses tap order for placering", () => {
    expect(
      places(race, { order: ["c", "a"], points: {}, finished: false }, players),
    ).toEqual({ c: 1, a: 2 });
  });

  it("ranks points high to low and shares places on ties", () => {
    const r = { order: [], points: { a: 5, b: 7, c: 5 }, finished: true };
    expect(places(quiz, r, players)).toEqual({ b: 1, a: 2, c: 2 });
  });

  it("ranks low to high when lowWins", () => {
    const r = { order: [], points: { a: 5, b: 7, c: 1 }, finished: true };
    expect(places({ ...quiz, lowWins: true }, r, players)).toEqual({
      c: 1,
      a: 2,
      b: 3,
    });
  });
});

describe("standings", () => {
  it("leaves out unticked games, and counts them again when ticked", () => {
    const results = {
      race: { order: ["a", "b", "c"], points: {}, finished: true },
    };
    const off = standings({
      players,
      games: [{ ...race, selected: false }, quiz],
      results,
    });
    expect(off.every((r) => r.total === 0 && r.wins === 0)).toBe(true);
    const on = standings({ players, games: [race, quiz], results });
    expect(on[0].total).toBe(3);
  });

  it("only counts finished games and sums stars", () => {
    const state: State = {
      players,
      games: [race, quiz],
      results: {
        race: { order: ["a", "b", "c"], points: {}, finished: true },
        quiz: { order: [], points: { c: 9 }, finished: false },
      },
    };
    const s = standings(state);
    expect(s.map((r) => [r.player.id, r.total, r.place])).toEqual([
      ["a", 3, 1],
      ["b", 2, 2],
      ["c", 1, 3],
    ]);
  });

  it("breaks ties on number of wins, then shares the place", () => {
    const state: State = {
      players: players.slice(0, 2),
      games: [race, quiz],
      results: {
        race: { order: ["a", "b"], points: {}, finished: true },
        quiz: { order: [], points: { a: 1, b: 1 }, finished: true },
      },
    };
    const s = standings(state);
    expect(s[0].player.id).toBe("a");
    expect(s[0].total).toBe(4);
    expect(s[1].total).toBe(3);
  });

  it("gives at least zero stars", () => {
    expect(starsForPlace(5, 3)).toBe(0);
  });
});
