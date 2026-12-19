import Stat from "./Stat";
import "./InventorCard.css";

import electricity from "../assets/icons/electricity.png";
import mechanics from "../assets/icons/mechanics.png";
import chemistry from "../assets/icons/chemistry.png";
import math from "../assets/icons/math.png";

// stats: [elektryczność, mechanika, chemia, matematyka], tak samo jak requirements wynalazku
function InventorCard({
  inventorName = "Nikola Tesla",
  inventorImage = "https://upload.wikimedia.org/wikipedia/commons/d/d4/N.Tesla.JPG",
  team = "red-team",
  stats = [1, 3, 1, 3],
}) {
  return (
    <div className={`inventor-card ${team}`} >
      <div className="inventor-card__points">
        <Stat icon={electricity} value={stats[0]} alt="Elektryczność" />
        <Stat icon={mechanics} value={stats[1]} alt="Mechanika" />
        <Stat icon={chemistry} value={stats[2]} alt="Chemia" />
        <Stat icon={math} value={stats[3]} alt="Matematyka" />
      </div>

      <div className="inventor-card__content">
        <div className="inventor-card__image-wrapper">
          <img
            src={inventorImage}
            alt={inventorName}
            className="inventor-card__image"
          />
        </div>
      </div>
    </div>
  );
}

export default InventorCard;