import Stat from "./Stat";
import "./InventorCard.css";
import "./team-themes.css";
import { Inventor } from "../model/Inventor";

import electricity from "../assets/icons/electricity.png";
import mechanics from "../assets/icons/mechanics.png";
import chemistry from "../assets/icons/chemistry.png";
import math from "../assets/icons/math.png";

const images = import.meta.glob(
  "../assets/inventors/**/*.jpg",
  { eager: true, import: "default" }
);

function InventorCard({ inventor = new Inventor(), team = "team-bronze" }) {
  const path = Object.keys(images).find((path) =>
    path.endsWith(`/${inventor.name.toLowerCase()}.jpg`)
  );

  const image = images[path];

  return (
    <div className={`inventor-card inventor-card--steampunk ${team}-team`}>
      <div className="inventor-card__screw inventor-card__screw--top-left" />
      <div className="inventor-card__screw inventor-card__screw--top-right" />
      <div className="inventor-card__screw inventor-card__screw--bottom-left" />
      <div className="inventor-card__screw inventor-card__screw--bottom-right" />

      <div className="inventor-card__header">
        <h2 className="inventor-card__name">{inventor.name}</h2>
      </div>

      <div className="inventor-card__body">
        <div className="inventor-card__points">
          <Stat
            icon={electricity}
            value={inventor.stats.electricity}
            alt="Electricity"
          />
          <Stat
            icon={chemistry}
            value={inventor.stats.chemistry}
            alt="Chemistry"
          />
          <Stat
            icon={mechanics}
            value={inventor.stats.mechanics}
            alt="Mechanics"
          />
          <Stat
            icon={math}
            value={inventor.stats.math}
            alt="Mathematics"
          />
        </div>

        <div className="inventor-card__content">
          <div className="inventor-card__image-frame">
            <img
              src={image}
              alt={inventor.name}
              className="inventor-card__image"
            />
            <div className="inventor-card__image-overlay" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default InventorCard;