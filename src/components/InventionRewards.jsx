import { useEffect, useRef } from "react";
import FitBox from "./FitBox";
import ItemToken from "./ItemToken";
import InventionCard from "./InventionCard";
import "./InventionRewards.css";

function RewardContent({ reward }) {
  if (reward.type === "invention") {
    return (
      <>
        <span className="rewards__card">
          <FitBox>
            <InventionCard invention={reward.invention} />
          </FitBox>
        </span>
        <span className="rewards__caption">Karta wynalazku</span>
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
  isSolo,
  onPick,
  onTakeAll,
}) {
  const dialogRef = useRef(null);
  const nameOf = (id) => players.find((player) => player.id === id)?.name;
  const picker = nameOf(currentPickerId);

  // Fokus do okna, żeby klawiatura nie została na zablokowanej planszy
  useEffect(() => {
    dialogRef.current?.querySelector("button:not(:disabled)")?.focus();
  }, [currentPickerId]);

  return (
    <div className="rewards" data-overlay>
      <div
        className="rewards__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rewards-title"
        ref={dialogRef}
      >
        <header className="rewards__header">
          <p className="rewards__eyebrow">Wynalazek ukończony</p>
          <h2 className="rewards__title" id="rewards-title">
            {invention.name}
          </h2>
          <p className="rewards__picker" aria-live="polite">
            {isSolo ? (
              <>
                <strong>{picker}</strong> zabiera wszystkie nagrody
              </>
            ) : (
              <>
                Wybiera: <strong>{picker}</strong>
              </>
            )}
          </p>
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
                    className="rewards__reward"
                    disabled={Boolean(takenBy)}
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

        {isSolo && (
          <button type="button" className="rewards__take-all" onClick={onTakeAll}>
            Zabierz wszystko
          </button>
        )}
      </div>
    </div>
  );
}