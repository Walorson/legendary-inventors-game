import { useEffect, useRef } from "react";
import { ChainStatus } from "./ChainHint";
import ItemToken from "./ItemToken";
import { FLIPPED_UPGRADE, getItemAction, getItemLabel, getItemPoints } from "./gameLogic";

// Podpowiedź, jak użyć żetonu (wszystkie działają przez przeciągnięcie)
const HINTS = {
  upgrade: "Przeciągnij żeton na statystykę swojego wynalazcy (także poza swoją turą).",
  coffee: "W swojej turze przeciągnij kawę na swojego wynalazcę: obudzi wszystkich śpiących.",
  bonus: "W swojej turze przeciągnij żeton na wynalazek i wybierz dwa pola.",
};

const POINTS_HINT =
  "Punkty liczą się same, dopóki masz ten żeton. Odwrócony na ulepszenie przestaje je dawać.";

// Opis działania żetonu
function itemHint(item, chainFill) {
  if (getItemPoints(item) > 0) return POINTS_HINT;
  if (item.type === "chain" && !item.flipped) {
    return (
      <>
        <ChainStatus fill={chainFill} />
        <span className="game-item-menu__note">
          Działa sam. Odwrócony na ulepszenie wypada z sekwencji.
        </span>
      </>
    );
  }
  return HINTS[getItemAction(item)];
}

const WIDTH = 280;
const MARGIN = 12;

// Okienko przy klikniętym żetonie: opis działania i odwracanie.
// Żetonów używa się przeciągając je, więc nie ma tu przycisku "Użyj".
// Zamyka się kliknięciem obok, Escape albo zmianą rozmiaru okna.
// Widzi je tylko gracz, który kliknął; gra w tym czasie się nie zatrzymuje.
// chainFill: co uzupełnia łańcuch (getChainFill)
export default function ItemMenu({ item, chainFill, anchor, onFlip, onClose }) {
  const menuRef = useRef(null);

  // Fokus na przycisk odwracania po otwarciu
  useEffect(() => {
    menuRef.current?.querySelector("button")?.focus();
  }, []);

  // Zamknięcie: Escape, kliknięcie obok, zmiana rozmiaru okna
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") {
        onClose();
        anchor.element.focus();
      }
    };
    const onPointerDown = (event) => {
      if (!menuRef.current?.contains(event.target) && !anchor.element.contains(event.target)) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", onClose);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onClose);
    };
  }, [anchor, onClose]);

  // Nad żetonem, a gdy brakuje miejsca u góry, pod nim
  const { rect } = anchor;
  const below = rect.top < 260;
  const style = {
    width: WIDTH,
    left: Math.min(
      Math.max(rect.left + rect.width / 2 - WIDTH / 2, MARGIN),
      window.innerWidth - WIDTH - MARGIN
    ),
    top: below ? rect.bottom + MARGIN : rect.top - MARGIN,
    transform: below ? "none" : "translateY(-100%)",
  };

  const label = getItemLabel(item);

  return (
    <div
      className="game-item-menu"
      role="dialog"
      aria-label={`Żeton: ${label}`}
      ref={menuRef}
      style={style}
    >
      <div className="game-item-menu__head">
        <ItemToken item={item} as="span" />
        <div>
          <p className="game-item-menu__name">{label}</p>
          <p className="game-item-menu__side">
            {item.flipped ? `Rewers: ${item.name}` : `Rewers: ulepszenie +${FLIPPED_UPGRADE}`}
          </p>
        </div>
      </div>

      <p className="game-item-menu__side">{itemHint(item, chainFill)}</p>

      <button type="button" className="game-item-menu__flip" onClick={onFlip}>
        {item.flipped ? "Odwróć na przód" : `Odwróć na ulepszenie +${FLIPPED_UPGRADE}`}
      </button>
    </div>
  );
}