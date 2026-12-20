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

// stats: [elektryczność, mechanika, chemia, matematyka], tak samo jak requirements wynalazku
function InventorCard({inventor = new Inventor(), team}) {

  const path = Object.keys(images).find(path =>
    path.endsWith(`/${inventor.name.toLowerCase()}.jpg`)
  );

  const image = images[path];

  return (
    <div className={`inventor-card ${team}`} >
      <div className="inventor-card__points">
        <Stat icon={electricity} value={inventor.stats.electricity} alt="Electricity" />
        <Stat icon={chemistry} value={inventor.stats.chemistry} alt="Chemistry" />
        <Stat icon={mechanics} value={inventor.stats.mechanics} alt="Mechanics" />
        <Stat icon={math} value={inventor.stats.math} alt="Mathematics" />
      </div>

      <div className="inventor-card__content">
        <div className="inventor-card__image-wrapper">
          <img
            src={image}
            alt={inventor.name}
            className="inventor-card__image"
          />
        </div>
      </div>
    </div>
  );
}

export default InventorCard;