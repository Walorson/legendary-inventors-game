import { useEffect, useRef } from "react";
import ItemToken from "./ItemToken";
import { FLIPPED_UPGRADE, getItemLabel } from "./gameLogic";

const WIDTH = 280;
const MARGIN = 12;

// Okienko przy klikniętym żetonie: potwierdzenie użycia i odwracanie.
// Widzi je tylko gracz, który kliknął; gra w tym czasie się nie zatrzymuje.
export default function ItemMenu({ item, anchor, onUse, onFlip, onClose }) {
  const menuRef = useRef(null);

  // Fokus na "Użyj" po otwarciu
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

      <p className="game-item-menu__question">Czy na pewno chcesz użyć tego żetonu?</p>

      <div className="game-item-menu__actions">
        <button
          type="button"
          className="game-item-menu__button game-item-menu__button--primary"
          onClick={onUse}
        >
          Użyj
        </button>
        <button type="button" className="game-item-menu__button" onClick={onClose}>
          Anuluj
        </button>
      </div>

      <button type="button" className="game-item-menu__flip" onClick={onFlip}>
        {item.flipped ? "Odwróć na przód" : `Odwróć na ulepszenie +${FLIPPED_UPGRADE}`}
      </button>
    </div>
  );
}