import { useEffect, useRef, useState } from "react";
import FitBox from "./FitBox";
import InventionCard from "./InventionCard";
import ItemToken from "./ItemToken";
import { bonusBlocks, emptySlots, hideNeeds, inventionTitle } from "./gameLogic";
import { itemFor } from "./items";
import { fitWindow } from "./fitWindow";
import "./BonusBlocksDialog.css";
import { SOUNDS, playEffect } from "../sounds";
import { t } from "../i18n";

// Żeton "Dwa dowolne punkty wynalazku" upuszczony na wynalazek:
// gracz klika do dwóch wolnych pól (Udziałowiec do czterech), w dowolnych statystykach. Tura się nie kończy.
// Klocki, których nie dołoży, przepadają; żeton i tak zostaje zużyty.
// Eureka: pola są wszędzie, bo nie wiadomo, gdzie coś się zmieści; odkryte są wyraźniejsze.
export default function BonusBlocksDialog({ invention: target, item, player, players, onConfirm, onCancel }) {
  const invention = target.secret ? hideNeeds(target) : target;
  const blocks = bonusBlocks(player);
  // ile klocków gracz dokłada do każdej statystyki
  const [selected, setSelected] = useState(() => invention.requirements.map(() => 0));
  const dialogRef = useRef(null);

  const chosen = selected.reduce((sum, count) => sum + count, 0);
  const free = emptySlots(invention);
  const canAddMore = chosen < blocks;
  const colorOf = (playerId) => players.find((p) => p.id === playerId)?.color;

  // pola: włożone klocki, wybrane przez gracza (podgląd) i wolne z podpowiedzią
  const slots = invention.filled.map((category, i) => [
    ...category.map((playerId) => ({ color: colorOf(playerId) })),
    ...Array(selected[i]).fill({ color: player.color, preview: true }),
    ...Array(canAddMore ? free[i] - selected[i] : 0).fill({ color: player.color, hint: true }),
  ].map((slot, index) => (index < (target.known?.[i] ?? 0) ? { ...slot, known: true, block: !slot.preview && !slot.hint } : slot)));

  const toggleSlot = (stat, index) => {
    const isPreview = index >= invention.filled[stat].length && index < invention.filled[stat].length + selected[stat];
    setSelected((current) =>
      current.map((count, i) => {
        if (i !== stat) return count;
        if (isPreview) return count - 1;
        return canAddMore && count < free[i] ? count + 1 : count;
      })
    );
  };

  useEffect(() => {
    dialogRef.current?.querySelector('[data-state="hint"]')?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      className="bonus-dialog"
      data-overlay
      ref={fitWindow}
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        className="bonus-dialog__window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bonus-dialog-title"
        ref={dialogRef}
        style={{ "--player": player.color }}
      >
        <header className="bonus-dialog__header">
          <span className="bonus-dialog__token">
            <ItemToken item={itemFor(player, item)} as="span" />
          </span>
          <div>
            <p className="bonus-dialog__kicker">{itemFor(player, item).name}</p>
            <h2 className="bonus-dialog__title" id="bonus-dialog-title">
              {inventionTitle(invention)}
            </h2>
          </div>
        </header>

        <p className="bonus-dialog__hint">
          {invention.secret && `${t("Wkładasz w ciemno: klocek, który się nie zmieści, przepadnie.")} `}
          {t(
            "Kliknij do {count} świecących pól, w dowolnych statystykach. Kliknięcie wybranego klocka cofa wybór. Tura się nie kończy.",
            { count: blocks }
          )}
        </p>

        <div className="bonus-dialog__card">
          <FitBox>
            <InventionCard invention={invention} slots={slots} onSlotClick={toggleSlot} />
          </FitBox>
        </div>

        <div className="bonus-dialog__blocks" aria-label={t("Wybrano {count} z {total}", { count: chosen, total: blocks })}>
          {Array.from({ length: blocks }, (_, i) => (
            <span
              key={i}
              className={`bonus-dialog__block ${i < chosen ? "bonus-dialog__block--used" : ""}`}
            />
          ))}
          <span className="bonus-dialog__count">
            {chosen}/{blocks}
          </span>
        </div>

        {/* zawsze zajmuje miejsce, żeby okno nie skakało pod kursorem */}
        <p
          className="bonus-dialog__warning"
          style={{ visibility: chosen > 0 && canAddMore ? "visible" : "hidden" }}
        >
          {t("Niedołożone klocki przepadną: {count}", { count: blocks - chosen })}
        </p>

        <footer className="bonus-dialog__footer">
          <button type="button" className="bonus-dialog__button" onClick={onCancel}>
            {t("Anuluj")}
          </button>
          <button
            type="button"
            className="bonus-dialog__button bonus-dialog__button--primary"
            disabled={chosen === 0}
            data-own-sound
            onClick={() => {
              playEffect(SOUNDS.puttingBlocks);
              onConfirm(selected);
            }}
          >
            {chosen === 0 ? t("Wybierz pola") : t("Dołóż klocki ({count})", { count: chosen })}
          </button>
        </footer>
      </div>
    </div>
  );
}
