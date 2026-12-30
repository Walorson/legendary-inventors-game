import { useEffect, useRef } from "react";
import PointsToken from "./PointsToken";
import InventorTile from "./InventorTile";
import QuestGauge from "./QuestGauge";
import { NIRVANA_POWER, isEnlightened, isNirvana, nextQuest, questEarned, questPart, questPoints } from "./gameLogic";
import { STATS } from "../data/stats";
import { fitWindow } from "./fitWindow";
import { inventorName, t } from "../i18n";
import "./InventorPreview.css";

// Podgląd wynalazcy (dowolnego gracza): aktualne statystyki i zadanie do Oświecenia,
// a u Naukowca po Oświeceniu zadanie do Nirwany
export default function InventorPreview({ inventor, player, onClose }) {
  const closeRef = useRef(null);
  const { quest, reward } = nextQuest(inventor);
  const enlightened = isEnlightened(inventor);
  const nirvana = isNirvana(inventor);
  const missing = quest.reduce(
    (total, goal, i) => total + Math.max(0, goal - inventor.stats[i]),
    0
  );

  const isDone = missing === 0;
  const toNirvana = enlightened && !isDone;
  let title = nirvana ? t("Nirwana!") : t("Oświecenie!");
  if (!isDone) title = toNirvana ? t("Do Nirwany brakuje ulepszeń: {missing}", { missing }) : t("Do Oświecenia brakuje ulepszeń: {missing}", { missing });
  let hint = t("Podnieś każdą wskazówkę do kolorowego pola. Ulepszenia idą po kolei: 1, 2, 3, 4.");
  if (isDone) hint = nirvana ? t("Każda statystyka działa odtąd o {power} mocniej.", { power: NIRVANA_POWER }) : t("Zadanie wykonane.");
  if (toNirvana) hint = t("Oświecenie już jest. Nirwana obudzi cały zespół i wzmocni każdą statystykę tego wynalazcy o {power}.", { power: NIRVANA_POWER });
  let state = "";
  if (inventor.asleep) state = t("śpi");
  else if (inventor.drowsy) state = t("Ospałość: ulepszenia wrócą po drugiej pobudce");
  else if (inventor.tired > 0) state = t("Ospałość: stopień {level} z 2", { level: inventor.tired });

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
              {state && ` · ${state}`}
            </p>
            <h2 className="inventor-preview__title" id="inventor-preview-title">
              {inventorName(inventor.name)}
            </h2>
          </header>

          <ul className="quest-gauges" aria-label={toNirvana ? t("Zadanie do Nirwany") : t("Zadanie do Oświecenia")}>
            {STATS.map(({ name, icon }, i) => (
              <QuestGauge key={name} name={name} icon={icon} value={inventor.stats[i]} goal={quest[i]} />
            ))}
          </ul>

          <p
            className={`inventor-preview__quest ${
              enlightened ? "inventor-preview__quest--done" : ""
            }`}
          >
            <strong>{title}</strong>
            <span>
              {hint}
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
              {isDone && inventor.rewardedTo && questPoints(inventor) === 0
                ? t("Nagroda trafiła do: {name}", { name: inventor.rewardedTo })
                : isDone ? t("Zdobyta nagroda:") : t("Nagroda:")}
              <PointsToken points={reward} />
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
