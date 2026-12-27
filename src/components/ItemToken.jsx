import upgradeIcon from "../assets/items/upgrade.svg";
import hammerIcon from "../assets/items/hammer.svg";
import { FLIPPED_UPGRADE, getItemLabel } from "./gameLogic";
import { t } from "../i18n";

// Okrągły mosiężny żeton z dwiema stronami: przód to przedmiot, rewers to ulepszenie 1.
// Ulepszenie ma na sobie numer: do ilu podnosi statystykę.
// Wykuty w kuźni (item.forged) ma inną obręcz i młotek w prawym górnym rogu, po obu stronach.
// Z `onClick` staje się przyciskiem. Style (.game-token) są w Game.css.
// onDragStart (opcjonalnie): żeton da się przeciągnąć (np. na statystykę wynalazcy)
// isDragging: żeton jest właśnie przeciągany; na swoim miejscu zostaje jego cień
// isFresh: dopiero co zdobyty, podświetlony aż do najechania (onSeen)
// onHover (opcjonalnie): dostaje element po najechaniu albo fokusie i null po zjechaniu;
// żeton ma wtedy własny dymek zamiast podpowiedzi przeglądarki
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
  onHover,
}) {
  const label = item.forged ? t("{name}, wykute w kuźni", { name: getItemLabel(item) }) : getItemLabel(item);
  const enter = (event) => {
    if (isFresh) onSeen?.();
    onHover?.(event.currentTarget);
  };
  const leave = onHover && (() => onHover(null));

  const hammer = item.forged && (
    <img className="game-token__hammer" src={hammerIcon} alt="" draggable={false} />
  );

  // draggable={false}: obrazek nie może łapać przeciągania przeglądarki,
  // bo przerywa ono nasze przeciąganie żetonu
  const faces = (
    <>
      <span className="game-token__face" aria-hidden="true">
        <img className="game-token__icon" src={item.icon} alt="" draggable={false} />
        {/* żeton punktów: liczba wewnątrz wieńca */}
        {item.points && <span className="game-token__points">{item.points}</span>}
        {item.value && (
          <span className="game-token__badge game-token__badge--upgrade">{item.value}</span>
        )}
        {item.badge && <span className="game-token__badge">{item.badge}</span>}
        {hammer}
      </span>
      <span className="game-token__face game-token__face--back" aria-hidden="true">
        <img className="game-token__icon" src={upgradeIcon} alt="" draggable={false} />
        <span className="game-token__badge game-token__badge--upgrade">{FLIPPED_UPGRADE}</span>
        {hammer}
      </span>
    </>
  );

  const className = [
    "game-token",
    item.flipped && "game-token--flipped",
    item.points && "game-token--points",
    item.forged && "game-token--forged",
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
      data-item={item.type}
      title={onHover ? undefined : label}
      onPointerEnter={enter}
      onFocus={enter}
      onPointerLeave={leave}
      onBlur={leave}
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
