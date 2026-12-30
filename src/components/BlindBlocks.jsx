import { STATS } from "../data/stats";
import { quality } from "../images";
import { t } from "../i18n";
import "./BlindBlocks.css";

/* Eureka: co wiadomo o ukrytym wynalazku i notatki gracza (reguły: secret w gameLogic) */

// Co z próby włożenia weszło, a co nie, np. +2 elektryczności, 0 matematyki.
// entries: patrz blindResult w gameLogic; chip: klasa płytki, names: także nazwy statystyk
export function BlindChips({ entries, chip = "invention-dialog__chip", names = false }) {
  return entries.map(({ stat, tried, count }) => {
    const { name, icon } = STATS[stat];
    return (
      <span
        className={`${chip} ${count < tried ? "blind__chip--lost" : ""}`}
        title={t("{stat}: weszło {count} z {total}", { stat: name, count, total: tried })}
        key={stat}
      >
        <img src={quality(icon)} alt={names ? "" : name} />
        {names && name} {count > 0 ? `+${count}` : 0}
        {count > 0 && count < tried && <small>/{tried}</small>}
      </span>
    );
  });
}

// To, co mówiły już komunikaty: kto ile tu włożył i które statystyki są pełne,
// bo coś się w nich nie zmieściło
function PlacedBlocks({ invention, players }) {
  const rows = players
    .map((player) => ({
      player,
      counts: invention.filled.map((category) => category.filter((id) => id === player.id).length),
    }))
    .filter(({ counts }) => counts.some((count) => count > 0));
  const isFull = invention.full.some(Boolean);
  if (rows.length === 0 && !isFull) {
    return <p className="invention-dialog__none">{t("Nikt jeszcze nic nie włożył")}</p>;
  }
  return (
    <ul className="blind__placed">
      {rows.map(({ player, counts }) => (
        <li key={player.id}>
          <span className="blind__mark" style={{ "--mark": player.color }} aria-hidden="true" />
          <span className="blind__name">{player.name}</span>
          {counts.map((count, i) =>
            count > 0 ? (
              <span className="invention-dialog__chip" title={STATS[i].name} key={STATS[i].name}>
                <img src={quality(STATS[i].icon)} alt={STATS[i].name} />
                {count}
              </span>
            ) : null
          )}
        </li>
      ))}
      {isFull && (
        <li>
          {t("Komplet:")}
          {invention.full.map((full, i) =>
            full ? (
              <span className="invention-dialog__chip blind__chip--full" title={STATS[i].name} key={STATS[i].name}>
                <img src={quality(STATS[i].icon)} alt={STATS[i].name} />
              </span>
            ) : null
          )}
        </li>
      )}
    </ul>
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

export default function BlindBlocks({ invention, players, brush, onBrush }) {
  return (
    <div className="invention-dialog__shares blind">
      <div className="blind__own">
        <h3 className="invention-dialog__label">{t("Włożone klocki")}</h3>
        <PlacedBlocks invention={invention} players={players} />
      </div>
      <h3 className="invention-dialog__label">{t("Notatki")}</h3>
      <p className="blind__hint">{t("Wybierz kolor i klikaj pola na karcie. Widzisz je tylko Ty.")}</p>
      <Palette players={players} value={brush} onChange={onBrush} />
    </div>
  );
}

// Po moim włożeniu w ciemno: co się zmieściło, a ile przepadło. O ruchach innych mówi pasek nad
// stołem (TurnNotice). result: { title, color, entries }
export function BlindResult({ result }) {
  const { title, color, entries } = result;
  const slipped = entries.reduce((sum, entry) => sum + entry.slipped, 0);
  const lost = entries.reduce((sum, { tried, count }) => sum + tried - count, 0) - slipped;
  return (
    <div className="blind-result" style={{ "--player": color }} role="status" data-overlay>
      <strong>{title}</strong>
      <span className="blind-result__row">
        <BlindChips entries={entries} names />
      </span>
      {slipped === 0 && entries.every(({ count }) => count === 0) && <span>{t("Nic się nie zmieściło")}</span>}
      {slipped > 0 && <span className="blind-result__lost">{t("Wypadły klocki: {count}", { count: slipped })}</span>}
      {lost > 0 && <span className="blind-result__lost">{t("Przepadło klocków: {count}", { count: lost })}</span>}
    </div>
  );
}
