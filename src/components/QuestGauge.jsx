import { quality } from "../images";
import { t } from "../i18n";
import "./QuestGauge.css";

/* Manometr jednej umiejętności: wskazówka pokazuje, ile wynalazca ma, a świecące pole
   na skali, od ilu zadanie jest spełnione. goal 0 = zadanie tej umiejętności nie wymaga. */

const MAX = 4; // najwyższe ulepszenie
const SWEEP = 240; // stopni od 0 do MAX, przerwa na dole
const angleOf = (value) => (Math.min(value, MAX) / MAX) * SWEEP - SWEEP / 2;

// Punkt na tarczy: kąt 0 to góra
const at = (angle, radius) => {
  const rad = ((angle - 90) * Math.PI) / 180;
  return `${(50 + radius * Math.cos(rad)).toFixed(2)} ${(50 + radius * Math.sin(rad)).toFixed(2)}`;
};
const arc = (from, to, radius) =>
  `M${at(from, radius)}A${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to, radius)}`;

const HALF_STEP = SWEEP / MAX / 2;
const LEVELS = Array.from({ length: MAX + 1 }, (_, i) => i);

export default function QuestGauge({ name, icon, value, goal }) {
  const needed = goal > 0;
  const done = needed && value >= goal;
  let state = t("nie jest w zadaniu");
  if (needed) state = done ? t("spełnione, ma {value} z {goal}", { value, goal }) : t("ma {value} z {goal}", { value, goal });

  return (
    <li
      className={[
        "quest-gauge",
        !needed && "quest-gauge--idle",
        done && "quest-gauge--done",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <svg viewBox="0 0 100 100" role="img" aria-label={`${name}: ${state}`}>
        <circle className="quest-gauge__rim" cx="50" cy="50" r="47" />
        <circle className="quest-gauge__face" cx="50" cy="50" r="41" />
        <path className="quest-gauge__scale" d={arc(-SWEEP / 2, SWEEP / 2, 34)} />
        {needed && (
          <path
            className="quest-gauge__zone"
            d={arc(angleOf(goal) - HALF_STEP / 2, Math.max(angleOf(MAX), angleOf(goal)) + 4, 34)}
          />
        )}
        {LEVELS.map((level) => (
          <text
            className="quest-gauge__number"
            key={level}
            x={at(angleOf(level), 24).split(" ")[0]}
            y={at(angleOf(level), 24).split(" ")[1]}
            dy="3.5"
          >
            {level}
          </text>
        ))}
        <g className="quest-gauge__needle" style={{ transform: `rotate(${angleOf(value)}deg)` }}>
          <path d="M47.6 56L50 31L52.4 56Z" />
        </g>
        <circle className="quest-gauge__hub" cx="50" cy="50" r="5" />
        <image href={quality(icon)} x="39" y="67" width="22" height="22" />
      </svg>
      <span className="quest-gauge__name">{name}</span>
      <span className="quest-gauge__plate" aria-hidden="true">
        {needed ? `${value} / ${goal}` : "–"}
      </span>
    </li>
  );
}
