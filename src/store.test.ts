import { describe, expect, it } from "vitest";
import { DEFAULT_GAMES } from "./defaults";
import { standings } from "./model";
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
    // Its games no longer exist: the list is always today's games, and their results are dropped.
    expect(s.results).toEqual({});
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
        "kop-haender": {
          order: ["a", 5],
          points: { a: "3", b: 2, c: null },
          finished: "yes",
        },
        "pust-dem-ned": "garbage",
      },
    });
    const s = parseState(raw);
    expect(s.players).toEqual([{ id: "a", name: "Hold", emoji: "🎅" }]);
    expect(s.results["kop-haender"]).toEqual({
      order: ["a"],
      points: { b: 2 },
      finished: false,
    });
    expect(s.results["pust-dem-ned"]).toBeUndefined();
  });

  const AB = [
    { id: "a", name: "A", emoji: "🎅" },
    { id: "b", name: "B", emoji: "🤶" },
  ];
  const done = (points: Record<string, number>, order: string[] = []) => ({
    order,
    points,
    finished: true,
  });

  it("drops results for cut and self-made games, so they never count in the standings", () => {
    const s = parseState(
      JSON.stringify({
        players: AB,
        games: [{ id: "egen", name: "Egen", mode: "point", custom: true }],
        results: {
          "pust-lysene-ud": done({ a: 9, b: 1 }),
          minefelt: done({}, ["a", "b"]),
          egen: done({ a: 5, b: 1 }),
        },
      }),
    );
    expect(s.results).toEqual({});
    for (const row of standings(s)) {
      expect(row.total).toBe(0);
      expect(row.wins).toBe(0);
    }
  });

  it("drops a result whose game had its scoring rule edited in an earlier version", () => {
    const s = parseState(
      JSON.stringify({
        players: AB,
        games: [
          { id: "sig-ikke-tallet", mode: "point", lowWins: true }, // was edited
          { id: "kop-haender", mode: "point" }, // same rule as today
          { id: "snup-koppen" }, // no rule saved
        ],
        results: {
          "sig-ikke-tallet": done({ a: 0, b: 3 }),
          "kop-haender": done({ a: 2, b: 1 }),
          "snup-koppen": done({ a: 1, b: 4 }),
        },
      }),
    );
    expect(Object.keys(s.results).sort()).toEqual([
      "kop-haender",
      "snup-koppen",
    ]);
  });

  it("games saved before players-per-team still get it from the code", () => {
    const games = parseState(
      JSON.stringify({ games: [{ id: "hungry-hippo", selected: true }] }),
    ).games;
    expect(games.find((g) => g.id === "hungry-hippo")!.perTeam).toBe(2);
    expect(games.find((g) => g.id === "sig-ikke-tallet")!.perTeam).toBe("alle");
  });

  it("the first saved entry for a game wins when an id is saved twice", () => {
    const id = DEFAULT_GAMES[0].id;
    const s = parseState(
      JSON.stringify({
        games: [
          { id, selected: false },
          { id, selected: true },
        ],
      }),
    );
    expect(s.games[0].selected).toBe(false);
  });
});
