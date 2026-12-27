import "./InventionCard.css";

import electricity from "../assets/icons/electricity.png";
import mechanics from "../assets/icons/mechanics.png";
import chemistry from "../assets/icons/chemistry.png";
import math from "../assets/icons/math.png";
import { quality } from "../images";
import { useSettings } from "../settings";
import { STATS } from "../data/stats";
import { inventionTitle } from "./gameLogic";
import CategoryBadge from "./CategoryBadge";
import toRoman from "../utilities/toRoman";
import { t, textWidth } from "../i18n";

const images = import.meta.glob(
    "../assets/inventions/**/*.{jpg,png}",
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
// { blank: true } i { color, note: true }: miejsce na notatkę i notatka gracza (Eureka).
// onSlotClick (opcjonalnie): (statystyka, pole) => ..., pola z podpowiedzią, podglądem i notatkami są wtedy klikalne

const slotAction = (state) => {
    if (state === "preview") return t("usuń klocek");
    if (state === "hint") return t("dołóż klocek");
    return state === "note" ? t("usuń znacznik") : t("postaw znacznik");
};

function InventionCard({ invention, slots, onSlotClick }) {
    // po zmianie jakości grafiki (np. w podglądzie w opcjach) obrazki przełączają się od razu
    useSettings();

    const slotState = (slot) => {
        if (!slot) return undefined;
        if (slot.preview) return "preview";
        if (slot.hint) return "hint";
        if (slot.blank) return "blank";
        if (slot.note) return "note";
        return "filled";
    };

    const path = `../assets/inventions/${invention.era}/${invention.name}`;
    const image = images[`${path}.jpg`] ?? images[`${path}.png`];

    const title = inventionTitle(invention);
    // długa nazwa maleje tak, żeby nie zasłaniała pól na klocki w pierwszym rzędzie
    const roomForLetters = (574 - 51 * (invention.requirements[0] ?? 0)) / 27;
    const nameFit = Math.max(0.6, Math.min(1, roomForLetters / textWidth(title)));

    return (
        <div className="invention-card">

            <div className="invention-card__requirements">

                {stats.map((stat, i) => (
                    <div className="invention-card__row" key={stat.type}>

                        <div className="invention-card__icon">
                            <img src={quality(stat.icon)} alt={STATS[i].name} />
                        </div>

                        <div className="invention-card__slots">
                            {Array.from(
                                { length: invention.requirements[i] ?? 0 },
                                (_, index) => {
                                    const slot = slots?.[i]?.[index];
                                    const state = slotState(slot);
                                    const clickable = onSlotClick && state && state !== "filled";
                                    return (
                                        <div
                                            className="invention-card__slot"
                                            key={index}
                                            data-state={state}
                                            style={slot?.color ? { "--slot-color": slot.color } : undefined}
                                            {...(clickable && {
                                                role: "button",
                                                tabIndex: 0,
                                                "aria-label": `${STATS[i].name}: ${slotAction(state)}`,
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

                <h2 className="invention-card__name" style={{ "--name-fit": nameFit }}>{title}</h2>

                <img className="invention-card__image" src={quality(image)} alt={title} />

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