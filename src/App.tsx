import { useEffect, useState } from "react";
import { Games } from "./components/Games";
import { GameView } from "./components/GameView";
import { Players } from "./components/Players";
import { Scoreboard } from "./components/Scoreboard";
import { Snow } from "./components/Snow";
import { useStore } from "./store";

type Tab = "spillere" | "spil" | "stilling";

export default function App() {
  const [state, setState] = useStore();
  const [tab, setTab] = useState<Tab>(
    state.players.length >= 2 ? "spil" : "spillere",
  );
  const [openGame, setOpenGame] = useState<string | null>(null);
  const game = openGame
    ? state.games.find((g) => g.id === openGame)
    : undefined;

  // Every new screen starts at the top. On a long list (iPad) it otherwise opens mid-page.
  useEffect(() => window.scrollTo(0, 0), [tab, openGame]);

  const go = (t: Tab) => {
    setOpenGame(null);
    setTab(t);
  };

  return (
    <>
      <Snow />
      <header className="top">
        <h1>
          <span className="star">★</span> JuleSpil{" "}
          <span className="star">★</span>
        </h1>
        <p className="tagline">Hvem bliver årets julemester?</p>
      </header>

      <main>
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
        ) : tab === "spillere" ? (
          <Players
            players={state.players}
            onChange={(players) => setState((s) => ({ ...s, players }))}
            onNext={() => go("spil")}
          />
        ) : tab === "spil" ? (
          <Games
            state={state}
            onGames={(games) => setState((s) => ({ ...s, games }))}
            onOpen={setOpenGame}
          />
        ) : (
          <Scoreboard
            state={state}
            onReset={() => setState((s) => ({ ...s, results: {} }))}
          />
        )}
      </main>

      <nav className="tabs">
        <button
          className={tab === "spillere" && !game ? "on" : ""}
          onClick={() => go("spillere")}
        >
          <span>🎅</span>Spillere
        </button>
        <button
          className={tab === "spil" || game ? "on" : ""}
          onClick={() => go("spil")}
        >
          <span>🎁</span>Spil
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
