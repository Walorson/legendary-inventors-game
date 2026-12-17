import Stat from "./Stat";
import "./InventorCard.css";

import electricity from "../assets/icons/electricity.png";
import mechanics from "../assets/icons/mechanics.png";
import chemistry from "../assets/icons/chemistry.png";
import math from "../assets/icons/math.png";

function InventorCard({
  inventorName = "Nikola Tesla",
  inventorImage = "https://upload.wikimedia.org/wikipedia/commons/d/d4/N.Tesla.JPG",
  team = "red-team",
}) {
  return (
    <div className={`inventor-card ${team}`} >
      <div className="inventor-card__points">
        <Stat icon={electricity} value={1} />
        <Stat icon={mechanics} value={3} />
        <Stat icon={chemistry} value={1} />
        <Stat icon={math} value={3} />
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