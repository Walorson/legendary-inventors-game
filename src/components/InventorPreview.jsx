import { useEffect, useRef } from "react";
import PointsToken from "./PointsToken";
import InventorTile from "./InventorTile";
import QuestGauge from "./QuestGauge";
import { getQuest, isEnlightened } from "./gameLogic";
import { STATS } from "../data/stats";
import { fitWindow } from "./fitWindow";
import "./InventorPreview.css";

// Podgląd wynalazcy (dowolnego gracza): aktualne statystyki i zadanie do Oświecenia
export default function InventorPreview({ inventor, player, onClose }) {
  const closeRef = useRef(null);
  const quest = getQuest(inventor);
  const enlightened = isEnlightened(inventor);
  const missing = quest.reduce(
    (total, goal, i) => total + Math.max(0, goal - inventor.stats[i]),
    0
  );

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
      className="inventor-preview"
      data-overlay
      ref={fitWindow}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="inventor-preview__window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="inventor-preview-title"
        style={{ "--player": player.color }}
      >
        {/* w podglądzie karta zawsze stoi prosto, także gdy wynalazca śpi */}
        <div className="inventor-preview__card">
          <InventorTile inventor={{ ...inventor, asleep: false }} />
        </div>

        <div className="inventor-preview__info">
          <header>
            <p className="inventor-preview__owner">
              <strong>{player.name}</strong>
              {inventor.asleep && " · śpi"}
            </p>
            <h2 className="inventor-preview__title" id="inventor-preview-title">
              {inventor.name}
            </h2>
          </header>

          <ul className="quest-gauges" aria-label="Zadanie do Oświecenia">
            {STATS.map(({ name, icon }, i) => (
              <QuestGauge key={name} name={name} icon={icon} value={inventor.stats[i]} goal={quest[i]} />
            ))}
          </ul>

          <p
            className={`inventor-preview__quest ${
              enlightened ? "inventor-preview__quest--done" : ""
            }`}
          >
            <strong>{enlightened ? "Oświecenie!" : `Do Oświecenia brakuje ulepszeń: ${missing}`}</strong>
            <span>
              {enlightened
                ? "Zadanie wykonane."
                : "Podnieś każdą wskazówkę do kolorowego pola. Ulepszenia idą po kolei: 1, 2, 3, 4."}
            </span>
            <span className="inventor-preview__reward">
              {inventor.questReward === 0 ? (
                "Oświecony od początku gry, bez punktów"
              ) : (
                <>
                  {enlightened ? "Zdobyta nagroda:" : "Nagroda:"}
                  <PointsToken points={inventor.questReward} />
                </>
              )}
            </span>
          </p>

          <button
            type="button"
            className="inventor-preview__close"
            ref={closeRef}
            onClick={onClose}
          >
            Zamknij
          </button>
        </div>
      </div>
    </div>
  );
}
