import Stat from "./Stat";
import "./InventorCard.css";
import "./team-themes.css";
import { Inventor } from "../model/Inventor";

import electricity from "../assets/icons/electricity.png";
import mechanics from "../assets/icons/mechanics.png";
import chemistry from "../assets/icons/chemistry.png";
import math from "../assets/icons/math.png";
import { portraitOf, quality } from "../images";
import { useSettings } from "../settings";
import { inventorName, t } from "../i18n";

// inventor: model Inventor (statystyki jako obiekt); kolejność pól jak na karcie wynalazku
// team: klasa motywu drużyny, np. "modern-team" (albo samo "modern")
// upgrades (opcjonalnie): ile razy ulepszono każdą statystykę, np. { chemistry: 2 }
// change (opcjonalnie): o ile każda statystyka różni się od ulepszonej (ospałość, Nirwana)
// children (opcjonalnie): znacznik na portrecie
// drop (opcjonalnie): stan pól przy przeciąganiu żetonu, np. { chemistry: "target", math: "eligible" }
function InventorCard({ inventor = new Inventor(), team = "anquity", upgrades = {}, change = {}, drop = {}, children }) {
  // po zmianie jakości grafiki obrazki przełączają się od razu
  useSettings();
  const teamClass = team.endsWith("-team") ? team : `${team}-team`;

  return (
    <div className={`inventor-card inventor-card--steampunk ${teamClass}`}>
      <div className="inventor-card__screw inventor-card__screw--top-left" />
      <div className="inventor-card__screw inventor-card__screw--top-right" />
      <div className="inventor-card__screw inventor-card__screw--bottom-left" />
      <div className="inventor-card__screw inventor-card__screw--bottom-right" />

      <div className="inventor-card__header">
        <h2 className="inventor-card__name">{inventorName(inventor.name)}</h2>
      </div>

      <div className="inventor-card__body">
        <div className="inventor-card__points">
          <Stat
            icon={electricity}
            value={inventor.stats.electricity}
            alt={t("Elektryczność")}
            type="electricity"
            upgrades={upgrades.electricity}
            change={change.electricity}
            drop={drop.electricity}
          />
          <Stat
            icon={chemistry}
            value={inventor.stats.chemistry}
            alt={t("Chemia")}
            type="chemistry"
            upgrades={upgrades.chemistry}
            change={change.chemistry}
            drop={drop.chemistry}
          />
          <Stat
            icon={mechanics}
            value={inventor.stats.mechanics}
            alt={t("Mechanika")}
            type="mechanics"
            upgrades={upgrades.mechanics}
            change={change.mechanics}
            drop={drop.mechanics}
          />
          <Stat
            icon={math}
            value={inventor.stats.math}
            alt={t("Matematyka")}
            type="math"
            upgrades={upgrades.math}
            change={change.math}
            drop={drop.math}
          />
        </div>

        <div className="inventor-card__content">
          <div className="inventor-card__image-frame">
            <img
              src={quality(portraitOf(inventor.name))}
              alt={inventorName(inventor.name)}
              className="inventor-card__image"
            />
            <div className="inventor-card__image-overlay" />
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export default InventorCard;