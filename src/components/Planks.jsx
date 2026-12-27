import { useState } from "react";
import { t } from "../i18n";
import "./Planks.css";

/* Tryb ukrytych wynalazków: karta zabita dechami i żetony w skrzynkach (reguły: isBoarded w gameLogic) */

// Deski na karcie: położenie i przekrzywienie w % i stopniach, dwie ostatnie leżą w poprzek
const PLANKS = [
  { top: -2, tilt: -0.6 },
  { top: 18, tilt: 0.8 },
  { top: 38, tilt: -0.4 },
  { top: 58, tilt: 0.6 },
  { top: 78, tilt: -0.8 },
  { top: 39, tilt: 21, cross: true },
  { top: 39, tilt: -21, cross: true },
];

export const PLANKS_FALL = 900; // ms, aż odpadną wszystkie; jak animacja w Planks.css

// Zasłania rodzica (position: relative). open: deski odpadają i już nie wracają.
// Gdy są zerwane od początku, nie ma czego pokazywać.
export default function Planks({ open }) {
  const [wasOpen] = useState(open);
  if (wasOpen) return null;
  return (
    <span className={`planks ${open ? "planks--open" : ""}`} aria-hidden="true">
      <span className="planks__back" />
      {PLANKS.map(({ top, tilt, cross }, i) => (
        <span
          className={`planks__plank ${cross ? "planks__plank--cross" : ""}`}
          style={{ "--i": i, "--tilt": `${tilt}deg`, "--side": i % 2 ? 1 : -1, top: `${top}%` }}
          key={i}
        />
      ))}
    </span>
  );
}

// Żeton-nagroda, którego nie widać aż do ukończenia wynalazku
export function BoardedToken() {
  return (
    <span className="game-token boarded-token" role="img" aria-label={t("Ukryty żeton")}>
      <span className="boarded-token__lid" />
      <span className="boarded-token__plank" />
      <span className="boarded-token__plank boarded-token__plank--cross" />
    </span>
  );
}
