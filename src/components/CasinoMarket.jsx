import { useState } from "react";
import ItemToken from "./ItemToken";
import PatentCard from "./PatentCard";
import { getItemLabel, inventionTitle, patentPrice } from "./gameLogic";
import { t } from "../i18n";

/* Rynek w oknie kasyna: patenty przegrane przez wszystkich graczy, do wykupienia za dowolne żetony. */

// Cena: tyle krążków, ile trzeba żetonów
const Price = ({ count }) => (
  <span className="casino__price" role="img" aria-label={t("Cena w żetonach: {count}", { count })}>
    {Array.from({ length: count }, (_, i) => (
      <span key={i} />
    ))}
  </span>
);

// lots: patenty na rynku; closed: czas minął, nic już nie można kupić
// onBuy(id patentu, [id żetonów]): ruch
export default function CasinoMarket({ player, lots, closed, onBuy }) {
  const [chosenId, setChosenId] = useState(null);
  const [picks, setPicks] = useState([]); // id żetonów, w kolejności klikania
  const [sentId, setSentId] = useState(null); // patent, który właśnie kupuję (w sieci to chwilę trwa)
  const tokens = player.equipment;
  const lot = lots.find(({ id }) => id === chosenId);
  const price = lot ? patentPrice(lot) : 0;
  const waiting = lot !== undefined && sentId === lot.id;
  const canAfford = lot !== undefined && !waiting && tokens.length >= price;
  // po zmianie patentu na tańszy zostają ostatnio kliknięte
  const paid = canAfford ? picks.filter((id) => tokens.some((item) => item.id === id)).slice(-price) : [];

  const choose = (id) => {
    setChosenId(id);
    setSentId(null);
  };
  const toggle = (id) => setPicks(paid.includes(id) ? paid.filter((entry) => entry !== id) : [...paid, id]);

  let status = t("Wybierz patent, który wykupujesz");
  if (waiting) status = "";
  else if (lot && !canAfford) status = t("Masz za mało żetonów. Potrzeba: {count}", { count: price });
  else if (lot) status = t("Zapłać żetonami: {count} z {price}", { count: paid.length, price });
  else if (chosenId && !player.inventions.some(({ id }) => id === chosenId)) status = t("Ktoś Cię uprzedził");
  else if (lots.length === 0) status = t("Twoje żetony");

  return (
    <>
      <div className="casino__patents" role="group" aria-label={t("Rynek patentów")}>
        {lots.map((patent) => (
          <button
            type="button"
            className="casino__patent"
            aria-pressed={patent.id === chosenId}
            aria-label={`${inventionTitle(patent)}. ${t("Cena w żetonach: {count}", { count: patentPrice(patent) })}`}
            onClick={() => choose(patent.id)}
            key={patent.id}
          >
            <PatentCard invention={patent} />
            <Price count={patentPrice(patent)} />
          </button>
        ))}
        {lots.length === 0 && (
          <p className="casino__empty">
            {t("Rynek jest pusty. Trafiają tu patenty, które ktokolwiek przegra na ruletce.")}
          </p>
        )}
      </div>
      <h3 className="casino__bill" role="status">
        {status}
      </h3>
      <div className="casino__tokens" role="group" aria-label={t("Twoje żetony")}>
        {tokens.map((item) => (
          <button
            type="button"
            className="casino__token"
            aria-pressed={paid.includes(item.id)}
            aria-label={getItemLabel(item)}
            disabled={!canAfford}
            onClick={() => toggle(item.id)}
            key={item.id}
          >
            <ItemToken item={item} as="span" />
          </button>
        ))}
        {tokens.length === 0 && <p className="casino__empty">{t("Brak przedmiotów")}</p>}
      </div>
      <button
        type="button"
        className="casino__buy"
        disabled={!lot || paid.length !== price || closed}
        data-own-sound
        onClick={() => {
          setSentId(lot.id);
          setPicks([]);
          onBuy(lot.id, paid);
        }}
      >
        {t("Wykup patent")}
      </button>
    </>
  );
}
