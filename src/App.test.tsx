// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { DEFAULT_GAMES } from "./defaults";
import { STORAGE_KEY } from "./store";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

function start(saved?: unknown) {
  if (saved !== undefined)
    localStorage.setItem(
      STORAGE_KEY,
      typeof saved === "string" ? saved : JSON.stringify(saved),
    );
  const user = userEvent.setup();
  render(<App />);
  return user;
}

const heading = () => screen.getAllByRole("heading", { level: 2 })[0];

async function addTeams(
  user: ReturnType<typeof userEvent.setup>,
  names: string[],
) {
  for (const n of names) {
    await user.type(screen.getByLabelText("Holdnavn"), n);
    await user.click(screen.getByRole("button", { name: "Tilføj" }));
  }
}

/** Choose games → create two teams → arrive at the game list. */
async function setUpEvening(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    screen.getAllByRole("button", { name: /Videre: opret hold/ })[0],
  );
  await addTeams(user, ["Hold Rudolf", "Mormor"]);
  await user.click(screen.getByRole("button", { name: /Start julespillene/ }));
  expect(heading()).toHaveTextContent("Aftenens spil");
}

describe("choosing games", () => {
  it("is called Familie julespillet", () => {
    start();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Familie julespillet",
    );
    expect(document.body.textContent).not.toMatch(/JuleSpil/);
  });

  it("starts on step 1 with the 8 games", () => {
    start();
    expect(heading()).toHaveTextContent("Vælg aftenens spil");
    expect(screen.getAllByRole("checkbox")).toHaveLength(DEFAULT_GAMES.length);
    expect(DEFAULT_GAMES).toHaveLength(8);
  });

  it("the cut games are gone (blindfolds, balloons, candles, boards, streamers)", () => {
    start();
    for (const name of [
      "Minefelt med bind for øjnene",
      "Stabl kopper i blinde",
      "Ballonspillet",
      "Pust lysene ud",
      "Ballon-airhockey",
      "Rul serpentinen af",
      "Rør ikke farven", // cut on 2026-12-19 (PR #6)
    ])
      expect(screen.queryByText(name)).toBeNull();
    const all = DEFAULT_GAMES.flatMap((g) => g.equipment ?? []).join(" | ");
    expect(all).not.toMatch(
      /bind for øjnene|ballon|fyrfadslys|brædder|crepepapir|serpentine|farvede papirark/i,
    );
  });

  it("games cannot be edited, added or deleted", () => {
    start();
    expect(screen.queryByRole("button", { name: /^Ret / })).toBeNull();
    expect(screen.queryByRole("button", { name: /Nyt spil/ })).toBeNull();
    expect(screen.queryByText(/Slet spillet/)).toBeNull();
    expect(screen.queryByRole("button", { name: /Udstyr til/ })).toBeNull();
  });

  it("every game says how many from each team play, and teams should be equal", async () => {
    const expected: Record<string, string> = {
      "Kop-hænder": "2 pr. hold",
      "Ram koppen": "1 pr. hold",
      "Bold fra kop til kop": "1 pr. hold",
      "Sig ikke tallet samtidig": "Alle på én gang",
      "Flip-cup kryds og bolle": "1 pr. hold",
      "Sug skumfidusen fra kop til kop": "1 pr. hold",
      "Hungry Hungry Hippo": "2 pr. hold",
      "Snup koppen": "1 pr. hold",
    };
    expect(Object.keys(expected).sort()).toEqual(
      DEFAULT_GAMES.map((g) => g.name).sort(),
    );
    const user = start();
    for (const [name, label] of Object.entries(expected)) {
      const card = screen
        .getByRole("checkbox", { name: new RegExp(name) })
        .closest("li")!;
      expect(card).toHaveTextContent(label);
    }
    await user.click(
      screen.getByRole("button", { name: "Detaljer om Ram koppen" }),
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("1 fra hvert hold ad gangen.");
    expect(dialog).toHaveTextContent(/lige store hold.*flere gange/);
    expect(dialog).not.toHaveTextContent(/makker/);
    await user.click(within(dialog).getByRole("button", { name: "Luk" }));

    await setUpEvening(user);
    expect(
      screen.getByRole("button", { name: /^\d+.*Kop-hænder.*2 pr\. hold/ }),
    ).toBeInTheDocument();
    // Pair game: one-person teams borrow a partner.
    await user.click(screen.getByRole("button", { name: /^\d+.*Kop-hænder/ }));
    expect(
      screen.getByText(/2 fra hvert hold ad gangen\./).closest("p"),
    ).toHaveTextContent(/lån en makker/);
    await user.click(screen.getByRole("button", { name: /Alle spil/ }));
    // Everybody at once: no advice about uneven teams.
    await user.click(
      screen.getByRole("button", { name: /^\d+.*Sig ikke tallet/ }),
    );
    expect(
      screen.getByText(/Alle hold er med på én gang\./),
    ).toBeInTheDocument();
    expect(screen.queryByText(/lige store hold/)).toBeNull();
  });

  it("Kop-hænder is played with marshmallows, not cotton balls", () => {
    const kop = DEFAULT_GAMES.find((g) => g.id === "kop-haender")!;
    expect(kop.equipment).toContain("En stor pose skumfiduser");
    expect(kop.description).toMatch(/skumfiduser/);
    expect(JSON.stringify(kop)).not.toMatch(/vatkugle/i);
  });

  it("Ram koppen: upside-down cups with a table tennis ball on top", () => {
    const g = DEFAULT_GAMES.find((x) => x.id === "pust-dem-ned")!;
    expect(g.equipment).toContain("5 bordtennisbolde pr. hold");
    expect(g.description).toMatch(/på hovedet.*bordtennisbold/);
    expect(JSON.stringify(g)).not.toMatch(/skumfidus/i);
  });

  it("the straw game is about sucking, not blowing", () => {
    const g = DEFAULT_GAMES.find((x) => x.id === "skumfidus-sugeroer")!;
    expect(g.name).toBe("Sug skumfidusen fra kop til kop");
    expect(g.description).toMatch(/Sug gennem sugerøret/);
    expect(JSON.stringify(g)).not.toMatch(/pust/i);
  });

  it("Vælg ingen / Vælg alle at the top turns every game off and on", async () => {
    const user = start();
    const boxes = () => screen.getAllByRole("checkbox") as HTMLInputElement[];
    expect(boxes().every((b) => b.checked)).toBe(true);
    await user.click(screen.getByRole("button", { name: "Vælg ingen" }));
    expect(boxes().every((b) => !b.checked)).toBe(true);
    // Nothing chosen: both "Videre" buttons are disabled.
    for (const b of screen.getAllByRole("button", {
      name: /Videre: opret hold/,
    }))
      expect(b).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Vælg alle" }));
    expect(boxes().every((b) => b.checked)).toBe(true);
    // One off: the button offers "Vælg alle" again.
    await user.click(boxes()[0]);
    expect(
      screen.getByRole("button", { name: "Vælg alle" }),
    ).toBeInTheDocument();
  });

  it("Vælg alle ticks every game again after some were unticked", async () => {
    const user = start();
    const boxes = () => screen.getAllByRole("checkbox") as HTMLInputElement[];
    await user.click(boxes()[0]);
    await user.click(boxes()[2]);
    await user.click(screen.getByRole("button", { name: "Vælg alle" }));
    expect(boxes().every((b) => b.checked)).toBe(true);
  });

  it("asks before Vælg ingen once results exist, and keeps the games on a no", async () => {
    const user = start();
    await setUpEvening(user);
    await user.click(screen.getByRole("button", { name: /^\d+.*Snup koppen/ }));
    await user.click(screen.getByRole("button", { name: "Plus for Mormor" }));
    await user.click(screen.getByRole("button", { name: /Alle spil/ }));
    await user.click(screen.getByRole("button", { name: "Vælg spil" }));
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await user.click(screen.getByRole("button", { name: "Vælg ingen" }));
    expect(confirm).toHaveBeenCalledOnce();
    const boxes = () => screen.getAllByRole("checkbox") as HTMLInputElement[];
    expect(boxes().every((b) => b.checked)).toBe(true);
    confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Vælg ingen" }));
    expect(boxes().every((b) => !b.checked)).toBe(true);
    confirm.mockRestore();
  });

  it("with teams, the top button says Klar! and goes back to the game list", async () => {
    const user = start();
    await setUpEvening(user);
    await user.click(screen.getByRole("button", { name: "Vælg spil" }));
    const klar = screen.getAllByRole("button", { name: /Klar! \(8 spil\)/ });
    expect(klar).toHaveLength(2);
    await user.click(klar[0]);
    expect(heading()).toHaveTextContent("Aftenens spil");
  });

  it("Videre: opret hold is at the top of the list as well as the bottom", async () => {
    const user = start();
    const buttons = screen.getAllByRole("button", {
      name: /Videre: opret hold/,
    });
    expect(buttons).toHaveLength(2);
    const firstGame = screen.getAllByRole("checkbox")[0];
    expect(
      buttons[0].compareDocumentPosition(firstGame) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await user.click(buttons[0]);
    expect(heading()).toHaveTextContent("Aftenens hold");
    expect(
      screen.getByRole("button", { name: "Start julespillene →" }),
    ).toBeInTheDocument();
  });

  it("renamed texts: Ram koppen and Flip en kop", () => {
    const names = DEFAULT_GAMES.map((g) => g.name);
    expect(names).toContain("Ram koppen");
    expect(names).not.toContain("Pust dem ned");
    const flip = DEFAULT_GAMES.find((g) => g.id === "flip-cup-kryds-bolle")!;
    expect(flip.description).toMatch(/Flip en kop/);
    expect(flip.description).not.toMatch(/Vip/);
  });

  it("the teams screen says the teams should be equally big", async () => {
    const user = start();
    await user.click(
      screen.getAllByRole("button", { name: /Videre: opret hold/ })[0],
    );
    expect(
      screen.getByText(/lige store hold.*flere gange/),
    ).toBeInTheDocument();
    await addTeams(user, ["Hold Rudolf", "Mormor"]);
    expect(
      screen.getByText(/lige store hold.*flere gange/),
    ).toBeInTheDocument();
  });

  it("shows each game's equipment right on its card", () => {
    start();
    for (const g of DEFAULT_GAMES) {
      const list = screen.getByRole("list", { name: `Udstyr til ${g.name}` });
      expect(
        within(list)
          .getAllByRole("listitem")
          .map((li) => li.textContent),
      ).toEqual(g.equipment);
    }
  });

  it("every ℹ️ button shows equipment, rules and how points are given, without ✎", async () => {
    const user = start();
    for (const g of DEFAULT_GAMES) {
      await user.click(
        screen.getByRole("button", { name: `Detaljer om ${g.name}` }),
      );
      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveTextContent(g.name);
      for (const item of g.equipment ?? [])
        expect(within(dialog).getByText(item)).toBeTruthy();
      expect(dialog).toHaveTextContent(g.description);
      expect(within(dialog).queryByRole("button", { name: /Ret/ })).toBeNull();
      await user.click(within(dialog).getByRole("button", { name: "Luk" }));
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("closes details with Escape and with a tap outside", async () => {
    const user = start();
    await user.click(
      screen.getByRole("button", { name: /Detaljer om Kop-hænder/ }),
    );
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(
      screen.getByRole("button", { name: /Detaljer om Kop-hænder/ }),
    );
    await user.click(document.querySelector(".sheet-backdrop")!);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("unticking a game removes it from the evening and is saved", async () => {
    const user = start();
    await user.click(screen.getByRole("checkbox", { name: /Kop-hænder/ }));
    await user.click(
      screen.getAllByRole("button", { name: /Videre: opret hold/ })[0],
    );
    await addTeams(user, ["Hold Rudolf", "Mormor"]);
    await user.click(
      screen.getByRole("button", { name: /Start julespillene/ }),
    );
    expect(
      screen.queryByRole("button", { name: /^\d+.*Kop-hænder/ }),
    ).toBeNull();
    expect(screen.getAllByRole("button", { name: /^\d+/ })).toHaveLength(
      DEFAULT_GAMES.length - 1,
    );
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(
      saved.games.find((g: { id: string }) => g.id === "kop-haender").selected,
    ).toBe(false);
  });

  it("the game list shows equipment under each game too", async () => {
    const user = start();
    await setUpEvening(user);
    for (const g of DEFAULT_GAMES)
      expect(
        screen.getByRole("list", { name: `Udstyr til ${g.name}` }),
      ).toBeInTheDocument();
  });
});

describe("teams and playing", () => {
  it("plays a whole evening: placement and points add up in the standings", async () => {
    const user = start();
    await setUpEvening(user);

    // Placement game: Mormor first, Hold Rudolf second.
    await user.click(screen.getByRole("button", { name: /^\d+.*Ram koppen/ }));
    await user.click(screen.getByRole("button", { name: /Mormor/ }));
    await user.click(screen.getByRole("button", { name: /Hold Rudolf/ }));
    await user.click(screen.getByRole("button", { name: "Afslut spil" }));
    expect(screen.getByText(/Vinder: Mormor/)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /Alle spil/ }));

    // Point game: Hold Rudolf 2, Mormor 0.
    await user.click(screen.getByRole("button", { name: /^\d+.*Snup koppen/ }));
    expect(
      within(
        screen.getByRole("list", { name: "Udstyr til Snup koppen" }),
      ).getByText("1 plastikkop pr. par"),
    ).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Plus for Hold Rudolf" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Plus for Hold Rudolf" }),
    );
    await user.click(screen.getByRole("button", { name: "Afslut spil" }));

    await user.click(screen.getByRole("button", { name: /Stilling/ }));
    const rows = screen.getAllByRole("listitem").map((li) => li.textContent);
    // 2 teams: a win = 2 stars, 2nd place = 1 star. 3 stars each, 1 win each → shared 1st.
    expect(rows[0]).toMatch(/3 ⭐/);
    expect(rows[1]).toMatch(/3 ⭐/);
    expect(screen.getByText("2 af 8 spil er spillet.")).toBeTruthy();
  });

  it("starts a game from its details", async () => {
    const user = start();
    await setUpEvening(user);
    await user.click(
      screen.getByRole("button", { name: "Detaljer om Snup koppen" }),
    );
    await user.click(screen.getByRole("button", { name: /Spil Snup koppen/ }));
    expect(
      screen.getByRole("button", { name: "Plus for Mormor" }),
    ).toBeTruthy();
  });

  it("sends you to the teams before a game can be played", async () => {
    const user = start({
      players: [],
      games: DEFAULT_GAMES,
      results: { "kop-haender": { order: [], points: {}, finished: false } },
    });
    expect(heading()).toHaveTextContent("Aftenens spil");
    await user.click(screen.getByRole("button", { name: /Opret hold først/ }));
    expect(heading()).toHaveTextContent("Aftenens hold");
  });

  it("every tab works, also before anything is set up", async () => {
    const user = start();
    for (const [tab, title] of [
      [/Hold/, "Aftenens hold"],
      [/Stilling/, "Stillingen"],
      [/Spil/, "Vælg aftenens spil"],
    ] as const) {
      await user.click(
        within(screen.getByRole("navigation")).getByRole("button", {
          name: tab,
        }),
      );
      expect(heading()).toHaveTextContent(title);
      expect(screen.queryByRole("alert")).toBeNull();
    }
  });
});

describe("details sheet", () => {
  it("locks page scrolling while open and unlocks on ✕, Escape and outside tap", async () => {
    const user = start();
    const open = () =>
      user.click(
        screen.getByRole("button", { name: "Detaljer om Kop-hænder" }),
      );
    for (const close of [
      () => user.click(screen.getByRole("button", { name: "Luk" })),
      () => user.keyboard("{Escape}"),
      () => user.click(document.querySelector(".sheet-backdrop")!),
    ]) {
      await open();
      expect(document.body).toHaveClass("no-scroll");
      await close();
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.body).not.toHaveClass("no-scroll");
    }
  });

  it("offers ▶ only for a chosen game when teams exist", async () => {
    const user = start();
    // Step 1, no teams: a chosen game says "Opret hold først", never ▶.
    await user.click(
      screen.getByRole("button", { name: "Detaljer om Snup koppen" }),
    );
    expect(
      screen.queryByRole("button", { name: /Spil Snup koppen/ }),
    ).toBeNull();
    await user.click(screen.getByRole("button", { name: /Opret hold først/ }));
    expect(heading()).toHaveTextContent("Aftenens hold");

    await addTeams(user, ["Hold Rudolf", "Mormor"]);
    await user.click(
      screen.getByRole("button", { name: /Start julespillene/ }),
    );
    await user.click(screen.getByRole("button", { name: "Vælg spil" }));
    // An unchosen game: neither ▶ nor "Opret hold".
    await user.click(screen.getByRole("checkbox", { name: /Snup koppen/ }));
    await user.click(
      screen.getByRole("button", { name: "Detaljer om Snup koppen" }),
    );
    expect(
      screen.queryByRole("button", { name: /Spil Snup koppen/ }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Opret hold først/ }),
    ).toBeNull();
    await user.keyboard("{Escape}");
    // A chosen game with teams: ▶ is there.
    await user.click(
      screen.getByRole("button", { name: "Detaljer om Kop-hænder" }),
    );
    expect(
      screen.getByRole("button", { name: /Spil Kop-hænder/ }),
    ).toBeInTheDocument();
  });
});

describe("blocked or full storage (Safari private mode)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("keeps playing when saving fails", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const user = start();
    await setUpEvening(user);
    await user.click(screen.getByRole("button", { name: /^\d+.*Snup koppen/ }));
    await user.click(screen.getByRole("button", { name: "Plus for Mormor" }));
    await user.click(screen.getByRole("button", { name: "Afslut spil" }));
    expect(screen.getByText(/Vinder: Mormor/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("starts normally when reading fails", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    start();
    expect(heading()).toHaveTextContent("Vælg aftenens spil");
  });
});

describe("saved data from older or broken versions", () => {
  const cases: [string, unknown][] = [
    ["broken JSON", "{oops"],
    [
      "the first version's games",
      {
        players: [
          { id: "a", name: "Mor", emoji: "🎅" },
          { id: "b", name: "Far", emoji: "🤶" },
        ],
        games: [
          {
            id: "pebernodder",
            name: "Pebernødde-sug",
            emoji: "🍪",
            description: "x",
            mode: "point",
            selected: true,
          },
        ],
        results: {
          pebernodder: { order: [], points: { a: 1 }, finished: true },
        },
      },
    ],
    ["a game with no name or rules", { games: [{ id: "q" }] }],
    [
      "a cut game that was being played",
      {
        players: [
          { id: "a", name: "A", emoji: "🎅" },
          { id: "b", name: "B", emoji: "🤶" },
        ],
        games: [{ id: "minefelt", name: "Minefelt", selected: true }],
        results: {
          minefelt: { order: ["a", "b"], points: {}, finished: true },
        },
      },
    ],
    [
      "results for a deleted game and team",
      {
        players: [],
        results: { gone: { order: ["nobody"], points: {}, finished: true } },
      },
    ],
  ];

  it.each(cases)(
    "%s: choosing, details and standings still work",
    async (_, saved) => {
      const user = start(saved);
      if (screen.queryByRole("button", { name: "Vælg spil" }))
        await user.click(screen.getByRole("button", { name: "Vælg spil" }));
      expect(screen.getAllByRole("checkbox")).toHaveLength(
        DEFAULT_GAMES.length,
      );
      await user.click(screen.getAllByRole("checkbox")[0]);
      await user.click(
        screen.getAllByRole("button", { name: /^Detaljer om / })[0],
      );
      expect(screen.getByRole("dialog")).toBeTruthy();
      await user.click(screen.getByRole("button", { name: "Luk" }));
      await user.click(screen.getByRole("button", { name: /Stilling/ }));
      expect(heading()).toHaveTextContent("Stillingen");
      expect(screen.queryByRole("alert")).toBeNull();
      // Results for cut or unknown games never count in the standings.
      expect(document.body.textContent).not.toMatch(/[1-9]\d* ⭐/);
      expect(screen.queryByText(/^[1-9]\d* af \d+ spil er spillet/)).toBeNull();
    },
  );
});

describe("error safety net", () => {
  it("shows a way back instead of a blank page when a screen crashes", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Boom = () => {
      throw new Error("kaboom");
    };
    const onRecover = vi.fn();
    const user = userEvent.setup();
    render(
      <ErrorBoundary onRecover={onRecover}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("noget gik galt");
    expect(screen.getByRole("alert")).toHaveTextContent("kaboom");
    await user.click(
      screen.getByRole("button", { name: "Tilbage til spillene" }),
    );
    expect(onRecover).toHaveBeenCalled();
  });
});
