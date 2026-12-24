import { useEffect, useRef } from "react";
import PointsToken from "./PointsToken";
import InventorTile from "./InventorTile";
import { getQuest, isEnlightened } from "./gameLogic";
import { STATS } from "../data/stats";
import { quality } from "../images";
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

          <table className="inventor-preview__stats">
            <thead>
              <tr>
                <th scope="col">Umiejętność</th>
                <th scope="col">Ma</th>
                <th scope="col">Zadanie</th>
                <th scope="col">Postęp</th>
              </tr>
            </thead>
            <tbody>
              {STATS.map(({ name, icon }, i) => {
                const value = inventor.stats[i];
                const goal = quest[i];
                const done = goal > 0 && value >= goal;
                return (
                  <tr key={name} className={done ? "is-done" : undefined}>
                    <th scope="row">
                      <img src={quality(icon)} alt="" />
                      {name}
                    </th>
                    <td className="inventor-preview__value">{value}</td>
                    <td className="inventor-preview__value">
                      {goal > 0 ? goal : <span aria-label="nie wymaga">–</span>}
                    </td>
                    <td>
                      <span className="inventor-preview__pips" aria-hidden="true">
                        {Array.from({ length: goal }, (_, pip) => (
                          <span key={pip} className={pip < value ? "is-filled" : undefined} />
                        ))}
                        {done && <span className="inventor-preview__check">✓</span>}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <p
            className={`inventor-preview__quest ${
              enlightened ? "inventor-preview__quest--done" : ""
            }`}
          >
            <strong>{enlightened ? "Oświecenie!" : `Do Oświecenia brakuje: ${missing}`}</strong>
            <span>
              {enlightened
                ? "Zadanie wykonane."
                : "Ulepszaj umiejętności, aż każda osiągnie wartość z zadania."}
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
