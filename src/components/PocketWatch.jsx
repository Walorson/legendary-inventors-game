import { memo, useState } from "react";
import { inkOf } from "../data/playerColors";
import { formatClock } from "../gameClock";
import { t, tx } from "../i18n";
import useBeat from "./useBeat";
import "./PocketWatch.css";

const LOW_TIME = 5; // s, od kiedy zegarek ostrzega

// Odczyt zegara kilka razy na sekundę
function useTime(stopwatch) {
  const [time, setTime] = useState(stopwatch.read);
  useBeat(() => setTime(stopwatch.read()));
  return time / 1000;
}

// Ile zostało do końca tury; limit w sekundach
function useTurnTime(clock, limit) {
  const elapsed = useTime(clock.turn);
  const left = Math.max(0, limit - elapsed);
  const seconds = Math.ceil(left);
  // 0–1: jak blisko końca, rośnie co sekundę przez ostatnie LOW_TIME sekund
  const urgency = Math.min(1, Math.max(0, (LOW_TIME + 1 - seconds) / LOW_TIME));
  return { seconds, urgency, part: limit ? left / limit : 0, low: left <= LOW_TIME };
}

const TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

// "0:45", "1:01:15" albo same ostatnie sekundy
const digitSize = (text) => {
  if (text.length === 1) return 66;
  return text.length > 5 ? 20 : 29;
};

// Tarcza w połówce koperty; part (0–1): zapełnienie pierścienia i położenie wskazówki.
// off: tarcza wyłączona, bez wskazówki
function Dial({ x, text, part = 0, ring = false, off = false }) {
  return (
    <g transform={`translate(${x} 84)`} className={off ? "pocket-watch__dial--off" : undefined}>
      <circle r="63" fill="url(#watch-case)" stroke="#2a1608" strokeWidth="1.5" />
      <circle r="55" fill="#f3e4c0" stroke="#7a4d1d" strokeWidth="2" />
      {TICKS.map((angle) => (
        <line
          key={angle}
          y1="-52"
          y2={angle % 90 === 0 ? -42 : -46}
          stroke="#4a2c12"
          strokeWidth={angle % 90 === 0 ? 3 : 1.6}
          transform={`rotate(${angle})`}
        />
      ))}
      {ring && (
        <circle
          className="pocket-watch__ring"
          r="49"
          pathLength="1"
          strokeDasharray={`${part} 1`}
          transform="rotate(-90)"
        />
      )}
      {/* wskazówka biegnie po brzegu, żeby nie zasłaniać cyfr */}
      {!off && (
        <path d="M-3.5 -34L0 -53L3.5 -34z" fill="#2a1608" transform={`rotate(${part * 360})`} />
      )}
      <text className="pocket-watch__digits" y="1" fontSize={digitSize(text)}>
        {text}
      </text>
    </g>
  );
}

// Otwarty zegarek kieszonkowy po lewej od odrzuconych elementów: na lewej tarczy czas tury,
// na prawej czas całego meczu. Bez limitu lewa tarcza jest wyłączona.
// Prześwituje jak gramofon, pełny jest dopiero pod kursorem.
// clock: createGameClock (gameClock.js); limit: sekundy na turę albo null; color: kto ma turę
// label: do czego odlicza lewa tarcza
// urgent: kończy się moja tura, więc przez ostatnie sekundy zegarek rośnie
export default memo(function PocketWatch({ clock, limit, color, urgent = false, label = t("Do końca tury") }) {
  const turn = useTurnTime(clock, limit ?? 0);
  const match = useTime(clock.match);
  const ending = urgent && turn.low;
  const turnText = limit ? formatClock(turn.seconds) : "–:––";
  const matchText = formatClock(match);

  return (
    <section
      className={`pocket-watch ${limit && turn.low ? "pocket-watch--low" : ""} ${ending ? "pocket-watch--urgent" : ""}`}
      style={{ "--player": color, "--urgency": ending ? turn.urgency : 0 }}
      aria-label={t("Zegarek")}
    >
      <svg className="pocket-watch__picture" viewBox="0 0 300 150" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
        <defs>
          <linearGradient id="watch-case" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffe3a3" />
            <stop offset="0.45" stopColor="#c98a37" />
            <stop offset="1" stopColor="#6d4021" />
          </linearGradient>
        </defs>
        {/* zawias między połówkami */}
        <g className="pocket-watch__hinge">
          <rect x="134" y="70" width="32" height="28" rx="4" fill="#8a5a26" stroke="#2a1608" />
          <path d="M144 70v28M156 70v28" stroke="#2a1608" />
        </g>
        {/* pod koniec mojej tury lewa połówka rośnie kosztem prawej, więc zegarek zostaje na swoim miejscu */}
        <g className="pocket-watch__match">
          <Dial x={224} text={matchText} part={(match % 60) / 60} />
        </g>
        <g className="pocket-watch__turn">
          {/* kółko i koronka */}
          <circle cx="76" cy="9" r="7" fill="none" stroke="#c98a37" strokeWidth="3" />
          <rect x="69" y="14" width="14" height="10" rx="2" fill="#d99f4a" stroke="#2a1608" />
          <Dial x={76} text={ending ? String(turn.seconds) : turnText} part={turn.part} ring off={!limit} />
        </g>
      </svg>
      <dl className="pocket-watch__labels">
        <div className={limit ? undefined : "pocket-watch__label--off"}>
          <dt>{limit ? label : t("Tura bez limitu")}</dt>
          {limit && <dd role="timer">{turnText}</dd>}
        </div>
        <div>
          <dt>{t("Czas meczu")}</dt>
          <dd role="timer">{matchText}</dd>
        </div>
      </dl>
    </section>
  );
});

// Otwarte okno zasłania zegarek, a tura trwa: czas do jej końca widać u góry ekranu
export function TurnCountdown({ clock, limit, color, urgent = false, label = t("Do końca tury") }) {
  const { seconds, low, urgency } = useTurnTime(clock, limit);
  return (
    <p
      className={`turn-countdown ${low ? "turn-countdown--low" : ""}`}
      style={{ "--player": color, "--urgency": urgent ? urgency : 0 }}
      data-overlay
    >
      {label} <strong>{formatClock(seconds)}</strong>
    </p>
  );
}

// Dogrywka po ostatniej erze: kartka na pustym stole z czasem na ostatnie ulepszenia.
// player: czyja kolej (null: kończą już tylko boty), onDone: gracz nie chce więcej czasu
// onForge, onCasino: otwiera kuźnię, kasyno (undefined: gra jest bez nich)
export function LastCall({ clock, limit, player, onDone, onForge, onCasino }) {
  const { seconds, part, low } = useTurnTime(clock, limit);
  return (
    <section
      className={`last-call ${low && player ? "last-call--low" : ""}`}
      style={{ "--player": player ? inkOf(player.color) : undefined }}
      aria-label={t("Ostatnie ulepszenia")}
    >
      <h2 className="last-call__title">{t("Ostatnie ulepszenia")}</h2>
      {player ? (
        <>
          <p className="last-call__text" role="status">
            {tx("<strong>{name}</strong>, użyj żetonów, zanim policzymy punkty", { name: player.name })}
          </p>
          <p className="last-call__time" role="timer">
            {seconds}
          </p>
          <span className="last-call__bar" style={{ "--left": part }} />
          {(onForge || onCasino) && (
            <div className="last-call__places">
              {onForge && (
                <button type="button" onClick={onForge}>
                  {t("Kuźnia")}
                </button>
              )}
              {onCasino && (
                <button type="button" onClick={onCasino}>
                  {t("Kasyno")}
                </button>
              )}
            </div>
          )}
          <button type="button" className="last-call__done" onClick={onDone}>
            {t("Gotowe")}
          </button>
        </>
      ) : (
        <p className="last-call__text" role="status">
          {t("Za chwilę liczenie punktów")}
        </p>
      )}
    </section>
  );
}
