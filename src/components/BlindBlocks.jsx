import { STATS } from "../data/stats";
import { quality } from "../images";
import { t } from "../i18n";
import { knownBlocks } from "./gameLogic";
import "./BlindBlocks.css";

/* Eureka: co gracz sam wie o ukrytym wynalazku i jego notatki (reguły: secret w gameLogic) */

// Moje klocki w tym wynalazku; znaczek ✓: coś się tu już nie zmieściło, więc statystyka jest pełna
function OwnBlocks({ invention, playerId }) {
  const known = knownBlocks(invention, playerId);
  if (known.every(({ own, full }) => own === 0 && !full)) {
    return <p className="invention-dialog__none">{t("Nie ma tu jeszcze Twoich klocków")}</p>;
  }
  return (
    <span className="invention-dialog__chips">
      {known.map(({ own, full }, i) =>
        own > 0 || full ? (
          <span
            className={`invention-dialog__chip ${full ? "blind__chip--full" : ""}`}
            title={full ? `${STATS[i].name}: ${t("komplet")}` : STATS[i].name}
            key={STATS[i].name}
          >
            <img src={quality(STATS[i].icon)} alt={STATS[i].name} />
            {own}
            {full && <small>{t("komplet")}</small>}
          </span>
        ) : null
      )}
    </span>
  );
}

// Kolor, którym gracz stawia znaczniki: jeden z graczy
function Palette({ players, value, onChange }) {
  return (
    <div className="blind__palette" role="group" aria-label={t("Kolor znacznika")}>
      {players.map(({ id, name, color }) => (
        <button
          type="button"
          className="blind__color"
          style={{ "--mark": color }}
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          key={id}
        >
          <span className="blind__mark" aria-hidden="true" />
          <span className="blind__name">{name}</span>
        </button>
      ))}
    </div>
  );
}

export default function BlindBlocks({ invention, playerId, players, brush, onBrush }) {
  return (
    <div className="invention-dialog__shares blind">
      <div className="blind__own">
        <h3 className="invention-dialog__label">{t("Twoje klocki")}</h3>
        <OwnBlocks invention={invention} playerId={playerId} />
      </div>
      <h3 className="invention-dialog__label">{t("Notatki")}</h3>
      <p className="blind__hint">{t("Wybierz kolor i klikaj pola na karcie. Widzisz je tylko Ty.")}</p>
      <Palette players={players} value={brush} onChange={onBrush} />
    </div>
  );
}

// Po włożeniu w ciemno: co się zmieściło, a ile przepadło. result: { title, contribution, lost }
export function BlindResult({ result, color }) {
  const { title, contribution, lost } = result;
  return (
    <div className="blind-result" style={{ "--player": color }} role="status" data-overlay>
      <strong>{title}</strong>
      {contribution.some((count) => count > 0) ? (
        <span className="blind-result__row">
          {t("Weszło:")}
          {contribution.map((count, i) =>
            count > 0 ? (
              <span className="invention-dialog__chip" key={STATS[i].name}>
                <img src={quality(STATS[i].icon)} alt={STATS[i].name} />+{count}
              </span>
            ) : null
          )}
        </span>
      ) : (
        <span className="blind-result__row">{t("Nic się nie zmieściło")}</span>
      )}
      {lost > 0 && <span className="blind-result__lost">{t("Przepadło klocków: {count}", { count: lost })}</span>}
    </div>
  );
}
