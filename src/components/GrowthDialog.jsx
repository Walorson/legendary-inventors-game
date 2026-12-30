import { useEffect, useRef } from "react";
import { canGrow, eraLabel, growthLimit, nextQuest } from "./gameLogic";
import { StatGauge } from "./QuestGauge";
import { fitWindow } from "./fitWindow";
import { STATS } from "../data/stats";
import { portraitOf, quality } from "../images";
import { inventorName, t } from "../i18n";
import "./GrowthDialog.css";

// Szybka gra: po erze gracz podnosi o 1 dwie różne statystyki swoich wynalazców.
// picks: wybrane [[numer wynalazcy, numer statystyki]], onToggle(numer wynalazcy, numer statystyki)
// waitingFor: null albo nazwy graczy, na których czeka ten, kto już zatwierdził
export default function GrowthDialog({ player, era, picks, waitingFor, onToggle, onConfirm }) {
  const windowRef = useRef(null);
  const limit = growthLimit(player);
  const isDone = waitingFor !== null;
  const isPicked = (index, statIndex) => picks.some(([i, s]) => i === index && s === statIndex);

  useEffect(() => windowRef.current?.focus(), [player.id]);

  return (
    <div className="growth-dialog" data-overlay ref={fitWindow}>
      <div
        className="growth-dialog__window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="growth-dialog-title"
        tabIndex={-1}
        ref={windowRef}
        style={{ "--player": player.color }}
      >
        <header className="growth-dialog__header">
          <p className="growth-dialog__kicker">
            <strong>{player.name}</strong> · {t("Koniec ery: {era}", { era: eraLabel(era) })}
          </p>
          <h2 className="growth-dialog__title" id="growth-dialog-title">
            {t("Ulepsz dwie statystyki")}
          </h2>
          <p className="growth-dialog__hint">
            {t("Wybierz dowolne dwie, u jednego albo u dwóch wynalazców. Każda rośnie o 1. Czerwone pole na zegarze to cel zadania do Oświecenia.")}
          </p>
        </header>

        <div className="growth-dialog__inventors" inert={isDone}>
          {player.inventors.map((inventor, index) => {
            const { quest } = nextQuest(inventor);
            const name = inventorName(inventor.name);
            return (
              <section className={`growth-dialog__inventor ${inventor.team}`} key={inventor.id} aria-label={name}>
                <img
                  className="growth-dialog__portrait"
                  src={quality(portraitOf(inventor.name))}
                  alt=""
                  draggable={false}
                />
                <h3>{name}</h3>
                <div className="growth-dialog__stats">
                  {STATS.map(({ name: stat, icon }, statIndex) => {
                    const value = inventor.stats[statIndex];
                    const picked = isPicked(index, statIndex);
                    const goal = quest[statIndex];
                    return (
                      <button
                        type="button"
                        className="growth-dialog__stat"
                        aria-pressed={picked}
                        aria-label={`${name}, ${stat}: ${value} → ${value + 1}${goal > 0 ? ` / ${goal}` : ""}`}
                        title={stat}
                        disabled={!picked && (!canGrow(inventor, statIndex) || picks.length >= limit)}
                        onClick={() => onToggle(index, statIndex)}
                        key={stat}
                      >
                        <StatGauge icon={icon} value={picked ? value + 1 : value} goal={goal} />
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <footer className="growth-dialog__footer">
          <p role="status">{waitingFor?.length > 0 && t("Czekamy na: {names}", { names: waitingFor.join(", ") })}</p>
          <button
            type="button"
            className="growth-dialog__confirm"
            disabled={isDone || picks.length < limit}
            onClick={onConfirm}
          >
            {isDone
              ? t("Zatwierdzone")
              : t("Zatwierdź ulepszenia ({count}/{total})", { count: picks.length, total: limit })}
          </button>
        </footer>
      </div>
    </div>
  );
}
