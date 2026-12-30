import { useEffect, useRef } from "react";
import FitBox from "./FitBox";
import ItemToken from "./ItemToken";
import PointsToken from "./PointsToken";
import InventionCard from "./InventionCard";
import { inventionPoints, inventionTitle } from "./gameLogic";
import { fitWindow } from "./fitWindow";
import { t, tx } from "../i18n";
import "./InventionRewards.css";

function RewardContent({ reward }) {
  if (reward.type === "invention") {
    return (
      <>
        <span className="rewards__card">
          <FitBox>
            <InventionCard invention={reward.invention} />
          </FitBox>
          <span className="rewards__points">
            <PointsToken points={inventionPoints(reward.invention)} label={t("Punkty za kartę")} />
          </span>
        </span>
        <span className="rewards__caption">{t("Karta wynalazku")}</span>
      </>
    );
  }

  return (
    <>
      <span className="rewards__item">
        <ItemToken item={reward.item} as="span" />
      </span>
      <span className="rewards__caption">{reward.item.name}</span>
    </>
  );
}

// Okno nagród. Nic nie wie o zasadach: dostaje gotowe dane i zgłasza kliknięcia.
export default function InventionRewards({
  invention,
  rewards,
  picks, // rewardId -> playerId
  players,
  currentPickerId,
  canPick, // false, gdy wybiera bot: okno tylko pokazuje, co się dzieje
  isSolo,
  folded = false, // okno zwinięte do paska na dole
  onFold, // (czy zwinąć); bez tego okna nie da się zwinąć
  nobel, // co finalista dostaje jako Nobel: { playerId, points } za Leonarda
  queue = [], // kolejność wybierania: [{ id, name, color, share, bonus }]; bonus: dostanie też niewybraną nagrodę
  onPick,
  onTakeAll,
}) {
  const dialogRef = useRef(null);
  const nameOf = (id) => players.find((player) => player.id === id)?.name;
  const picker = nameOf(currentPickerId);
  const pickerColor = players.find((player) => player.id === currentPickerId)?.color;

  // Fokus do okna, żeby klawiatura nie została na zablokowanej planszy
  useEffect(() => {
    dialogRef.current?.querySelector("button:not(:disabled, .rewards__fold--hidden)")?.focus();
  }, [currentPickerId]);

  if (folded) {
    return (
      <div className="rewards-bar" style={{ "--picker": pickerColor }} data-overlay>
        <p role="status">{picker && tx("Wybiera: <strong>{name}</strong>", { name: picker })}</p>
        <button type="button" onClick={() => onFold(false)}>
          {t("Pokaż nagrody")}
        </button>
      </div>
    );
  }

  return (
    <div className="rewards" data-overlay ref={fitWindow}>
      <div
        className="rewards__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rewards-title"
        ref={dialogRef}
        style={{ "--picker": pickerColor }}
      >
        <header className="rewards__header">
          <p className="rewards__eyebrow">{t("Wynalazek ukończony")}</p>
          <h2 className="rewards__title" id="rewards-title">
            {inventionTitle(invention)}
          </h2>
          <p className="rewards__picker" aria-live="polite">
            {isSolo ? (
              tx("<strong>{name}</strong> zabiera wszystkie nagrody", { name: picker })
            ) : (
              tx("Wybiera: <strong>{name}</strong>", { name: picker })
            )}
          </p>

          {!isSolo && (
            <ol className="rewards__queue" aria-label={t("Kolejność wybierania")}>
              {queue.map((entry, index) => (
                <li
                  key={entry.id}
                  className={[
                    "rewards__queue-item",
                    entry.id === currentPickerId && "rewards__queue-item--current",
                    index >= rewards.length && "rewards__queue-item--none",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={{ "--player": entry.color }}
                >
                  {entry.name} · {Math.round(entry.share * 100)}%
                  {entry.bonus && ` · ${t("+ ostatnia nagroda")}`}
                  {index >= rewards.length && ` · ${t("bez nagrody")}`}
                </li>
              ))}
            </ol>
          )}
        </header>

        <ul className="rewards__list">
          {rewards.map((reward) => {
            const takenBy = nameOf(picks[reward.id]);
            return (
              <li
                key={reward.id}
                className={`rewards__slot rewards__slot--${reward.type}`}
              >
                {isSolo ? (
                  <div className="rewards__reward">
                    <RewardContent reward={reward} />
                  </div>
                ) : (
                  <button
                    type="button"
                    className={`rewards__reward ${takenBy ? "rewards__reward--taken" : ""}`}
                    disabled={!canPick || Boolean(takenBy)}
                    onClick={() => onPick(reward.id)}
                  >
                    <RewardContent reward={reward} />
                    {takenBy && <span className="rewards__taken">{takenBy}</span>}
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        {nobel && (
          <p className="rewards__nobel">
            <span>
              {tx("Nobel: <strong>{name}</strong> zdobywa Leonarda i dostaje", { name: nameOf(nobel.playerId) })}
            </span>
            <PointsToken points={nobel.points} />
          </p>
        )}

        {isSolo && canPick ? (
          <button type="button" className="rewards__take-all" onClick={onTakeAll}>
            {t("Zabierz wszystko")}
          </button>
        ) : (
          // gdy wybieram, przycisk znika, ale jego miejsce zostaje, żeby okno nie skakało
          onFold && (
            <button
              type="button"
              className={`rewards__fold ${canPick ? "rewards__fold--hidden" : ""}`}
              onClick={() => onFold(true)}
            >
              {t("Zminimalizuj")}
            </button>
          )
        )}
      </div>
    </div>
  );
}