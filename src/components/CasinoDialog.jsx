import { useEffect, useEffectEvent, useRef, useState } from "react";
import CasinoMarket from "./CasinoMarket";
import CasinoWheel from "./CasinoWheel";
import ItemToken from "./ItemToken";
import PatentCard from "./PatentCard";
import { inventionPoints, inventionTitle } from "./gameLogic";
import { fitWindow } from "./fitWindow";
import { isCasinoKey } from "./casino";
import { portraitOf, quality } from "../images";
import upgradeIcon from "../assets/items/upgrade.svg";
import { inventorName, t } from "../i18n";
import "./CasinoWheel.css";
import "./CasinoDialog.css";

/* Kasyno (funkcja eksperymentalna Hazard): przycisk na dole panelu gracza i okno z ruletką.
   Po lewej patent do postawienia i szanse albo rynek przegranych patentów, po prawej koło
   w stylu bieżącej ery. */

// Mała ruletka. centered: obok jest też kuźnia, więc kasyno stoi na środku
// lots: ile patentów czeka na rynku
export function CasinoButton({ disabled, centered, lots, onOpen }) {
  return (
    <button
      type="button"
      className={`casino-button ${centered ? "casino-button--centered" : ""}`}
      aria-label={t("Kasyno (klawisz H)")}
      title={t("Kasyno (H)")}
      aria-haspopup="dialog"
      disabled={disabled}
      onClick={onOpen}
    >
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        <circle r="45" fill="#7a4818" />
        <circle r="45" fill="none" stroke="#ffe3a0" strokeWidth="3" />
        <g className="casino-button__rotor">
          {Array.from({ length: 10 }, (_, i) => (
            <path
              d="M0 0L-11.4 -35A36.8 36.8 0 0 1 11.4 -35z"
              fill={i % 5 === 0 ? "#e0a84e" : i % 2 ? "#1b1210" : "#a8261f"}
              stroke="#ffe3a0"
              strokeWidth="1.6"
              transform={`rotate(${i * 36})`}
              key={i}
            />
          ))}
          <circle r="13" fill="#d99a3c" stroke="#5a3614" strokeWidth="2" />
          <path d="M0 -20V20M-20 0H20" stroke="#ffe3a0" strokeWidth="4" strokeLinecap="round" />
        </g>
        <circle cx="26" cy="-27" r="6" fill="#fff6e2" stroke="#1b1210" strokeWidth="1.5" />
      </svg>
      {lots > 0 && (
        <span className="casino-button__lots" title={t("Patenty na rynku: {count}", { count: lots })}>
          {lots}
        </span>
      )}
    </button>
  );
}

// Szanse: ile przegródek na pięć i co jest w nich do wygrania albo stracenia
const Odds = () => (
  <ul className="casino__odds" aria-label={t("Szanse")}>
    <li data-kind="double">
      <b>1/5</b>
      <span className="casino__sign">×2</span>
      {t("patent wart dwa razy więcej")}
    </li>
    <li data-kind="token">
      <b>1/5</b>
      <img className="casino__sign" src={upgradeIcon} alt="" />
      {t("losowe ulepszenie od 2 do 4")}
    </li>
    <li data-kind="lose">
      <b>3/5</b>
      <span className="casino__sign casino__sign--face">
        <img src={quality(portraitOf("Galileo Galilei"))} alt="" />
      </span>
      {t("Galileusz Cię wyśmieje, a patent trafi na rynek")}
    </li>
  </ul>
);

// player: gracz sprzed wyniku, dopóki piłka się kręci; era: od niej zależy wygląd koła
// spin: ostatnie zakręcenie { id, pocket, outcome, patent, token, settled } albo null
// lots: patenty na rynku; closing: czas minął, okno czeka już tylko na wynik
// onSpin(id patentu), onBuy (patrz CasinoMarket): ruch; onClose: także w trakcie kręcenia (wynik i tak się liczy)
export default function CasinoDialog({ player, era, spin, lots, closing, still, onSpin, onBuy, onClose }) {
  const windowRef = useRef(null);
  // kto nie ma czego postawić, od razu widzi rynek
  const [inMarket, setInMarket] = useState(player.inventions.length === 0 && lots.length > 0);
  const [chosenId, setChosenId] = useState(null);
  // w sieci zakręcenie wraca z serwera po chwili: numer tego, które było przed kliknięciem
  const [sentAfter, setSentAfter] = useState(undefined);
  const waiting = sentAfter !== undefined && sentAfter === (spin?.id ?? null);
  const spinning = waiting || (spin !== null && !spin.settled);
  const chosen = player.inventions.find(({ id }) => id === chosenId);
  const result = spin?.settled && !waiting ? spin : null;

  const close = useEffectEvent(onClose);
  useEffect(() => {
    windowRef.current?.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === "Escape" || isCasinoKey(event)) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // ruch, który przepadł (na przykład bez połączenia), nie blokuje przycisku na zawsze
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(() => setSentAfter(undefined), 4000);
    return () => clearTimeout(timer);
  }, [waiting]);

  let status = chosen ? t("Zakręć i licz na szczęście") : t("Wybierz patent, który stawiasz");
  if (player.inventions.length === 0 && !result) status = t("Nie masz patentu, który można postawić");
  if (spinning) status = t("Piłka się kręci…");
  else if (result?.outcome === "double") {
    status = t("Wygrana! {title} daje teraz {points} pkt", {
      title: inventionTitle(result.patent),
      points: inventionPoints(result.patent) * 2,
    });
  } else if (result?.outcome === "token") status = t("Wygrana! {name}", { name: result.token.name });
  else if (result) status = t("Przegrana. Patent trafia na rynek: {title}", { title: inventionTitle(result.patent) });

  return (
    <div
      className="casino"
      data-overlay
      ref={fitWindow}
      style={{ "--player": player.color }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="casino__window"
        data-era={era}
        role="dialog"
        aria-modal="true"
        aria-labelledby="casino-title"
        tabIndex={-1}
        ref={windowRef}
      >
        <section className={`casino__side ${inMarket ? "casino__side--market" : ""}`}>
          <h2 className="casino__title" id="casino-title">
            {t("Kasyno")}
          </h2>
          <div className="casino__tabs" role="group" aria-label={t("Kasyno")}>
            <button type="button" className="casino__tab" aria-pressed={!inMarket} onClick={() => setInMarket(false)}>
              {t("Postaw patent")}
            </button>
            <button
              type="button"
              className="casino__tab casino__tab--market"
              aria-pressed={inMarket}
              onClick={() => setInMarket(true)}
            >
              {t("Rynek patentów")}
              <span className="casino__count">{lots.length}</span>
            </button>
          </div>
          {inMarket ? (
            <CasinoMarket player={player} lots={lots} closed={closing} onBuy={onBuy} />
          ) : (
            <>
              <div className="casino__patents" role="group" aria-label={t("Patenty")} inert={spinning}>
                {player.inventions.map((invention) => (
                  <button
                    type="button"
                    className="casino__patent"
                    aria-pressed={invention.id === chosenId}
                    aria-label={inventionTitle(invention)}
                    onClick={() => setChosenId(invention.id)}
                    key={invention.id}
                  >
                    <PatentCard invention={invention} />
                  </button>
                ))}
                {player.inventions.length === 0 && <p className="casino__empty">{t("Brak patentów")}</p>}
              </div>
              <Odds />
            </>
          )}
        </section>

        <section className="casino__table">
          <button type="button" className="casino__close" aria-label={t("Zamknij")} title={t("Zamknij")} onClick={onClose}>
            ✕
          </button>
          <div className="casino__wheel">
            <CasinoWheel era={era} spin={spin} still={still} />
            {result?.outcome === "token" && (
              <span className="casino__won" key={result.id}>
                <ItemToken item={result.token} as="span" />
              </span>
            )}
            {result?.outcome === "double" && (
              <span className="casino__won casino__won--double" key={result.id} aria-hidden="true">
                ×2
              </span>
            )}
            {result?.outcome === "lose" && (
              <span className="casino__galileo" key={result.id}>
                <img src={quality(portraitOf("Galileo Galilei"))} alt={inventorName("Galileo Galilei")} />
                <q>{t("Ha, ha, ha! A jednak się kręci!")}</q>
              </span>
            )}
          </div>
          <p className="casino__status" role="status" data-outcome={result?.outcome}>
            {status}
          </p>
          <button
            type="button"
            className="casino__spin"
            disabled={!chosen || spinning || closing}
            data-own-sound
            onClick={() => {
              setSentAfter(spin?.id ?? null);
              onSpin(chosen.id);
            }}
          >
            {t("Zakręć")}
          </button>
        </section>
      </div>
    </div>
  );
}
