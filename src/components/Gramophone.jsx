import { memo, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { setSetting, useSettings } from "../settings";
import { t } from "../i18n";
import useBeat from "./useBeat";
import "./Gramophone.css";

// Tuba od przodu: płatki dookoła środka (cx, cy)
const HORN = { cx: 210, cy: 45, petals: 10, tip: 44, dip: 33 };
const point = (radius, angle) =>
  `${(HORN.cx + radius * Math.cos(angle)).toFixed(1)} ${(HORN.cy + radius * Math.sin(angle)).toFixed(1)}`;
const petalAngle = (i) => (i / HORN.petals) * 2 * Math.PI - Math.PI / 2;
const HORN_EDGE =
  Array.from({ length: HORN.petals }, (_, i) => {
    const middle = petalAngle(i + 0.5);
    const end = petalAngle(i + 1);
    const start = i === 0 ? `M${point(HORN.dip, petalAngle(0))}` : "";
    return `${start}Q${point(HORN.tip - 2, petalAngle(i + 0.12))} ${point(HORN.tip, middle)}Q${point(HORN.tip - 2, petalAngle(i + 0.88))} ${point(HORN.dip, end)}`;
  }).join("") + "Z";
const HORN_FOLDS = Array.from(
  { length: HORN.petals },
  (_, i) => `M${point(9, petalAngle(i))}L${point(HORN.dip, petalAngle(i))}`
).join("");

// Rysunek to kilka warstw jedna na drugiej (300×100). Płyta, odblaski i tuba są osobno, więc
// ruszają się bez malowania reszty od nowa
function Layer({ className = "", children }) {
  return (
    <svg className={`gramophone__layer ${className}`} viewBox="0 0 300 100">
      {children}
    </svg>
  );
}

// Odblaski na płycie i na naklejce: parts to ile ich jedzie naraz, w równych odstępach
const Shines = ({ className, parts }) => (
  <div className={className}>
    {Array.from({ length: parts }, (_, i) => (
      <span className="gramophone__shine" key={i} style={{ "--turn-part": i / parts }} />
    ))}
  </div>
);

// Płyta dokładnie z profilu: widać tylko jej brzeg. Obrót zdradzają odblaski, które jadą
// po przedniej krawędzi z lewej na prawą (wolniej przy końcach, jak na walcu), i lekkie bujanie
function Record() {
  return (
    <div className="gramophone__layer gramophone__record">
      <Layer>
        <rect x="6" y="73" width="156" height="9" rx="3" fill="#1b1410" stroke="#6b5138" />
        {/* naklejka i czubek osi */}
        <rect x="58" y="69" width="52" height="4" fill="#b8432c" />
        <rect x="82" y="63" width="4" height="6" rx="1.5" fill="#d99f4a" />
      </Layer>
      <Shines className="gramophone__rim" parts={4} />
      <Shines className="gramophone__label" parts={2} />
    </div>
  );
}

// Płyta, ramię z igłą i tuba z rurą (dolna krawędź rysunku to wierzch skrzynki)
function Picture() {
  return (
    <div className="gramophone__picture" aria-hidden="true">
      <div className="gramophone__scene">
        <Layer>
          {/* oś i talerz pod płytą */}
          <rect x="77" y="86" width="14" height="14" fill="#8a5a26" stroke="#2a1608" />
          <rect x="22" y="82" width="124" height="5" rx="2" fill="#b97a30" stroke="#2a1608" />
        </Layer>
        <Record />
        <Layer>
          <g fill="none">
            <path d="M212 32C250 -10 306 20 272 100" stroke="#2a1608" strokeWidth="13" />
            <path d="M212 32C250 -10 306 20 272 100" stroke="#b97a30" strokeWidth="10" />
            <path d="M218 26C252 -8 299 22 270 97" stroke="#ffdc93" strokeWidth="2" strokeOpacity="0.7" />
          </g>
          <rect x="259" y="94" width="26" height="6" rx="1.5" fill="#d99f4a" stroke="#2a1608" />
          {/* ramię z igłą */}
          <g strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M180 100V50L138 56V71" stroke="#2a1608" strokeWidth="7" />
            <path d="M180 100V50L138 56V71" stroke="#d99f4a" strokeWidth="4" />
          </g>
        </Layer>
        <Layer className="gramophone__horn">
          <defs>
            <radialGradient id="gramophone-horn" cx={HORN.cx} cy={HORN.cy} r="50" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#120903" />
              <stop offset="0.2" stopColor="#3a1f0b" />
              <stop offset="0.55" stopColor="#a86a26" />
              <stop offset="0.85" stopColor="#edbb62" />
              <stop offset="1" stopColor="#ffe3a3" />
            </radialGradient>
          </defs>
          <path d={HORN_EDGE} fill="url(#gramophone-horn)" stroke="#2a1608" strokeWidth="1.5" />
          <path d={HORN_FOLDS} stroke="#5a3010" strokeOpacity="0.75" strokeWidth="1.3" />
        </Layer>
      </div>
    </div>
  );
}

// Cienki pasek na dole wyświetlacza: ile utworu już minęło (tylko pokazuje, nie przewija)
function Progress({ music }) {
  const [{ time, duration }, setProgress] = useState(music.getProgress);
  useBeat(() => setProgress(music.getProgress()));

  const percent = duration ? (time / duration) * 100 : 0;
  return (
    <div
      className="gramophone__progress"
      role="progressbar"
      aria-label={t("Postęp utworu")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      style={{ "--done": `${percent}%` }}
    />
  );
}

// Wyświetlacz: nazwa utworu przesuwa się powoli w lewo i zapętla (dwie takie same kopie
// jadą jedna za drugą), a pod nią jest pasek postępu
function Display({ title, music }) {
  return (
    <div className="gramophone__title" title={title}>
      <div className="gramophone__tape" key={title} style={{ "--tape": `${Math.max(10, title.length * 0.55)}s` }}>
        <span>{title}</span>
        <span aria-hidden="true">{title}</span>
      </div>
      <Progress music={music} />
    </div>
  );
}

function Key({ className = "", children, ...props }) {
  return (
    <button type="button" className={`gramophone__key ${className}`} {...props}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

// Przycisk głośnika; po naciśnięciu nad skrzynką pojawia się suwak.
// To ten sam suwak co Opcje → Muzyka, więc ustawienie zostaje na następną grę
function Volume() {
  const { volume } = useSettings();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // kliknięcie obok albo Escape zamyka suwak
  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="gramophone__volume" ref={ref}>
      <Key
        aria-label={t("Głośność muzyki")}
        title={t("Głośność muzyki")}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <path d="M4 9h4l5-4v14l-5-4H4z" />
        {volume === 0 ? (
          <path className="gramophone__stroke" d="M16 9l5 6M21 9l-5 6" />
        ) : (
          <path className="gramophone__stroke" d={`M16 9q2.4 3 0 6${volume > 50 ? "M18.6 6.5q4.4 5.5 0 11" : ""}`} />
        )}
      </Key>
      {open && (
        <div className="gramophone__slider">
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            autoFocus
            aria-label={t("Głośność muzyki")}
            style={{ "--level": `${volume}%` }}
            onChange={(event) => setSetting("volume", Number(event.target.value))}
          />
          <output>{volume}%</output>
        </div>
      )}
    </div>
  );
}

// Czy grafika (tuba i płyta) jest schowana: pamiętane między grami
const HIDDEN_KEY = "gramophone-horn-hidden";
const readHidden = () => {
  try {
    return localStorage.getItem(HIDDEN_KEY) === "true";
  } catch {
    return false;
  }
};

// Gramofon obok odrzuconych elementów: nazwa utworu, wstecz, głośność, dalej i chowanie grafiki.
// music: odtwarzacz z createMusicPlayer (music.js)
export default memo(function Gramophone({ music }) {
  const { title, open } = useSyncExternalStore(music.subscribe, music.getState);
  const { volume } = useSettings();
  const [hornHidden, setHornHidden] = useState(readHidden);

  const toggleHorn = () => {
    setHornHidden(!hornHidden);
    try {
      localStorage.setItem(HIDDEN_KEY, String(!hornHidden));
    } catch {
      // zadziała do odświeżenia strony
    }
  };

  return (
    <section className={`gramophone ${volume > 0 ? "gramophone--playing" : ""}`} aria-label={t("Gramofon")}>
      {!hornHidden && <Picture />}
      <div className="gramophone__box">
        <Display title={title} music={music} />
        <div className="gramophone__keys">
          <Key aria-label={t("Poprzedni utwór")} title={t("Poprzedni utwór")} disabled={!open} onClick={music.previous}>
            <path d="M17 5v14L7 12z" />
          </Key>
          <Volume />
          <Key aria-label={t("Następny utwór")} title={t("Następny utwór")} disabled={!open} onClick={music.next}>
            <path d="M7 5v14l10-7z" />
          </Key>
          <Key
            className="gramophone__key--horn"
            aria-label={hornHidden ? t("Pokaż gramofon") : t("Schowaj gramofon")}
            title={hornHidden ? t("Pokaż gramofon") : t("Schowaj gramofon")}
            onClick={toggleHorn}
          >
            <path className="gramophone__stroke" d={hornHidden ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
          </Key>
        </div>
      </div>
    </section>
  );
});
