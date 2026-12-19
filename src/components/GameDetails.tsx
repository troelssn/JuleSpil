import { useEffect, useId, useRef, type ReactNode } from "react";
import { perTeamText, teamHints, winText, type Game } from "../model";

/** A panel that slides up over the page. Closes on ✕, Escape or a tap outside. */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  // Keep the latest onClose without re-running the effect (which would steal focus).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    document.body.classList.add("no-scroll");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("no-scroll");
    };
  }, []);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row between sheet-head">
          <h2 id={titleId}>{title}</h2>
          <button
            ref={closeRef}
            className="icon-btn"
            aria-label="Luk"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EquipmentList({ items }: { items: string[] | undefined }) {
  if (!items?.length) return <p className="hint">Intet særligt udstyr.</p>;
  return (
    <ul className="equipment">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** Everything about one game: equipment, rules and how the winner is found. */
export function GameDetails({
  game,
  onClose,
  onStart,
  onNeedTeams,
}: {
  game: Game;
  onClose: () => void;
  onStart?: () => void;
  /** Shown instead of ▶ when the game is chosen but there are no teams yet. */
  onNeedTeams?: () => void;
}) {
  return (
    <Sheet
      title={
        <>
          <span className="game-emoji big">{game.emoji}</span> {game.name}
        </>
      }
      onClose={onClose}
    >
      <h3>🧰 Udstyr</h3>
      <EquipmentList items={game.equipment} />
      {game.perTeam !== undefined && (
        <>
          <h3>👥 Hvem spiller</h3>
          <p>{perTeamText(game)}</p>
          {teamHints(game).map((h) => (
            <p key={h} className="hint small">
              {h}
            </p>
          ))}
        </>
      )}
      <h3>📜 Regler</h3>
      <p className="rules">
        {game.description || "Ingen regler skrevet endnu."}
      </p>
      <h3>🏆 Sådan gives point</h3>
      <p>{winText(game)}</p>
      <p className="hint small">
        I stillingen får 1. pladsen lige så mange ⭐ som der er hold, 2. pladsen
        én mindre osv.
      </p>
      {onStart && (
        <button className="btn btn-red wide" onClick={onStart}>
          ▶ Spil {game.name}
        </button>
      )}
      {onNeedTeams && (
        <button className="btn btn-red wide" onClick={onNeedTeams}>
          Opret hold først →
        </button>
      )}
    </Sheet>
  );
}
