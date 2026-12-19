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

  it("keeps teams, results and choices saved by the first version", () => {
    const s = parseState(FIRST_VERSION);
    expect(s.players.map((p) => p.name)).toEqual(["Mor", "Far"]);
    expect(s.results.pebernodder.points).toEqual({ a: 3 });
    // Its games no longer exist: the list is always today's games.
    expect(s.games.map((g) => g.id)).toEqual(DEFAULT_GAMES.map((g) => g.id));
  });

  it("always uses the games from the code (no edited, removed or custom games)", () => {
    const raw = JSON.stringify({
      games: [
        {
          ...DEFAULT_GAMES[0],
          name: "Edited name",
          equipment: ["Typed"],
          description: "x",
        },
        { id: "minefelt", name: "Minefelt", selected: true }, // cut on 2026-12-19
        { id: "custom1", name: "Nissehop", selected: true, custom: true },
      ],
    });
    const games = parseState(raw).games;
    expect(games).toHaveLength(DEFAULT_GAMES.length);
    expect(games[0].name).toBe(DEFAULT_GAMES[0].name);
    expect(games[0].equipment).toEqual(DEFAULT_GAMES[0].equipment);
    expect(games.map((g) => g.id)).not.toContain("minefelt");
    expect(games.map((g) => g.id)).not.toContain("custom1");
  });

  it("keeps which games were chosen", () => {
    const raw = JSON.stringify({
      games: [
        { id: DEFAULT_GAMES[0].id, selected: false },
        { id: DEFAULT_GAMES[1].id, selected: true },
      ],
    });
    const games = parseState(raw).games;
    expect(games[0].selected).toBe(false);
    expect(games[1].selected).toBe(true);
    expect(games[2].selected).toBe(DEFAULT_GAMES[2].selected); // not saved: default
  });

  it("ignores garbage in the saved game list", () => {
    const raw = JSON.stringify({
      games: [
        "garbage",
        null,
        7,
        { name: "no id" },
        { id: DEFAULT_GAMES[0].id, selected: false },
      ],
    });
    const games = parseState(raw).games;
    expect(games).toHaveLength(DEFAULT_GAMES.length);
    expect(games[0].selected).toBe(false);
  });

  it("uses all games, chosen as default, when the saved list is empty", () => {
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
