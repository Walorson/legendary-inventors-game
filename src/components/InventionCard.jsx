import "./InventionCard.css";

import electricity from "../assets/icons/electricity.png";
import mechanics from "../assets/icons/mechanics.png";
import chemistry from "../assets/icons/chemistry.png";
import math from "../assets/icons/math.png";
import { pictureOf, quality } from "../images";
import { useSettings } from "../settings";
import { STATS } from "../data/stats";
import { inventionTitle } from "./gameLogic";
import CategoryBadge from "./CategoryBadge";
import toRoman from "../utilities/toRoman";
import { t, textWidth } from "../i18n";

const stats = [
    { type: "electricity", icon: electricity },
    { type: "chemistry", icon: chemistry },
    { type: "mechanics", icon: mechanics },
    { type: "math", icon: math }
];

// slots (opcjonalnie): dla każdej statystyki lista pól, np. [{ color: "#ef7a5f" }, { color, preview: true }]
// Wypełnione pola dostają kolor gracza (style w Game.css), puste zostają jak były.
// Pole z { hint: true } to podpowiedź: puste, ale można je wybrać.
// { blank: true } i { color, note: true }: miejsce na notatkę i notatka gracza (Eureka),
// a pole z known: true jest w tym trybie odkryte (z block: true leży w nim już klocek).
// onSlotClick (opcjonalnie): (statystyka, pole) => ..., pola z podpowiedzią, podglądem i notatkami są wtedy klikalne

const slotAction = (state) => {
    if (state === "preview") return t("usuń klocek");
    if (state === "hint") return t("dołóż klocek");
    return state === "note" ? t("usuń znacznik") : t("postaw znacznik");
};

function InventionCard({ invention, slots, onSlotClick }) {
    // po zmianie jakości grafiki (np. w podglądzie w opcjach) obrazki przełączają się od razu
    const { graphics } = useSettings();

    const slotState = (slot) => {
        if (!slot) return undefined;
        if (slot.preview) return "preview";
        if (slot.hint) return "hint";
        if (slot.blank) return "blank";
        if (slot.note) return "note";
        if (slot.known && !slot.block) return "known";
        return "filled";
    };

    const title = inventionTitle(invention);
    // długa nazwa maleje tak, żeby nie zasłaniała pól na klocki w pierwszym rzędzie
    const roomForLetters = (574 - 51 * (invention.requirements[0] ?? 0)) / 27;
    const nameFit = Math.max(0.6, Math.min(1, roomForLetters / textWidth(title)));

    return (
        <div className="invention-card">

            {graphics === "high" && <span className="invention-card__sheen" aria-hidden="true" />}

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
                                    const clickable = onSlotClick && state && state !== "filled" && state !== "known";
                                    return (
                                        <div
                                            className="invention-card__slot"
                                            key={index}
                                            data-state={state}
                                            data-known={slot?.known ? "" : undefined}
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

                <img className="invention-card__image" src={quality(pictureOf(invention))} alt={title} />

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