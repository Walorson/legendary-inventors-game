import { useEffect, useRef } from "react";
import PointsToken from "./PointsToken";
import { eraLabel, getPointSources, getPoints } from "./gameLogic";
import "./PointsDialog.css";

// Lista: za co gracz ma punkty zwycięstwa, od najcenniejszych
export default function PointsDialog({ player, onClose }) {
  const closeRef = useRef(null);
  const sources = getPointSources(player);
  const { inventions, quests, total } = getPoints(player);
  const groups = [
    { label: "Wynalazki", points: inventions },
    { label: "Zadania naukowców", points: quests },
  ];

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="points-dialog"
      data-overlay
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="points-dialog__window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="points-dialog-title"
        style={{ "--player": player.color }}
      >
        <header className="points-dialog__header">
          <h2 className="points-dialog__title" id="points-dialog-title">
            <span className="points-dialog__owner">{player.name}</span>
            Punkty zwycięstwa: {total}
          </h2>
        </header>

        <dl className="points-dialog__groups">
          {groups.map(({ label, points }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {points}
                {total > 0 && <span> · {Math.round((points / total) * 100)}%</span>}
              </dd>
            </div>
          ))}
        </dl>

        {sources.length === 0 ? (
          <p className="points-dialog__empty">
            Jeszcze bez punktów. Dają je karty wynalazków i wykonane zadania naukowców.
          </p>
        ) : (
          <ul className="points-dialog__list" tabIndex={0} aria-label="Za co są punkty">
            {sources.map(({ id, type, name, era, points }) => (
              <li key={id}>
                <PointsToken points={points} />
                <span className="points-dialog__name">{name}</span>
                <span className="points-dialog__kind">
                  {type === "quest" ? "Oświecenie" : `Wynalazek · ${eraLabel(era)}`}
                </span>
              </li>
            ))}
          </ul>
        )}

        <button type="button" className="points-dialog__close" ref={closeRef} onClick={onClose}>
          Zamknij
        </button>
      </div>
    </div>
  );
}
