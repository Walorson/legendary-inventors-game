import upgradeIcon from "../assets/items/upgrade.svg";
import { FLIPPED_UPGRADE, getItemLabel, isItemInactive } from "./gameLogic";

// Okrągły mosiężny żeton z dwiema stronami: przód to przedmiot, rewers to ulepszenie +1.
// Z `onClick` staje się przyciskiem. Style (.game-token) są w Game.css.
// onDragStart (opcjonalnie): żeton da się przeciągnąć (np. na statystykę wynalazcy)
// isDragging: żeton jest właśnie przeciągany; na swoim miejscu zostaje jego cień
// isFresh: dopiero co zdobyty, podświetlony aż do najechania (onSeen)
// isArriving: jeszcze leci do ekwipunku (miejsce czeka puste)
export default function ItemToken({
  item,
  as: Tag = "li",
  onClick,
  isOpen = false,
  onDragStart,
  isDragging = false,
  isFresh = false,
  isArriving = false,
  onSeen,
}) {
  const label = getItemLabel(item);

  // draggable={false}: obrazek nie może łapać przeciągania przeglądarki,
  // bo przerywa ono nasze przeciąganie żetonu
  const faces = (
    <>
      <span className="game-token__face" aria-hidden="true">
        <img className="game-token__icon" src={item.icon} alt="" draggable={false} />
        {/* żeton punktów: liczba wewnątrz wieńca */}
        {item.points && <span className="game-token__points">{item.points}</span>}
        {item.badge && <span className="game-token__badge">{item.badge}</span>}
      </span>
      <span className="game-token__face game-token__face--back" aria-hidden="true">
        <img className="game-token__icon" src={upgradeIcon} alt="" draggable={false} />
        <span className="game-token__badge">+{FLIPPED_UPGRADE}</span>
      </span>
    </>
  );

  const className = [
    "game-token",
    item.flipped && "game-token--flipped",
    item.points && "game-token--points",
    // przód bez działania (np. łańcuch): wyszarzony
    isItemInactive(item) && "game-token--inactive",
    isOpen && "game-token--open",
    onDragStart && "game-token--draggable",
    isDragging && "game-token--dragging",
    isFresh && "game-token--fresh",
    isArriving && "game-token--arriving",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Tag
      className={className}
      title={label}
      onPointerEnter={isFresh ? onSeen : undefined}
      onFocus={isFresh ? onSeen : undefined}
    >
      {onClick ? (
        <button
          type="button"
          className="game-token__inner"
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={(event) => onClick(event.currentTarget)}
          onPointerDown={onDragStart}
          onDragStart={(event) => event.preventDefault()}
        >
          {faces}
        </button>
      ) : (
        <span className="game-token__inner" role="img" aria-label={label}>
          {faces}
        </span>
      )}
    </Tag>
  );
}
