import { useEffect, useRef } from "react";
import { ChainStatus } from "./ChainHint";
import ItemToken from "./ItemToken";
import { FLIPPED_UPGRADE, getItemAction, getItemLabel, getItemPoints, getUpgradeValue } from "./gameLogic";
import { t } from "../i18n";

// Podpowiedź, jak użyć żetonu (wszystkie działają przez przeciągnięcie)
const HINTS = {
  get coffee() { return t("W swojej turze przeciągnij kawę na swojego wynalazcę: obudzi wszystkich śpiących."); },
  get bonus() { return t("W swojej turze przeciągnij żeton na wynalazek i wybierz wolne pola."); },
};

// Opis działania żetonu
function itemHint(item, chainFill) {
  if (getItemPoints(item) > 0) {
    return t("Punkty liczą się same, dopóki masz ten żeton. Odwrócony na ulepszenie przestaje je dawać.");
  }
  if (item.type === "chain" && !item.flipped) {
    return (
      <>
        <ChainStatus fill={chainFill} />
        <span className="game-item-menu__note">
          {t("Działa sam. Odwrócony na ulepszenie wypada z sekwencji.")}
        </span>
      </>
    );
  }
  const value = getUpgradeValue(item);
  if (value !== null) {
    return t(
      "Przeciągnij żeton na statystykę {value} swojego wynalazcy, także poza swoją turą. Ulepszenia idą po kolei: 1, 2, 3, 4, 5.",
      { value: value - 1 }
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

  // Opisy obu stron leżą w tym samym miejscu, a widać tylko aktualny: okienko ma od razu
  // wysokość dłuższego, więc przycisk nie ucieka spod kursora po odwróceniu
  const sides = [false, true].map((flipped) => ({ ...item, flipped }));
  const sideProps = (side) => {
    const hidden = side.flipped !== Boolean(item.flipped);
    return { "aria-hidden": hidden, style: { visibility: hidden ? "hidden" : "visible" } };
  };

  return (
    <div
      className="game-item-menu"
      role="dialog"
      aria-label={t("Żeton: {name}", { name: label })}
      ref={menuRef}
      style={style}
    >
      <div className="game-item-menu__head">
        <ItemToken item={item} as="span" />
        <div className="game-item-menu__sides">
          {sides.map((side) => (
            <div key={side.flipped} {...sideProps(side)}>
              <p className="game-item-menu__name">{getItemLabel(side)}</p>
              <p className="game-item-menu__side">
                {side.flipped ? t("Rewers: {name}", { name: side.name }) : t("Rewers: ulepszenie {value}", { value: FLIPPED_UPGRADE })}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="game-item-menu__sides">
        {sides.map((side) => (
          <p className="game-item-menu__side" key={side.flipped} {...sideProps(side)}>
            {itemHint(side, chainFill)}
            {item.forged && (
              <span className="game-item-menu__note">
                {t("Wykuty w kuźni: nie można go już kuć dalej.")}
              </span>
            )}
          </p>
        ))}
      </div>

      <button type="button" className="game-item-menu__flip" onClick={onFlip}>
        {item.flipped ? t("Odwróć na przód") : t("Odwróć na ulepszenie {value}", { value: FLIPPED_UPGRADE })}
      </button>
    </div>
  );
}