import { useEffect, useState } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Games } from "./components/Games";
import { GameView } from "./components/GameView";
import { Players } from "./components/Players";
import { Scoreboard } from "./components/Scoreboard";
import { Snow } from "./components/Snow";
import { useStore } from "./store";

type Tab = "hold" | "spil" | "stilling";

export default function App() {
  const [state, setState] = useStore();
  // Order of the evening: 1. choose games, 2. create teams/players, then play.
  const [tab, setTab] = useState<Tab>("spil");
  const [openGame, setOpenGame] = useState<string | null>(null);
  const game = openGame
    ? state.games.find((g) => g.id === openGame)
    : undefined;

  // Every new screen starts at the top. On a long list (iPad) it otherwise opens mid-page.
  // Block body on purpose: new browsers return a Promise from scrollTo, and React
  // would try to call a returned value as a cleanup function (blank page, PR #4).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, openGame]);

  const go = (t: Tab) => {
    setOpenGame(null);
    setTab(t);
  };

  return (
    <>
      <Snow />
      <header className="top">
        <h1>
          {/* Each star stays with its word, so a line break never leaves a star alone. */}
          <span className="nowrap">
            <span className="star">★</span> Familie
          </span>{" "}
          <span className="nowrap">
            julespillet <span className="star">★</span>
          </span>
        </h1>
        <p className="tagline">Hvem bliver årets julemester?</p>
      </header>

      <main>
        <ErrorBoundary
          resetKey={`${tab}:${openGame ?? ""}`}
          onRecover={() => go("spil")}
        >
          {game ? (
            <GameView
              game={game}
              players={state.players}
              result={state.results[game.id]}
              onResult={(r) =>
                setState((s) => ({
                  ...s,
                  results: { ...s.results, [game.id]: r },
                }))
              }
              onBack={() => setOpenGame(null)}
            />
          ) : tab === "hold" ? (
            <Players
              players={state.players}
              onChange={(players) => setState((s) => ({ ...s, players }))}
              onNext={() => go("spil")}
            />
          ) : tab === "spil" ? (
            <Games
              state={state}
              onToggle={(id) =>
                setState((s) => ({
                  ...s,
                  games: s.games.map((g) =>
                    g.id === id ? { ...g, selected: !g.selected } : g,
                  ),
                }))
              }
              onSetAll={(selected) =>
                setState((s) => ({
                  ...s,
                  games: s.games.map((g) => ({ ...g, selected })),
                }))
              }
              onOpen={(id) =>
                state.players.length < 2 ? go("hold") : setOpenGame(id)
              }
              onNeedPlayers={() => go("hold")}
            />
          ) : (
            <Scoreboard
              state={state}
              onReset={() => setState((s) => ({ ...s, results: {} }))}
            />
          )}
        </ErrorBoundary>
      </main>

      <nav className="tabs">
        <button
          className={tab === "spil" || game ? "on" : ""}
          onClick={() => go("spil")}
        >
          <span>🎁</span>Spil
        </button>
        <button
          className={tab === "hold" && !game ? "on" : ""}
          onClick={() => go("hold")}
        >
          <span>👥</span>Hold
        </button>
        <button
          className={tab === "stilling" && !game ? "on" : ""}
          onClick={() => go("stilling")}
        >
          <span>🏆</span>Stilling
        </button>
      </nav>
    </>
  );
}
