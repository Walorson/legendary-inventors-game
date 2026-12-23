import "./InventionCard.css";

import electricity from "../assets/icons/electricity.png";
import mechanics from "../assets/icons/mechanics.png";
import chemistry from "../assets/icons/chemistry.png";
import math from "../assets/icons/math.png";
import { quality } from "../images";
import { useSettings } from "../settings";
import CategoryBadge from "./CategoryBadge";
import toRoman from "../utilities/toRoman";

const images = import.meta.glob(
    "../assets/inventions/**/*.png",
    { eager: true, import: "default" }
);

const stats = [
    { type: "electricity", icon: electricity },
    { type: "chemistry", icon: chemistry },
    { type: "mechanics", icon: mechanics },
    { type: "math", icon: math }
];

// slots (opcjonalnie): dla każdej statystyki lista pól, np. [{ color: "#ef7a5f" }, { color, preview: true }]
// Wypełnione pola dostają kolor gracza (style w Game.css), puste zostają jak były.
// Pole z { hint: true } to podpowiedź: puste, ale można je wybrać.
// onSlotClick (opcjonalnie): (statystyka, pole) => ..., pola z podpowiedzią i podglądem są wtedy klikalne
function InventionCard({ invention, slots, onSlotClick }) {
    // po zmianie jakości grafiki (np. w podglądzie w opcjach) obrazki przełączają się od razu
    useSettings();

    const slotState = (slot) => {
        if (!slot) return undefined;
        if (slot.preview) return "preview";
        if (slot.hint) return "hint";
        return "filled";
    };

    const image = images[
        `../assets/inventions/${invention.era}/${invention.name}.png`
    ];

    return (
        <div className="invention-card">

            <div className="invention-card__requirements">

                {stats.map((stat, i) => (
                    <div className="invention-card__row" key={stat.type}>

                        <div className="invention-card__icon">
                            <img src={quality(stat.icon)} alt={stat.type} />
                        </div>

                        <div className="invention-card__slots">
                            {Array.from(
                                { length: invention.requirements[i] ?? 0 },
                                (_, index) => {
                                    const slot = slots?.[i]?.[index];
                                    const state = slotState(slot);
                                    const clickable = onSlotClick && (state === "hint" || state === "preview");
                                    return (
                                        <div
                                            className="invention-card__slot"
                                            key={index}
                                            data-state={state}
                                            style={slot?.color ? { "--slot-color": slot.color } : undefined}
                                            {...(clickable && {
                                                role: "button",
                                                tabIndex: 0,
                                                "aria-label": `${stat.type}: ${state === "preview" ? "usuń klocek" : "dołóż klocek"}`,
                                                onClick: () => onSlotClick(i, index),
                                                onKeyDown: (event) => {
                                                    if (event.key === "Enter" || event.key === " ") {
                                                        event.preventDefault();
                                                        onSlotClick(i, index);
                                                    }
                                                },
                                            })}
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

                <img className="invention-card__image" src={quality(image)} alt={invention.displayName} />

                <div className="invention-card__badges">

                    <CategoryBadge category={invention.category} />

                    <div className="invention-card__era">
                        {toRoman(invention.era)}
                    </div>

                </div>

            </div>

        </div>
    );
}

export default InventionCard;