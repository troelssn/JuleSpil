import { useEffect, useState } from "react";
import { perTeamShort, type Game, type State } from "../model";
import { GameDetails } from "./GameDetails";

type Props = {
  state: State;
  /** Turn a game on or off for the evening. The games themselves cannot be edited. */
  onToggle: (gameId: string) => void;
  /** Choose all games (true) or none (false). */
  onSetAll: (selected: boolean) => void;
  onOpen: (gameId: string) => void;
  /** Go on to creating teams (step 2). */
  onNeedPlayers: () => void;
};

/**
 * The equipment a game needs, shown right on the game's card: chips while choosing,
 * one short line once the evening is running (so the list stays short on a phone).
 */
export function Equipment({
  game,
  compact = false,
}: {
  game: Game;
  compact?: boolean;
}) {
  if (!game.equipment?.length) return null;
  return (
    <div className={`equip-inline${compact ? " compact" : ""}`}>
      <span className="equip-label">🧰 Udstyr</span>
      <ul aria-label={`Udstyr til ${game.name}`}>
        {game.equipment.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function Games({
  state,
  onToggle,
  onSetAll,
  onOpen,
  onNeedPlayers,
}: Props) {
  const [details, setDetails] = useState<Game | null>(null);
  // Step 1 is choosing games: start there until teams exist and nothing is played yet.
  const needPlayers = state.players.length < 2;
  const [choosing, setChoosing] = useState(
    () => needPlayers && Object.keys(state.results).length === 0,
  );
  const selected = state.games.filter((g) => g.selected);
  useEffect(() => {
    window.scrollTo(0, 0); // block body: see App.tsx
  }, [choosing]);

  const overlay = details ? (
    <GameDetails
      game={details}
      onClose={() => setDetails(null)}
      onStart={
        details.selected && !needPlayers
          ? () => {
              setDetails(null);
              onOpen(details.id);
            }
          : undefined
      }
      onNeedTeams={details.selected && needPlayers ? onNeedPlayers : undefined}
    />
  ) : null;

  const detailsButton = (g: Game) => (
    <button
      className="icon-btn"
      aria-label={`Detaljer om ${g.name}`}
      onClick={() => setDetails(g)}
    >
      ℹ️
    </button>
  );

  const allChosen = state.games.every((g) => g.selected);
  // Shown both at the top and at the bottom of the list.
  const nextButton = (wide: boolean) => (
    <button
      className={`btn btn-red ${wide ? "wide" : "small"}`}
      disabled={selected.length === 0}
      onClick={() => {
        setChoosing(false);
        if (needPlayers) onNeedPlayers();
      }}
    >
      {needPlayers ? "Videre: opret hold →" : `Klar! (${selected.length} spil)`}
    </button>
  );

  if (choosing || selected.length === 0) {
    return (
      <section className="panel">
        {overlay}
        <p className="step">Trin 1 af 2</p>
        <h2>Vælg aftenens spil</h2>
        <div className="row choose-top">
          <button
            className="btn btn-ghost small"
            onClick={() => {
              // Mid-evening, ask before taking every game off (results are kept).
              if (
                allChosen &&
                Object.keys(state.results).length > 0 &&
                !window.confirm(
                  "Fjern alle spil fra aftenen? Resultaterne gemmes og kommer igen, når spillene vælges igen.",
                )
              )
                return;
              onSetAll(!allChosen);
            }}
          >
            {allChosen ? "Vælg ingen" : "Vælg alle"}
          </button>
          <span className="grow" />
          {nextButton(false)}
        </div>
        <ul className="list">
          {state.games.map((g) => (
            <li
              key={g.id}
              className={`card selectable ${g.selected ? "on" : ""}`}
            >
              <div className="row">
                <label className="grow row">
                  <input
                    type="checkbox"
                    checked={g.selected}
                    onChange={() => onToggle(g.id)}
                  />
                  <span className="game-emoji">{g.emoji}</span>
                  <span className="grow">
                    <span className="name">{g.name}</span>
                    <span className="sub">
                      {g.mode === "placering" ? "Placering" : "Point"}
                      {g.perTeam !== undefined && ` · ${perTeamShort(g)}`}
                    </span>
                  </span>
                </label>
                {detailsButton(g)}
              </div>
              <Equipment game={g} />
            </li>
          ))}
        </ul>
        {nextButton(true)}
      </section>
    );
  }

  return (
    <section className="panel">
      {overlay}
      <div className="row between">
        <h2>Aftenens spil</h2>
        <button
          className="btn btn-ghost small"
          onClick={() => setChoosing(true)}
        >
          Vælg spil
        </button>
      </div>
      {needPlayers && (
        <button className="btn btn-red wide" onClick={onNeedPlayers}>
          Opret hold først →
        </button>
      )}
      <ul className="list play-list">
        {selected.map((g, i) => {
          const r = state.results[g.id];
          const status = r?.finished
            ? "done"
            : r && (r.order.length || Object.keys(r.points).length)
              ? "busy"
              : "todo";
          return (
            <li key={g.id} className={`card game-card ${status}`}>
              <div className="row tile-row">
                <button
                  className="row game-tile grow"
                  onClick={() => onOpen(g.id)}
                >
                  <span className="num">{i + 1}</span>
                  <span className="game-emoji">{g.emoji}</span>
                  <span className="grow tile-text">
                    <span className="name">{g.name}</span>
                    <span className="sub">{perTeamShort(g)}</span>
                  </span>
                  <span className="status" aria-hidden="true">
                    {status === "done" ? "✅" : status === "busy" ? "⏳" : "▶"}
                  </span>
                </button>
                {detailsButton(g)}
              </div>
              <Equipment game={g} compact />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
