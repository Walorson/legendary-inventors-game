import "./InventionCard.css";

import electricity from "../assets/icons/electricity.png";
import mechanics from "../assets/icons/mechanics.png";
import chemistry from "../assets/icons/chemistry.png";
import math from "../assets/icons/math.png";

const images = import.meta.glob(
    "../assets/inventions/**/*.png",
    { eager: true, import: "default" }
);

const stats = [
    { type: "electricity", icon: electricity },
    { type: "mechanics", icon: mechanics },
    { type: "chemistry", icon: chemistry },
    { type: "math", icon: math }
];

// slots (opcjonalnie): dla każdej statystyki lista pól, np. [{ color: "#ef7a5f" }, { color, preview: true }]
// Wypełnione pola dostają kolor gracza (style w Game.css), puste zostają jak były.
function InventionCard({ invention, slots }) {

    const image = images[
        `../assets/inventions/${invention.era}/${invention.name}.png`
    ];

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
                                { length: invention.requirements[i] ?? 0 },
                                (_, index) => {
                                    const slot = slots?.[i]?.[index];
                                    return (
                                        <div
                                            className="invention-card__slot"
                                            key={index}
                                            data-state={slot ? (slot.preview ? "preview" : "filled") : undefined}
                                            style={slot ? { "--slot-color": slot.color } : undefined}
                                        />
                                    );
                                }
                            )}
                        </div>

                    </div>
                ))}

            </div>

            <div className="invention-card__preview">

                <h2 className="invention-card__name">{invention.displayName}</h2>

                <img className="invention-card__image" src={image} alt={invention.displayName} />

                <div className="invention-card__era">{invention.era}</div>

            </div>

        </div>
    );
}

export default InventionCard;