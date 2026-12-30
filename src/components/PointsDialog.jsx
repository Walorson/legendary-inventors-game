import { useEffect, useRef } from "react";
import ItemToken from "./ItemToken";
import PointsToken from "./PointsToken";
import { SequenceSteps, SequenceTrack } from "./SequenceSteps";
import { eraLabel, getCardNumbers, getPointSources, getPoints, getSequences, hasProfession } from "./gameLogic";
import { t } from "../i18n";
import "./PointsDialog.css";

// Skąd są punkty: podpis po prawej stronie wiersza
const kindLabel = ({ type, era, boost, partial }) => {
  if (type === "quest") return partial ? t("Część zadania") : t("Oświecenie");
  if (type === "token") return t("Żeton");
  if (type === "sequence") return t("Sekwencja");
  if (type === "forge") return t("Kuźnia");
  if (type === "leonardo") return t("Nobel");
  return `${t("Karta")} · ${eraLabel(era)}${boost > 1 ? ` · ×${boost}` : ""}`;
};

// Lista: za co gracz ma punkty zwycięstwa, od najcenniejszych
export default function PointsDialog({ player, onClose }) {
  const closeRef = useRef(null);
  const sources = getPointSources(player);
  const { inventions, sequence, tokens, quests, forge, leonardo, total } = getPoints(player);
  const groups = [
    { label: t("Karty"), points: inventions },
    { label: t("Sekwencja"), points: sequence },
    { label: t("Żetony"), points: tokens },
    { label: t("Zadania"), points: quests },
    // tylko z kuźnią
    ...(forge > 0 ? [{ label: t("Kuźnia"), points: forge }] : []),
    // tylko Nobel
    ...(leonardo > 0 ? [{ label: t("Leonardo"), points: leonardo }] : []),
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
            {t("Punkty zwycięstwa: {total}", { total })}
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
          <SequenceTrack cards={getCardNumbers(player)} sequence={getSequences(player).flat()} />
          <p className="points-dialog__hint">
            {player.flexSequences
              ? t("Każde co najmniej dwa kolejne numery to osobna sekwencja: 2 punkty za każdy numer po pierwszym, na przykład 3, 4, 5 to 4 punkty. W sekwencji połączonej łańcuchem liczy się też pierwszy numer. Powtórzone karty nic nie dodają.")
              : t("Sekwencja numerów z kart wynalazków zaczyna się od 0 i daje dwa razy tyle punktów, ile wynosi jej ostatni numer, najwyżej 18. Liczy się tylko raz: powtórzone karty nic do niej nie dodają.")}
            {hasProfession(player, "archivist") &&
              ` ${t("Mistrz dokumentacji: każdy łańcuch w sekwencji podwaja punkty za nią, razem najwyżej ×4.")}`}
          </p>
        </section>

        {sources.length === 0 ? (
          <p className="points-dialog__empty">
            {t("Jeszcze bez punktów. Dają je karty wynalazków, ich sekwencja, żetony punktów i wykonane zadania naukowców.")}
          </p>
        ) : (
          <ul className="points-dialog__list" tabIndex={0} aria-label={t("Za co są punkty")}>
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
          {t("Zamknij")}
        </button>
      </div>
    </div>
  );
}
