import { useEffect, useRef } from "react";
import PointsToken from "./PointsToken";
import InventorTile from "./InventorTile";
import QuestGauge from "./QuestGauge";
import { getQuest, isEnlightened, questEarned, questPart } from "./gameLogic";
import { STATS } from "../data/stats";
import { fitWindow } from "./fitWindow";
import { inventorName, t } from "../i18n";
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

  // „Częściowe zadanie”: ile daje jedna statystyka i ile z całej nagrody już ktoś dostał
  const part = questPart(inventor);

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
              {inventor.asleep && ` · ${t("śpi")}`}
            </p>
            <h2 className="inventor-preview__title" id="inventor-preview-title">
              {inventorName(inventor.name)}
            </h2>
          </header>

          <ul className="quest-gauges" aria-label={t("Zadanie do Oświecenia")}>
            {STATS.map(({ name, icon }, i) => (
              <QuestGauge key={name} name={name} icon={icon} value={inventor.stats[i]} goal={quest[i]} />
            ))}
          </ul>

          <p
            className={`inventor-preview__quest ${
              enlightened ? "inventor-preview__quest--done" : ""
            }`}
          >
            <strong>{enlightened ? t("Oświecenie!") : t("Do Oświecenia brakuje ulepszeń: {missing}", { missing })}</strong>
            <span>
              {enlightened
                ? t("Zadanie wykonane.")
                : t("Podnieś każdą wskazówkę do kolorowego pola. Ulepszenia idą po kolei: 1, 2, 3, 4.")}
              {!enlightened && part > 0 && (
                <>
                  {" "}
                  {t("Każda ukończona statystyka: {part} pkt. Zdobyte: {earned} z {total}.", {
                    part,
                    earned: questEarned(inventor),
                    total: inventor.questReward,
                  })}
                </>
              )}
            </span>
            <span className="inventor-preview__reward">
              {inventor.rewardedTo
                ? t("Nagroda trafiła do: {name}", { name: inventor.rewardedTo })
                : enlightened ? t("Zdobyta nagroda:") : t("Nagroda:")}
              <PointsToken points={inventor.questReward} />
            </span>
          </p>

          <button
            type="button"
            className="inventor-preview__close"
            ref={closeRef}
            onClick={onClose}
          >
            {t("Zamknij")}
          </button>
        </div>
      </div>
    </div>
  );
}
