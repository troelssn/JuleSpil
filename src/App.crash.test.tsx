// @vitest-environment jsdom
// The safety net must be wired into the real App: a crashing screen shows a way back,
// never a blank page, and teams/results stay saved.
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, type ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { STORAGE_KEY } from "./store";

const crash = vi.hoisted(() => ({ render: false, cleanup: false }));

vi.mock("./components/Scoreboard", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("./components/Scoreboard")>();
  return {
    Scoreboard: (props: ComponentProps<typeof actual.Scoreboard>) => {
      if (crash.render) throw new Error("render-boom");
      return <actual.Scoreboard {...props} />;
    },
  };
});

vi.mock("./components/Players", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./components/Players")>();
  return {
    Players: (props: ComponentProps<typeof actual.Players>) => {
      // Like the real bug: something goes wrong while the screen is being left.
      useEffect(() => {
        return () => {
          if (crash.cleanup) throw new Error("cleanup-boom");
        };
      }, []);
      return <actual.Players {...props} />;
    },
  };
});

const SAVED = {
  players: [
    { id: "a", name: "Hold Rudolf", emoji: "🎅" },
    { id: "b", name: "Mormor", emoji: "🤶" },
  ],
  results: { "kop-haender": { order: [], points: { a: 2 }, finished: true } },
};

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(SAVED));
  crash.render = false;
  crash.cleanup = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const tab = (name: RegExp) =>
  within(screen.getByRole("navigation")).getByRole("button", { name });

function expectDataKept() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
  expect(saved.players.map((p: { name: string }) => p.name)).toEqual([
    "Hold Rudolf",
    "Mormor",
  ]);
  expect(saved.results["kop-haender"].points).toEqual({ a: 2 });
}

describe("crash safety net in the app", () => {
  it("a screen that crashes while drawing shows the message, and Tilbage works", async () => {
    const user = userEvent.setup();
    render(<App />);
    crash.render = true;
    await user.click(tab(/Stilling/));
    expect(screen.getByRole("alert")).toHaveTextContent("noget gik galt");
    expect(screen.getByRole("navigation")).toBeInTheDocument(); // not blank
    crash.render = false;
    await user.click(
      screen.getByRole("button", { name: "Tilbage til spillene" }),
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Aftenens spil" }),
    ).toBeInTheDocument();
    expectDataKept();
  });

  it("tapping another tab also clears the message", async () => {
    const user = userEvent.setup();
    render(<App />);
    crash.render = true;
    await user.click(tab(/Stilling/));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    crash.render = false;
    await user.click(tab(/Hold/));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Aftenens hold" }),
    ).toBeInTheDocument();
  });

  it("a crash while LEAVING a screen (effect cleanup) is caught too, not a blank page", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(tab(/Hold/));
    expect(
      screen.getByRole("heading", { name: "Aftenens hold" }),
    ).toBeInTheDocument();
    crash.cleanup = true;
    await user.click(tab(/Spil/));
    expect(screen.getByRole("alert")).toHaveTextContent("cleanup-boom");
    expect(screen.getByRole("navigation")).toBeInTheDocument();
    crash.cleanup = false;
    await user.click(
      screen.getByRole("button", { name: "Tilbage til spillene" }),
    );
    expect(
      screen.getByRole("heading", { name: "Aftenens spil" }),
    ).toBeInTheDocument();
    expectDataKept();
  });
});
