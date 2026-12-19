import { describe, expect, it } from "vitest";
import { DEFAULT_GAMES } from "./defaults";
import { parseState } from "./store";

/** What the very first version (2026-12-19, PR #1) saved: 9 other games, no equipment. */
const FIRST_VERSION = JSON.stringify({
  players: [
    { id: "a", name: "Mor", emoji: "🎅" },
    { id: "b", name: "Far", emoji: "🤶" },
  ],
  games: [
    {
      id: "pebernodder",
      name: "Pebernødde-sug",
      emoji: "🍪",
      description: "Flyt pebernødder.",
      mode: "point",
      selected: true,
    },
    {
      id: "kiks-panden",
      name: "Småkage i panden",
      emoji: "😝",
      description: "",
      mode: "placering",
      selected: false,
    },
  ],
  results: {
    pebernodder: { order: [], points: { a: 3 }, finished: true },
  },
});

describe("parseState", () => {
  it("starts fresh with nothing saved", () => {
    const s = parseState(null);
    expect(s.players).toEqual([]);
    expect(s.games).toEqual(DEFAULT_GAMES);
    expect(s.results).toEqual({});
  });

  it.each([
    ["broken JSON", "{not json"],
    ["a number", "42"],
    ["null", "null"],
    ["an array", "[1,2]"],
    ["a string", '"hej"'],
  ])("survives %s", (_, raw) => {
    const s = parseState(raw);
    expect(s.games).toEqual(DEFAULT_GAMES);
    expect(s.players).toEqual([]);
  });

  it("keeps data saved by the first version", () => {
    const s = parseState(FIRST_VERSION);
    expect(s.players.map((p) => p.name)).toEqual(["Mor", "Far"]);
    expect(s.games.map((g) => g.id)).toEqual(["pebernodder", "kiks-panden"]);
    expect(s.games[1].selected).toBe(false);
    expect(s.results.pebernodder.points).toEqual({ a: 3 });
  });

  it("gives saved default games their equipment from the defaults", () => {
    const old = DEFAULT_GAMES[0];
    const raw = JSON.stringify({
      games: [{ ...old, equipment: undefined }],
    });
    expect(parseState(raw).games[0].equipment).toEqual(old.equipment);
  });

  it("keeps equipment the user typed", () => {
    const raw = JSON.stringify({
      games: [{ ...DEFAULT_GAMES[0], equipment: ["Egen ting"] }],
    });
    expect(parseState(raw).games[0].equipment).toEqual(["Egen ting"]);
  });

  it("repairs games with missing or wrong fields", () => {
    const raw = JSON.stringify({
      games: [
        { id: "x" }, // only an id
        {
          id: "y",
          name: 7,
          description: null,
          mode: "weird",
          equipment: [1, "ok"],
        },
        { name: "no id" }, // dropped
        "garbage", // dropped
        { id: "x", name: "duplicate" }, // dropped
      ],
    });
    const games = parseState(raw).games;
    expect(games.map((g) => g.id)).toEqual(["x", "y"]);
    for (const g of games) {
      expect(typeof g.name).toBe("string");
      expect(typeof g.description).toBe("string");
      expect(["placering", "point"]).toContain(g.mode);
    }
    expect(games[1].equipment).toEqual(["ok"]);
  });

  it("falls back to the default games when the saved list is empty", () => {
    expect(parseState(JSON.stringify({ games: [] })).games).toEqual(
      DEFAULT_GAMES,
    );
  });

  it("repairs teams and results", () => {
    const raw = JSON.stringify({
      players: [{ id: "a" }, { id: "" }, null, { id: "a", name: "dup" }],
      results: {
        g1: {
          order: ["a", 5],
          points: { a: "3", b: 2, c: null },
          finished: "yes",
        },
        g2: "garbage",
      },
    });
    const s = parseState(raw);
    expect(s.players).toEqual([{ id: "a", name: "Hold", emoji: "🎅" }]);
    expect(s.results.g1).toEqual({
      order: ["a"],
      points: { b: 2 },
      finished: false,
    });
    expect(s.results.g2).toBeUndefined();
  });
});
