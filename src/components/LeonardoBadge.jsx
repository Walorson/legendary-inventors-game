import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { quality } from "../images";
import { SCREAMS, SOUNDS, playEffect } from "../sounds";
import { useSettings } from "../settings";
import { inventorName, t } from "../i18n";
import "./LeonardoBadge.css";

/* Znacznik Leonarda da Vinci: portret starego mistrza w mosiężnej zębatce, który unosi się na
   skrzydłach własnej machiny latającej przy bloku gracza, który go ma.
   Zamiast rysunku można wrzucić zdjęcie do src/assets/leonardo/ (jpg, png albo webp),
   a podepnie się samo. */

const photos = Object.values(
  import.meta.glob("../assets/leonardo/*.{jpg,jpeg,png,webp}", { eager: true, import: "default" })
);
const LEONARDO_PHOTO = photos[0] ?? null;

const LEONARDO_NAME = "Leonardo da Vinci";

// Siwy mistrz: beret z goglami, krzaczaste brwi i broda, która wystaje poza ramkę
function DrawnPortrait() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="leo-bg" cx="50%" cy="35%" r="75%">
          <stop offset="0" stopColor="#8a5a2b" />
          <stop offset="1" stopColor="#2a170b" />
        </radialGradient>
        <linearGradient id="leo-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#edc198" />
          <stop offset="1" stopColor="#bd8259" />
        </linearGradient>
        <linearGradient id="leo-hair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#b8b2a8" />
        </linearGradient>
        <radialGradient id="leo-lens" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#d8fff8" />
          <stop offset="1" stopColor="#1f7f86" />
        </radialGradient>
        <clipPath id="leo-frame">
          <circle cx="50" cy="50" r="43" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="43" fill="url(#leo-bg)" />
      <g clipPath="url(#leo-frame)">
        {/* płaszcz i długie siwe włosy */}
        <path d="M4 100C10 78 28 72 50 72s40 6 46 28z" fill="#6d2418" />
        <path d="M27 30C15 44 22 58 14 76c10 8 22 6 28-2h16c6 8 18 10 28 2-8-18-1-32-13-46z" fill="url(#leo-hair)" />
      </g>
      {/* twarz: zmarszczki, worki pod oczami, garbaty nos */}
      <path d="M31 34h38c3 20-4 38-19 38S28 54 31 34z" fill="url(#leo-skin)" />
      <g fill="none" stroke="#94603c" strokeWidth="1.5" strokeLinecap="round">
        <path d="M37 37q13-4 26 0M36 52q4 3 8 1M64 52q-4 3-8 1" />
        <path d="M51 45c-1 5-4 8-3 11 1 2 4 2 6 1" strokeWidth="2" />
      </g>
      <path d="M38 47.5q4-2.5 8 0-4 3-8 0zM54 47.5q4-2.5 8 0-4 3-8 0z" fill="#fff" />
      <circle cx="42.5" cy="47.5" r="1.8" fill="#2a1a10" />
      <circle cx="58" cy="47.5" r="1.8" fill="#2a1a10" />
      <path d="M33 45q6-7 15-2M67 45q-6-7-15-2" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      {/* broda do pasa i wąsy */}
      <path
        d="M29 48c-3 22 1 40 9 52 4 7 9 9 12 18 3-9 8-11 12-18 8-12 12-30 9-52-4 9-11 13-21 13S33 57 29 48z"
        fill="url(#leo-hair)"
        stroke="#8d867b"
        strokeWidth="1"
      />
      <path d="M38 72c1 14 6 22 10 32M62 72c-1 14-6 22-10 32M50 70v36" fill="none" stroke="#a29b90" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M46 66q4 3 8 0" fill="none" stroke="#7a3f2c" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M50 59c-7-4-15 0-20 10 8 1 16-1 20-6 4 5 12 7 20 6-5-10-13-14-20-10z" fill="#fff" stroke="#a29b90" strokeWidth="0.8" />
      {/* mosiężna rama; beret i gogle leżą na niej */}
      <path d="M24 32C12 10 34-3 56 2c24 0 32 16 22 30-14-7-40-7-54 0z" fill="#7d2b20" stroke="#34100a" strokeWidth="1.5" />
      <path d="M32 9q12-7 26-4" fill="none" stroke="#b4513f" strokeWidth="3" strokeLinecap="round" />
      <path d="M23 33c15-9 40-9 55 0l-1-8c-15-8-38-8-53 0z" fill="#3a2114" />
      <g fill="url(#leo-lens)" stroke="#e8b04e" strokeWidth="3.5">
        <circle cx="40" cy="24" r="8" />
        <circle cx="61" cy="24" r="8" />
      </g>
      <path d="M48.5 23h4" stroke="#e8b04e" strokeWidth="3" />
    </svg>
  );
}

// Packa na muchy: uderza w kliknięte miejsce { x, y }. Rysuje się nad całą stroną,
// bo karta gracza ucina wszystko, co z niej wystaje
const SLAP_AT = 190; // ms od kliknięcia do uderzenia, tyle co 21% leo-swat w LeonardoBadge.css
function Swatter({ x, y, onDone }) {
  return createPortal(
    <span
      className="leo-swat"
      style={{ left: x, top: y }}
      aria-hidden="true"
      onAnimationEnd={(event) => event.target === event.currentTarget && onDone()}
    >
      {/* przy górnym brzegu ekranu okrzyk jest pod packą */}
      <span className={`leo-swat__cry ${y < 110 ? "leo-swat__cry--below" : ""}`}>AAAA!</span>
      <svg className="leo-swat__burst" viewBox="-50 -50 100 100">
        <path d="M0-48L9-19 34-34 19-9 48 0 19 9 34 34 9 19 0 48-9 19-34 34-19 9-48 0-19-9-34-34-9-19z" />
      </svg>
      <svg className="leo-swat__paddle" viewBox="0 0 100 260">
        <defs>
          <pattern id="leo-mesh" width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M12 0H0V12" fill="none" stroke="#7e1d12" strokeWidth="4" />
          </pattern>
        </defs>
        <path d="M50 98V252" stroke="#3a2114" strokeWidth="11" strokeLinecap="round" />
        <path d="M50 98V252" stroke="#c98b45" strokeWidth="6" strokeLinecap="round" />
        <rect x="7" y="7" width="86" height="92" rx="16" fill="#d9442b" fillOpacity="0.45" />
        <rect x="7" y="7" width="86" height="92" rx="16" fill="url(#leo-mesh)" stroke="#7e1d12" strokeWidth="6" />
      </svg>
    </span>,
    document.body
  );
}

// size: średnica portretu w px; still: bez animacji lotu. Kliknięty dostaje packą i krzyczy
export default function LeonardoBadge({ size = 34, still = false, title = inventorName(LEONARDO_NAME) }) {
  useSettings(); // zmiana jakości grafiki przełącza zdjęcie od razu
  const [hits, setHits] = useState(0); // rośnie z każdym uderzeniem: animacja rusza od nowa
  const [swat, setSwat] = useState(null); // { x, y } packi albo null
  const scream = useRef(null);

  const hit = (event) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    setSwat({ x: left + width / 2, y: top + height / 2 });
    setHits(hits + 1);
    clearTimeout(scream.current?.timer);
    scream.current?.audio?.pause();
    setTimeout(() => playEffect(SOUNDS.cardSlam), SLAP_AT - SOUNDS.cardSlam.peak * 1000);
    const voice = SCREAMS[Math.floor(Math.random() * SCREAMS.length)];
    const current = { audio: null };
    scream.current = current;
    // te same nagrania co przed menu, ale dużo ciszej i krócej
    current.timer = setTimeout(() => {
      current.audio = playEffect(voice, { volume: (voice.volume ?? 1) * 0.35, maxDuration: 1100, fade: 400 });
    }, SLAP_AT + 40);
  };

  return (
    <button
      type="button"
      className={`leonardo ${still ? "leonardo--still" : ""} ${swat ? "leonardo--hit" : ""}`}
      style={{ "--leo-size": `${size}px` }}
      aria-label={t("Znacznik: {name}", { name: title })}
      title={`${title}: ${t("wygrywa remisy przy nagrodach")}`}
      data-own-sound
      onClick={hit}
    >
      {swat && <Swatter {...swat} key={hits} onDone={() => setSwat(null)} />}
      <span className="leonardo__flight" key={`flight-${hits}`}>
        <span className="leonardo__wing leonardo__wing--left" aria-hidden="true" />
        <span className="leonardo__wing leonardo__wing--right" aria-hidden="true" />
        <span className="leonardo__gear" aria-hidden="true" />
        <span className="leonardo__portrait">
          {LEONARDO_PHOTO ? <img src={quality(LEONARDO_PHOTO)} alt="" /> : <DrawnPortrait />}
        </span>
      </span>
    </button>
  );
}
