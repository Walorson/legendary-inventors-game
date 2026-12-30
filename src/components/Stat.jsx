import "./Stat.css"
import { quality } from "../images";
import { t } from "../i18n";

// type (opcjonalnie): klucz statystyki, np. "mechanics"; po nim animacje znajdują pole
// upgrades (opcjonalnie): ile razy statystykę ulepszono; tyle strzałek w prawym górnym rogu
// change (opcjonalnie): o ile wartość różni się od ulepszonej: mniej, gdy wynalazca jest ospały, więcej w Nirwanie
// drop (opcjonalnie): podczas przeciągania żetonu "eligible" (można ulepszyć) albo "target" (tu wyląduje)
const Stat = ({ icon = "", value = 1, alt = t("Statystyka"), type, upgrades = 0, change = 0, drop }) => {
    const className = [
        "stat",
        upgrades > 0 && "stat--upgraded",
        change < 0 && "stat--lowered",
        change > 0 && "stat--raised",
        drop && `stat--${drop}`,
    ].filter(Boolean).join(" ");

    return (
        <div className={className} data-stat={type}>
            <div className="stat__iconPanel" aria-label={alt}>
                <img src={quality(icon)} alt={alt} />
            </div>

            <div className="stat__valuePanel">
                {/* key: po ulepszeniu liczba pojawia się od nowa z animacją */}
                <span className="stat__value" key={value}>{value}</span>

                {change !== 0 && (
                    <span
                        className="stat__change"
                        title={change < 0 ? t("Ospałość: −{count} do pobudki", { count: -change }) : t("Nirwana: +{count}", { count: change })}
                    >
                        {change < 0 ? `−${-change}` : `+${change}`}
                    </span>
                )}

                {upgrades > 0 && (
                    <span
                        className="stat__upgrades"
                        title={t("Ulepszono {count}×", { count: upgrades })}
                        aria-label={t("Ulepszono {count}×", { count: upgrades })}
                    >
                        {Array.from({ length: upgrades }, (_, i) => (
                            <span className="stat__arrow" key={i} />
                        ))}
                    </span>
                )}
            </div>
        </div>
    );
}

export default Stat;
