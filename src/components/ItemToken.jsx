import upgradeIcon from "../assets/items/upgrade.svg";
import { FLIPPED_UPGRADE, getItemLabel } from "./gameLogic";

// Okrągły mosiężny żeton z dwiema stronami: przód to przedmiot, rewers to ulepszenie +1.
// Z `onClick` staje się przyciskiem. Style (.game-token) są w Game.css.
export default function ItemToken({ item, as: Tag = "li", onClick, isOpen = false }) {
  const label = getItemLabel(item);

  const faces = (
    <>
      <span className="game-token__face" aria-hidden="true">
        <img className="game-token__icon" src={item.icon} alt="" />
        {item.badge && <span className="game-token__badge">{item.badge}</span>}
      </span>
      <span className="game-token__face game-token__face--back" aria-hidden="true">
        <img className="game-token__icon" src={upgradeIcon} alt="" />
        <span className="game-token__badge">+{FLIPPED_UPGRADE}</span>
      </span>
    </>
  );

  const className = [
    "game-token",
    item.flipped && "game-token--flipped",
    isOpen && "game-token--open",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Tag className={className} title={label}>
      {onClick ? (
        <button
          type="button"
          className="game-token__inner"
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={(event) => onClick(event.currentTarget)}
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