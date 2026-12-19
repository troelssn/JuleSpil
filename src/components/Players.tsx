import { useState } from "react";
import { PLAYER_EMOJIS } from "../defaults";
import { FAIR_TEAMS, newId, type Player } from "../model";

type Props = {
  players: Player[];
  onChange: (players: Player[]) => void;
  onNext: () => void;
};

export function Players({ players, onChange, onNext }: Props) {
  const [name, setName] = useState("");

  const add = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const emoji = PLAYER_EMOJIS[players.length % PLAYER_EMOJIS.length];
    onChange([...players, { id: newId(), name: trimmed, emoji }]);
    setName("");
  };

  const cycleEmoji = (p: Player) => {
    const next =
      PLAYER_EMOJIS[
        (PLAYER_EMOJIS.indexOf(p.emoji) + 1) % PLAYER_EMOJIS.length
      ];
    onChange(players.map((x) => (x.id === p.id ? { ...x, emoji: next } : x)));
  };

  return (
    <section className="panel">
      <p className="step">Trin 2 af 2</p>
      <h2>Aftenens hold</h2>
      <form
        className="add-row"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Holdnavn"
          aria-label="Holdnavn"
          maxLength={20}
          enterKeyHint="done"
        />
        <button type="submit" className="btn btn-gold" disabled={!name.trim()}>
          Tilføj
        </button>
      </form>

      {players.length === 0 ? (
        <p className="hint">
          Opret holdene, fx "Hold Rudolf" eller bare "Mormor". Et hold kan godt
          være én person. Tryk på figuren for at skifte.
        </p>
      ) : (
        <ul className="list">
          {players.map((p) => (
            <li key={p.id} className="card row">
              <button
                className="avatar"
                onClick={() => cycleEmoji(p)}
                aria-label={`Skift figur for ${p.name}`}
              >
                {p.emoji}
              </button>
              <span className="grow name">{p.name}</span>
              <button
                className="icon-btn"
                aria-label={`Fjern ${p.name}`}
                onClick={() => onChange(players.filter((x) => x.id !== p.id))}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        className="btn btn-red wide"
        disabled={players.length < 2}
        onClick={onNext}
      >
        Start julespillene →
      </button>
      {players.length === 1 && (
        <p className="hint center">Der skal være mindst 2 hold.</p>
      )}
      <p className="hint small fair-teams">👥 {FAIR_TEAMS}</p>
    </section>
  );
}
