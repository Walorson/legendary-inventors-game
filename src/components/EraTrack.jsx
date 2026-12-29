import { memo, useState } from "react";
import { eraLabel } from "./gameLogic";
import { ERAS } from "../data/inventions";
import { useSettings } from "../settings";
import { t } from "../i18n";
import useBeat from "./useBeat";
import "./EraTrack.css";
import { reducedMotion } from "../utilities/reducedMotion";

/* Pasek er nad stołem. Bieżąca era stoi na środku: na początku szara, a z każdym ukończonym
   wynalazkiem rozjaśnia się od lewej do prawej. Gdy się skończy, pasek przesuwa się na następną.
   Przed prehistorią i za ostatnią erą rozgrywki są zakłócenia: nie wiadomo, co tam jest. */

const NOISE_CHARS = "▒░▓?#%&@/\\<>";
const NOISE_LENGTH = 9;

const randomNoise = () =>
  Array.from(
    { length: NOISE_LENGTH },
    () => NOISE_CHARS[Math.floor(Math.random() * NOISE_CHARS.length)]
  ).join("");

// Paski obrazu przesunięte w czerwonym i niebieskim kanale: [od góry %, od dołu %, przesunięcie px]
const SLICES = [
  [12, 62, -6],
  [62, 12, 7],
  [38, 40, -9],
  [74, 4, 4],
];
const sliceStyle = (channel, [top, bottom, shift]) => ({
  [`--${channel}-cut`]: `inset(${top}% 0 ${bottom}% 0)`,
  [`--${channel}-shift`]: `${shift}px`,
});

// Zakłócony obraz zamiast nazwy; stoi w miejscu poza ekranem (still), przy niskiej grafice
// i ograniczonym ruchu
function Distortion({ label, still }) {
  const [{ text, step }, setNoise] = useState(() => ({ text: randomNoise(), step: 0 }));
  const { graphics } = useSettings();

  const [reduced] = useState(reducedMotion);
  useBeat(
    () => setNoise((noise) => ({ text: randomNoise(), step: noise.step + 1 })),
    1,
    !still && graphics !== "low" && !reduced
  );

  // czerwony pasek skacze co 2 kroki, niebieski co 3 i w drugą stronę
  const slices = step > 0 && {
    ...sliceStyle("red", SLICES[Math.floor(step / 2) % 4]),
    ...sliceStyle("cyan", SLICES[3 - (Math.floor(step / 3) % 4)]),
  };

  return (
    <>
      <span className="era-track__noise" data-text={text} style={slices || undefined} aria-hidden="true">
        {text}
      </span>
      <span className="era-track__sr">{label}</span>
    </>
  );
}

// eras: ery w rozgrywce, rosnąco; era: bieżąca; progress: 0–1, ile wynalazków już powstało
export default memo(function EraTrack({ eras, era, progress }) {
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
              <Distortion label={cell.unknown} still={Math.abs(i - current - 1) > 2} />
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
});
