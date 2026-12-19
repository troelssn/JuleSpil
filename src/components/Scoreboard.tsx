import { standings, type State } from "../model";

const MEDALS = ["🥇", "🥈", "🥉"];

export function Scoreboard({
  state,
  onReset,
}: {
  state: State;
  onReset: () => void;
}) {
  const rows = standings(state);
  const played = state.games.filter(
    (g) => g.selected && state.results[g.id]?.finished,
  );
  const total = state.games.filter((g) => g.selected).length;

  return (
    <section className="panel">
      <h2>Stillingen</h2>
      <p className="hint">
        {played.length} af {total} spil er spillet.
      </p>

      {rows.length === 0 ? (
        <p className="hint">Tilføj spillere først.</p>
      ) : (
        <ol className="list podium">
          {rows.map((r) => (
            <li key={r.player.id} className={`card row rank-${r.place}`}>
              <span className="medal">
                {MEDALS[r.place - 1] ?? `${r.place}.`}
              </span>
              <span className="avatar">{r.player.emoji}</span>
              <span className="grow">
                <span className="name">{r.player.name}</span>
                {r.wins > 0 && (
                  <span className="sub">
                    {r.wins} {r.wins === 1 ? "sejr" : "sejre"}
                  </span>
                )}
              </span>
              <span className="total">{r.total} ⭐</span>
            </li>
          ))}
        </ol>
      )}

      {played.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th />
                {played.map((g) => (
                  <th key={g.id} title={g.name}>
                    {g.emoji}
                  </th>
                ))}
                <th>⭐</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.player.id}>
                  <th>{r.player.name}</th>
                  {played.map((g) => (
                    <td key={g.id}>{r.perGame[g.id] ?? "–"}</td>
                  ))}
                  <td className="strong">{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button
        className="btn btn-link wide"
        onClick={() => {
          if (
            confirm(
              "Slet alle resultater og start en ny juleaften? Spillere og spil bliver gemt.",
            )
          )
            onReset();
        }}
      >
        Ny juleaften (nulstil resultater)
      </button>
    </section>
  );
}
