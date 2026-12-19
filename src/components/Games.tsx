import { useEffect, useState } from "react";
import { GAME_EMOJIS } from "../defaults";
import { newId, type Game, type State } from "../model";
import { GameDetails, KitList } from "./GameDetails";

type Props = {
  state: State;
  onGames: (games: Game[]) => void;
  onOpen: (gameId: string) => void;
  /** Go on to creating teams/players (step 2). */
  onNeedPlayers: () => void;
};

const blank = (): Game => ({
  id: newId(),
  name: "",
  emoji: "🎄",
  description: "",
  equipment: [],
  mode: "placering",
  selected: true,
  custom: true,
});

export function Games({ state, onGames, onOpen, onNeedPlayers }: Props) {
  const [editing, setEditing] = useState<Game | null>(null);
  const [details, setDetails] = useState<Game | null>(null);
  const [showKit, setShowKit] = useState(false);
  // Step 1 is choosing games: start there until teams/players exist and nothing is played yet.
  const needPlayers = state.players.length < 2;
  const [choosing, setChoosing] = useState(
    () => needPlayers && Object.keys(state.results).length === 0,
  );
  const selected = state.games.filter((g) => g.selected);
  useEffect(() => {
    window.scrollTo(0, 0); // block body: see App.tsx
  }, [choosing, editing]);

  const save = (g: Game) => {
    const exists = state.games.some((x) => x.id === g.id);
    onGames(
      exists
        ? state.games.map((x) => (x.id === g.id ? g : x))
        : [...state.games, g],
    );
    setEditing(null);
  };

  if (editing) {
    return (
      <GameEditor
        game={editing}
        onSave={save}
        onCancel={() => setEditing(null)}
        onDelete={
          state.games.some((x) => x.id === editing.id)
            ? () => {
                onGames(state.games.filter((x) => x.id !== editing.id));
                setEditing(null);
              }
            : undefined
        }
      />
    );
  }

  const overlay = showKit ? (
    <KitList games={selected} onClose={() => setShowKit(false)} />
  ) : details ? (
    <GameDetails
      game={details}
      onClose={() => setDetails(null)}
      onEdit={() => {
        setDetails(null);
        setEditing(details);
      }}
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

  if (choosing || selected.length === 0) {
    return (
      <section className="panel">
        {overlay}
        <p className="step">Trin 1 af 2</p>
        <h2>Vælg aftenens spil</h2>
        <button
          className="btn btn-ghost small kit-btn"
          disabled={selected.length === 0}
          onClick={() => setShowKit(true)}
        >
          🧰 Udstyr til de valgte spil
        </button>
        <ul className="list">
          {state.games.map((g) => (
            <li
              key={g.id}
              className={`card row selectable ${g.selected ? "on" : ""}`}
            >
              <label className="grow row">
                <input
                  type="checkbox"
                  checked={g.selected}
                  onChange={() =>
                    onGames(
                      state.games.map((x) =>
                        x.id === g.id ? { ...x, selected: !x.selected } : x,
                      ),
                    )
                  }
                />
                <span className="game-emoji">{g.emoji}</span>
                <span className="grow">
                  <span className="name">{g.name}</span>
                  <span className="sub">
                    {g.mode === "placering" ? "Placering" : "Point"}
                    {g.equipment?.length
                      ? ` · 🧰 ${g.equipment.length} ting`
                      : ""}
                  </span>
                </span>
              </label>
              <button
                className="icon-btn"
                aria-label={`Detaljer om ${g.name}`}
                onClick={() => setDetails(g)}
              >
                ℹ️
              </button>
              <button
                className="icon-btn"
                aria-label={`Ret ${g.name}`}
                onClick={() => setEditing(g)}
              >
                ✎
              </button>
            </li>
          ))}
        </ul>
        <button
          className="btn btn-ghost wide"
          onClick={() => setEditing(blank())}
        >
          + Nyt spil
        </button>
        <button
          className="btn btn-red wide"
          disabled={selected.length === 0}
          onClick={() => {
            setChoosing(false);
            if (needPlayers) onNeedPlayers();
          }}
        >
          {needPlayers
            ? "Videre: opret hold →"
            : `Klar! (${selected.length} spil)`}
        </button>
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
      <button
        className="btn btn-ghost small kit-btn"
        onClick={() => setShowKit(true)}
      >
        🧰 Udstyr til aftenen
      </button>
      {needPlayers && (
        <button className="btn btn-red wide" onClick={onNeedPlayers}>
          Opret hold først →
        </button>
      )}
      <ul className="list">
        {selected.map((g, i) => {
          const r = state.results[g.id];
          const status = r?.finished
            ? "done"
            : r && (r.order.length || Object.keys(r.points).length)
              ? "busy"
              : "todo";
          return (
            <li key={g.id} className="row tile-row">
              <button
                className={`card row game-tile grow ${status}`}
                onClick={() => onOpen(g.id)}
              >
                <span className="num">{i + 1}</span>
                <span className="game-emoji">{g.emoji}</span>
                <span className="grow name">{g.name}</span>
                <span className="status">
                  {status === "done" ? "✅" : status === "busy" ? "⏳" : "▶"}
                </span>
              </button>
              <button
                className="icon-btn"
                aria-label={`Detaljer om ${g.name}`}
                onClick={() => setDetails(g)}
              >
                ℹ️
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function GameEditor({
  game,
  onSave,
  onCancel,
  onDelete,
}: {
  game: Game;
  onSave: (g: Game) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [g, setG] = useState(game);
  const [equipmentText, setEquipmentText] = useState(
    (game.equipment ?? []).join("\n"),
  );
  return (
    <section className="panel">
      <h2>{onDelete ? "Ret spil" : "Nyt spil"}</h2>
      <label className="field">
        Navn
        <input
          value={g.name}
          maxLength={40}
          onChange={(e) => setG({ ...g, name: e.target.value })}
        />
      </label>
      <div className="field">
        Ikon
        <div className="emoji-pick">
          {GAME_EMOJIS.map((e) => (
            <button
              key={e}
              className={e === g.emoji ? "on" : ""}
              onClick={() => setG({ ...g, emoji: e })}
            >
              {e}
            </button>
          ))}
        </div>
      </div>
      <label className="field">
        Regler
        <textarea
          rows={3}
          value={g.description}
          onChange={(e) => setG({ ...g, description: e.target.value })}
        />
      </label>
      <label className="field">
        Udstyr (én ting pr. linje)
        <textarea
          rows={6}
          value={equipmentText}
          placeholder={"6 plastikkopper\n1 bind for øjnene"}
          onChange={(e) => setEquipmentText(e.target.value)}
        />
      </label>
      <div className="field">
        Sådan findes vinderen
        <div className="seg">
          <button
            className={g.mode === "placering" ? "on" : ""}
            onClick={() => setG({ ...g, mode: "placering" })}
          >
            🏁 Placering
          </button>
          <button
            className={g.mode === "point" ? "on" : ""}
            onClick={() => setG({ ...g, mode: "point" })}
          >
            🔢 Point
          </button>
        </div>
        {g.mode === "point" && (
          <label className="row check">
            <input
              type="checkbox"
              checked={!!g.lowWins}
              onChange={(e) => setG({ ...g, lowWins: e.target.checked })}
            />
            Færrest point vinder
          </label>
        )}
      </div>
      <button
        className="btn btn-red wide"
        disabled={!g.name.trim()}
        onClick={() =>
          onSave({
            ...g,
            name: g.name.trim(),
            equipment: equipmentText
              .split("\n")
              .map((x) => x.trim())
              .filter(Boolean),
          })
        }
      >
        Gem
      </button>
      <button className="btn btn-ghost wide" onClick={onCancel}>
        Annullér
      </button>
      {onDelete && (
        <button className="btn btn-link wide" onClick={onDelete}>
          Slet spillet
        </button>
      )}
    </section>
  );
}
