import { useEffect, useRef } from "react";
import ItemToken from "./ItemToken";
import PointsToken from "./PointsToken";
import { SequenceSteps, SequenceTrack } from "./SequenceSteps";
import { eraLabel, getCardNumbers, getPointSources, getPoints, getSequence } from "./gameLogic";
import "./PointsDialog.css";

// Skąd są punkty: podpis po prawej stronie wiersza
const kindLabel = ({ type, era }) => {
  if (type === "quest") return "Oświecenie";
  if (type === "token") return "Żeton";
  if (type === "sequence") return "Sekwencja";
  return `Karta · ${eraLabel(era)}`;
};

// Lista: za co gracz ma punkty zwycięstwa, od najcenniejszych
export default function PointsDialog({ player, onClose }) {
  const closeRef = useRef(null);
  const sources = getPointSources(player);
  const { inventions, sequence, tokens, quests, total } = getPoints(player);
  const groups = [
    { label: "Karty", points: inventions },
    { label: "Sekwencja", points: sequence },
    { label: "Żetony", points: tokens },
    { label: "Zadania", points: quests },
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

        <section className="points-dialog__sequences">
          <SequenceTrack cards={getCardNumbers(player)} sequence={getSequence(player)} />
          <p className="points-dialog__hint">
            Sekwencja numerów z kart wynalazków zaczyna się od 0 i daje dwa razy tyle
            punktów, ile wynosi jej ostatni numer, najwyżej 18. Liczy się tylko raz: powtórzone karty nic do niej
            nie dodają.
          </p>
        </section>

        {sources.length === 0 ? (
          <p className="points-dialog__empty">
            Jeszcze bez punktów. Dają je karty wynalazków, ich sekwencja, żetony punktów i
            wykonane zadania naukowców.
          </p>
        ) : (
          <ul className="points-dialog__list" tabIndex={0} aria-label="Za co są punkty">
            {sources.map((source) => (
              <li key={source.id}>
                {source.type === "token" ? (
                  <ItemToken item={source.item} as="span" />
                ) : (
                  <PointsToken points={source.points} />
                )}
                <span className="points-dialog__name">
                  {source.steps ? <SequenceSteps steps={source.steps} /> : source.name}
                </span>
                <span className="points-dialog__kind">{kindLabel(source)}</span>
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
