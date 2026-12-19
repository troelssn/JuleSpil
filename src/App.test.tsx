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
  await user.click(screen.getByRole("button", { name: /Videre: opret hold/ }));
  await addTeams(user, ["Hold Rudolf", "Mormor"]);
  await user.click(screen.getByRole("button", { name: /Start spillene/ }));
  expect(heading()).toHaveTextContent("Aftenens spil");
}

describe("choosing games", () => {
  it("starts on step 1 with all 15 games", () => {
    start();
    expect(heading()).toHaveTextContent("Vælg aftenens spil");
    expect(screen.getAllByRole("checkbox")).toHaveLength(DEFAULT_GAMES.length);
  });

  it("every ✎ button opens the editor and Annullér goes back", async () => {
    const user = start();
    for (const g of DEFAULT_GAMES) {
      await user.click(screen.getByRole("button", { name: `Ret ${g.name}` }));
      expect(heading()).toHaveTextContent("Ret spil");
      expect(screen.getByLabelText("Navn")).toHaveValue(g.name);
      expect(screen.getByLabelText(/Udstyr/)).toHaveValue(
        (g.equipment ?? []).join("\n"),
      );
      await user.click(screen.getByRole("button", { name: "Annullér" }));
      expect(heading()).toHaveTextContent("Vælg aftenens spil");
    }
  });

  it("every ℹ️ button shows equipment, rules and how to win", async () => {
    const user = start();
    for (const g of DEFAULT_GAMES) {
      await user.click(
        screen.getByRole("button", { name: `Detaljer om ${g.name}` }),
      );
      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveTextContent(g.name);
      expect(dialog).toHaveTextContent("Udstyr");
      for (const item of g.equipment ?? [])
        expect(within(dialog).getByText(item)).toBeTruthy();
      expect(dialog).toHaveTextContent(g.description);
      expect(dialog).toHaveTextContent(
        g.mode === "placering" ? "Placering" : "Point",
      );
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

  it("goes from details to the editor", async () => {
    const user = start();
    await user.click(
      screen.getByRole("button", { name: /Detaljer om Ballonspillet/ }),
    );
    await user.click(screen.getByRole("button", { name: /Ret spillet/ }));
    expect(heading()).toHaveTextContent("Ret spil");
    expect(screen.getByLabelText("Navn")).toHaveValue("Ballonspillet");
  });

  it("shows one equipment list for all chosen games", async () => {
    const user = start();
    await user.click(screen.getByRole("checkbox", { name: /Kop-hænder/ }));
    await user.click(
      screen.getByRole("button", { name: /Udstyr til de valgte spil/ }),
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent(
      `de ${DEFAULT_GAMES.length - 1} valgte spil`,
    );
    expect(dialog).not.toHaveTextContent("Kop-hænder");
    expect(dialog).toHaveTextContent("Pust lysene ud");
    expect(dialog).toHaveTextContent("fyrfadslys");
  });

  it("saves changes to name, rules and equipment", async () => {
    const user = start();
    await user.click(screen.getByRole("button", { name: "Ret Kop-hænder" }));
    const name = screen.getByLabelText("Navn");
    await user.clear(name);
    await user.type(name, "Kop-hænder deluxe");
    const eq = screen.getByLabelText(/Udstyr/);
    await user.clear(eq);
    await user.type(eq, "  Spand  {Enter}{Enter}Vatkugler");
    await user.click(screen.getByRole("button", { name: "Gem" }));

    await user.click(
      screen.getByRole("button", { name: "Detaljer om Kop-hænder deluxe" }),
    );
    const items = within(screen.getByRole("dialog")).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual(["Spand", "Vatkugler"]);

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.games[0].name).toBe("Kop-hænder deluxe");
  });

  it("cannot save a game without a name", async () => {
    const user = start();
    await user.click(screen.getByRole("button", { name: "Ret Snup koppen" }));
    await user.clear(screen.getByLabelText("Navn"));
    expect(screen.getByRole("button", { name: "Gem" })).toBeDisabled();
  });

  it("creates and deletes a new game", async () => {
    const user = start();
    await user.click(screen.getByRole("button", { name: "+ Nyt spil" }));
    expect(heading()).toHaveTextContent("Nyt spil");
    await user.type(screen.getByLabelText("Navn"), "Nissehop");
    await user.type(screen.getByLabelText(/Udstyr/), "Sækkestol");
    await user.click(screen.getByRole("button", { name: "🔢 Point" }));
    await user.click(screen.getByRole("button", { name: "Gem" }));
    expect(screen.getByRole("checkbox", { name: /Nissehop/ })).toBeChecked();

    await user.click(screen.getByRole("button", { name: "Ret Nissehop" }));
    await user.click(screen.getByRole("button", { name: "Slet spillet" }));
    expect(screen.queryByText("Nissehop")).toBeNull();
  });
});

describe("teams and playing", () => {
  it("plays a whole evening: placement and points add up in the standings", async () => {
    const user = start();
    await setUpEvening(user);

    // Placement game: Mormor first, Hold Rudolf second.
    await user.click(
      screen.getByRole("button", { name: /^\d+.*Rul serpentinen af/ }),
    );
    await user.click(screen.getByRole("button", { name: /Mormor/ }));
    await user.click(screen.getByRole("button", { name: /Hold Rudolf/ }));
    await user.click(screen.getByRole("button", { name: "Afslut spil" }));
    expect(screen.getByText(/Vinder: Mormor/)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /Alle spil/ }));

    // Point game: Hold Rudolf 2, Mormor 0.
    await user.click(
      screen.getByRole("button", { name: /^\d+\s*🕯️\s*Pust lysene ud/ }),
    );
    expect(screen.getByText(/Udstyr \(/)).toBeTruthy();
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
    expect(screen.getByText("2 af 15 spil er spillet.")).toBeTruthy();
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
      results: { x: {} },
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
    await user.click(screen.getByRole("button", { name: /Start spillene/ }));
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
      "results for a deleted game and team",
      {
        players: [],
        results: { gone: { order: ["nobody"], points: {}, finished: true } },
      },
    ],
  ];

  it.each(cases)("%s: editing and details still work", async (_, saved) => {
    const user = start(saved);
    if (screen.queryByRole("button", { name: "Vælg spil" }))
      await user.click(screen.getByRole("button", { name: "Vælg spil" }));
    const edit = screen.getAllByRole("button", { name: /^Ret / })[0];
    await user.click(edit);
    expect(heading()).toHaveTextContent("Ret spil");
    await user.click(screen.getByRole("button", { name: "Annullér" }));
    await user.click(
      screen.getAllByRole("button", { name: /^Detaljer om / })[0],
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Luk" }));
    await user.click(screen.getByRole("button", { name: /Stilling/ }));
    expect(heading()).toHaveTextContent("Stillingen");
  });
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
