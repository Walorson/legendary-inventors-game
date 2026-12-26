import { useEffect, useState } from "react";
import { eraLabel } from "./gameLogic";
import { ERAS } from "../data/inventions";
import { useSettings } from "../settings";
import { t } from "../i18n";
import "./EraTrack.css";

/* Pasek er nad stołem. Bieżąca era stoi na środku: na początku szara, a z każdym ukończonym
   wynalazkiem rozjaśnia się od lewej do prawej. Gdy się skończy, pasek przesuwa się na następną.
   Przed prehistorią i za ostatnią erą rozgrywki są zakłócenia: nie wiadomo, co tam jest. */

const NOISE_CHARS = "▒░▓?#%&@/\\<>";
const NOISE_LENGTH = 9;
const NOISE_STEP = 130; // ms między zmianami znaków

const randomNoise = () =>
  Array.from(
    { length: NOISE_LENGTH },
    () => NOISE_CHARS[Math.floor(Math.random() * NOISE_CHARS.length)]
  ).join("");

// Zakłócony obraz zamiast nazwy; przy niskiej grafice i ograniczonym ruchu stoi w miejscu
function Distortion({ label }) {
  const [text, setText] = useState(randomNoise);
  const { graphics } = useSettings();

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (graphics === "low" || reduced) return undefined;
    const timer = setInterval(() => setText(randomNoise()), NOISE_STEP);
    return () => clearInterval(timer);
  }, [graphics]);

  return (
    <>
      <span className="era-track__noise" data-text={text} aria-hidden="true">
        {text}
      </span>
      <span className="era-track__sr">{label}</span>
    </>
  );
}

// eras: ery w rozgrywce, rosnąco; era: bieżąca; progress: 0–1, ile wynalazków już powstało
export default function EraTrack({ eras, era, progress }) {
  const current = eras.indexOf(era);
  const before = ERAS[ERAS.indexOf(eras[0]) - 1];

  // Pierwsze pole: era sprzed początku gry (nieruszona, więc szara) albo zakłócenia
  const cells = [
    { id: "before", era: before, fill: 0, unknown: t("Nieznana przeszłość") },
    ...eras.map((entry, i) => {
      let fill = 0;
      if (i < current) fill = 1;
      else if (i === current) fill = progress;
      return { id: entry, era: entry, fill };
    }),
    { id: "after", fill: 0, unknown: t("Nieznana przyszłość") },
  ];

  return (
    <nav className="game-panel era-track" aria-label={t("Ery")}>
      {/* +1: przed erami rozgrywki jest jeszcze pole "before" */}
      <ol className="era-track__list" style={{ "--current": current + 1 }}>
        {cells.map((cell, i) => (
          <li
            key={cell.id}
            className={`era-track__era ${i === current + 1 ? "era-track__era--current" : ""}`}
            aria-current={i === current + 1 ? "step" : undefined}
            style={{ "--era-fill": `${Math.round(cell.fill * 100)}%` }}
          >
            {cell.era === undefined ? (
              <Distortion label={cell.unknown} />
            ) : (
              <>
                <span className="era-track__name">{eraLabel(cell.era)}</span>
                <span className="era-track__rail" aria-hidden="true" />
              </>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
