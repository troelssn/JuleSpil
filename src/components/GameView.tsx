import {
  emptyResult,
  PAIR_HINT,
  perTeamText,
  places,
  starsForPlace,
  type Game,
  type GameResult,
  type Player,
} from "../model";
import { Equipment } from "./Games";

type Props = {
  game: Game;
  players: Player[];
  result: GameResult | undefined;
  onResult: (r: GameResult) => void;
  onBack: () => void;
};

const MEDALS = ["🥇", "🥈", "🥉"];

export function GameView({ game, players, result, onResult, onBack }: Props) {
  const r = result ?? emptyResult();
  const pl = places(game, r, players);
  const allPlaced =
    game.mode === "point" || players.every((p) => pl[p.id] !== undefined);

  const tapPlace = (id: string) => {
    if (r.finished) return;
    const order = r.order.includes(id)
      ? r.order.filter((x) => x !== id)
      : [...r.order, id];
    onResult({ ...r, order });
  };

  const bump = (id: string, delta: number) => {
    if (r.finished) return;
    onResult({
      ...r,
      points: { ...r.points, [id]: (r.points[id] ?? 0) + delta },
    });
  };

  return (
    <section className="panel game-view">
      <button className="btn btn-link back" onClick={onBack}>
        ← Alle spil
      </button>
      <h2 className="game-title">
        <span className="game-emoji big">{game.emoji}</span> {game.name}
      </h2>
      {game.description && <p className="rules">{game.description}</p>}
      <Equipment game={game} compact />
      {game.perTeam !== undefined && (
        <p className="per-team">
          {/* Only the short version here, so the team buttons stay on screen. */}
          <strong>👥 {perTeamText(game)}</strong>
          {typeof game.perTeam === "number" && game.perTeam >= 2 && (
            <> {PAIR_HINT}</>
          )}
        </p>
      )}

      {game.mode === "placering" ? (
        <>
          <p className="hint">
            Tryk på holdene i den rækkefølge de bliver færdige. Tryk igen for at
            fortryde.
          </p>
          <ul className="list">
            {players.map((p) => {
              const place = pl[p.id];
              return (
                <li key={p.id}>
                  <button
                    className={`card row player-btn ${place ? "placed" : ""}`}
                    onClick={() => tapPlace(p.id)}
                    disabled={r.finished}
                  >
                    <span className="avatar">{p.emoji}</span>
                    <span className="grow name">{p.name}</span>
                    <span className="place">
                      {place ? (MEDALS[place - 1] ?? `${place}.`) : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <>
          <p className="hint">
            {game.lowWins ? "Færrest point vinder." : "Flest point vinder."}
          </p>
          <ul className="list">
            {players.map((p) => (
              <li key={p.id} className="card row">
                <span className="avatar">{p.emoji}</span>
                <span className="grow name">
                  {p.name}
                  {r.finished && (
                    <span className="sub">
                      {MEDALS[pl[p.id] - 1] ?? `${pl[p.id]}. plads`}
                    </span>
                  )}
                </span>
                <button
                  className="round-btn"
                  onClick={() => bump(p.id, -1)}
                  disabled={r.finished}
                  aria-label={`Minus for ${p.name}`}
                >
                  −
                </button>
                <span className="score">{r.points[p.id] ?? 0}</span>
                <button
                  className="round-btn plus"
                  onClick={() => bump(p.id, 1)}
                  disabled={r.finished}
                  aria-label={`Plus for ${p.name}`}
                >
                  +
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {r.finished ? (
        <>
          <p className="done-banner">
            ⭐ Spillet er slut! Vinder:{" "}
            {players
              .filter((p) => pl[p.id] === 1)
              .map((p) => p.name)
              .join(" og ")}
          </p>
          <button
            className="btn btn-ghost wide"
            onClick={() => onResult({ ...r, finished: false })}
          >
            Ret resultatet
          </button>
        </>
      ) : (
        <>
          <button
            className="btn btn-gold wide"
            disabled={!allPlaced}
            onClick={() => onResult({ ...r, finished: true })}
          >
            Afslut spil
          </button>
          {!allPlaced && (
            <p className="hint center">Alle skal have en placering først.</p>
          )}
          {(r.order.length > 0 || Object.keys(r.points).length > 0) && (
            <button
              className="btn btn-link wide"
              onClick={() => onResult(emptyResult())}
            >
              Nulstil spillet
            </button>
          )}
        </>
      )}
      <p className="hint center small">
        Point til stillingen: 1. plads giver {starsForPlace(1, players.length)}{" "}
        ⭐, 2. plads {starsForPlace(2, players.length)} ⭐ osv.
      </p>
    </section>
  );
}
