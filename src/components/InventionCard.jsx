import "./InventionCard.css";

import electricity from "../assets/icons/electricity.png";
import mechanics from "../assets/icons/mechanics.png";
import chemistry from "../assets/icons/chemistry.png";
import math from "../assets/icons/math.png";
import fire from "../assets/invetions/fire.png"

const stats = [
    { type: "electricity", icon: electricity },
    { type: "mechanics", icon: mechanics },
    { type: "chemistry", icon: chemistry },
    { type: "math", icon: math }
];

function InventionCard({
    name,
    image=fire,
    era="I",
    requirements
}) {
    return (
        <div className="invention-card">

            <div className="invention-card__requirements">

                {stats.map((stat, i) => (
                    <div className="invention-card__row" key={stat.type}>

                        <div className="invention-card__icon">
                            <img src={stat.icon} alt={stat.type} />
                        </div>

                        <div className="invention-card__slots">
                            {Array.from(
                                { length: requirements[i] ?? 0 },
                                (_, index) => (
                                    <div className="invention-card__slot" key={index} />
                                )
                            )}
                        </div>

                    </div>
                ))}

            </div>

            <div className="invention-card__preview">

                <h2 className="invention-card__name">{name}</h2>

                <img className="invention-card__image" src={image} alt={name} />

                <div className="invention-card__era">{era}</div>

            </div>

        </div>
    );
}

export default InventionCard;