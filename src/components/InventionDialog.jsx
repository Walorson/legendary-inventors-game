import { useEffect, useRef, useState } from "react";
import FitBox from "./FitBox";
import InventionCard from "./InventionCard";
import InventorCard from "./InventorCard";
import {
  buildSlots,
  contributionSize,
  emptySlots,
  getContribution,
  getShares,
  inventionTitle,
} from "./gameLogic";
import "./InventionDialog.css";

import electricity from "../assets/icons/electricity.png";
import mechanics from "../assets/icons/mechanics.png";
import chemistry from "../assets/icons/chemistry.png";
import math from "../assets/icons/math.png";

const STATS = [
  { name: "Elektryczność", icon: electricity },
  { name: "Mechanika", icon: mechanics },
  { name: "Chemia", icon: chemistry },
  { name: "Matematyka", icon: math },
];

// Co dany wynalazca włoży: same niezerowe statystyki
function ContributionChips({ contribution }) {
  if (contributionSize(contribution) === 0) {
    return <span className="invention-dialog__none">Nic tu nie wniesie</span>;
  }
  return (
    <span className="invention-dialog__chips">
      {contribution.map((count, i) =>
        count > 0 ? (
          <span className="invention-dialog__chip" key={STATS[i].name} title={STATS[i].name}>
            <img src={STATS[i].icon} alt={STATS[i].name} />+{count}
          </span>
        ) : null
      )}
    </span>
  );
}

// Okno wynalazku: aktywny gracz wybiera wynalazcę i wkłada klocki w jego kolorze
export default function InventionDialog({ invention, player, players, onPlace, onClose }) {
  const [selectedId, setSelectedId] = useState(null);
  const dialogRef = useRef(null);

  const colorOf = (playerId) => players.find((p) => p.id === playerId)?.color;
  const nameOf = (playerId) => players.find((p) => p.id === playerId)?.name;

  const options = player.inventors.map((inventor) => {
    const contribution = getContribution(invention, inventor.stats);
    return { inventor, contribution, size: contributionSize(contribution) };
  });
  const selected = options.find((option) => option.inventor.id === selectedId);

  const slots = buildSlots(
    invention,
    colorOf,
    selected && { contribution: selected.contribution, color: player.color }
  );
  const empty = emptySlots(invention).reduce((sum, count) => sum + count, 0);
  const shares = getShares(invention);

  useEffect(() => {
    dialogRef.current?.querySelector(".invention-dialog__inventor:not(:disabled)")?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const title = inventionTitle(invention);

  return (
    <div
      className="invention-dialog"
      data-overlay
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="invention-dialog__window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invention-dialog-title"
        ref={dialogRef}
        style={{ "--player": player.color }}
      >
        <header className="invention-dialog__header">
          <p className="invention-dialog__turn">
            Tura: <strong>{player.name}</strong>
          </p>
          <h2 className="invention-dialog__title" id="invention-dialog-title">
            {title}
          </h2>
          <p className="invention-dialog__left">Wolnych pól: {empty}</p>
        </header>

        <div className="invention-dialog__body">
          <section className="invention-dialog__invention" aria-label="Wynalazek">
            <div className="invention-dialog__card">
              <FitBox>
                <InventionCard invention={invention} slots={slots} />
              </FitBox>
            </div>

            <div className="invention-dialog__shares">
              <h3 className="invention-dialog__label">Udziały</h3>
              {shares.length === 0 ? (
                <p className="invention-dialog__none">Nikt jeszcze nic nie włożył</p>
              ) : (
                <ul className="invention-dialog__share-list">
                  {shares.map(({ playerId, count, share }) => (
                    <li key={playerId} style={{ "--share-color": colorOf(playerId) }}>
                      <span className="invention-dialog__share-name">{nameOf(playerId)}</span>
                      <span className="invention-dialog__share-bar">
                        <span style={{ width: `${share * 100}%` }} />
                      </span>
                      <span className="invention-dialog__share-value">
                        {Math.round(share * 100)}% · {count}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="invention-dialog__inventors" aria-label="Twoi wynalazcy">
            <h3 className="invention-dialog__label">Wybierz wynalazcę</h3>
            <div className="invention-dialog__grid">
              {options.map(({ inventor, contribution, size }) => (
                <button
                  type="button"
                  key={inventor.id}
                  className="invention-dialog__inventor"
                  aria-pressed={inventor.id === selectedId}
                  disabled={size === 0}
                  onClick={() => setSelectedId(inventor.id)}
                >
                  <span className="invention-dialog__inventor-card">
                    <FitBox>
                      <InventorCard
                        inventorName={inventor.name}
                        inventorImage={inventor.image}
                        stats={inventor.stats}
                      />
                    </FitBox>
                  </span>
                  <ContributionChips contribution={contribution} />
                </button>
              ))}
            </div>
          </section>
        </div>

        <footer className="invention-dialog__footer">
          <button type="button" className="invention-dialog__button" onClick={onClose}>
            Anuluj
          </button>
          <button
            type="button"
            className="invention-dialog__button invention-dialog__button--primary"
            disabled={!selected}
            onClick={() => onPlace(selected.inventor)}
          >
            {selected ? `Włóż klocki (${selected.size}) i zakończ turę` : "Wybierz wynalazcę"}
          </button>
        </footer>
      </div>
    </div>
  );
}