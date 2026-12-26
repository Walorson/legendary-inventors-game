import { quality } from "../images";
import { useSettings } from "../settings";
import { inventorName, t } from "../i18n";
import "./LeonardoBadge.css";

/* Znacznik Leonarda da Vinci: mały portret-aniołek ze skrzydełkami i aureolą,
   który lekko unosi się przy bloku gracza, który go ma.
   Zdjęcie: wrzuć dowolny plik do src/assets/leonardo/ (jpg, png albo webp),
   a podepnie się sam. Bez pliku rysujemy prosty portret (brodaty mistrz w czapce). */

const photos = Object.values(
  import.meta.glob("../assets/leonardo/*.{jpg,jpeg,png,webp}", { eager: true, import: "default" })
);
const LEONARDO_PHOTO = photos[0] ?? null;

const LEONARDO_NAME = "Leonardo da Vinci";

// Rysowany portret, gdy nie ma zdjęcia
function DrawnPortrait() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="leo-bg" cx="50%" cy="40%" r="70%">
          <stop offset="0" stopColor="#c99a5b" />
          <stop offset="1" stopColor="#5a3a1c" />
        </radialGradient>
        <linearGradient id="leo-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1c9a0" />
          <stop offset="1" stopColor="#c98f63" />
        </linearGradient>
        <linearGradient id="leo-hair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4efe6" />
          <stop offset="1" stopColor="#b9b0a2" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#leo-bg)" />
      {/* szata */}
      <path d="M8 100 C14 80 30 74 50 74 C70 74 86 80 92 100 Z" fill="#7a2a1e" />
      {/* długie siwe włosy */}
      <path d="M24 46 C20 70 22 86 30 94 L70 94 C78 86 80 70 76 46 C72 28 28 28 24 46 Z" fill="url(#leo-hair)" />
      {/* twarz */}
      <ellipse cx="50" cy="46" rx="16" ry="19" fill="url(#leo-skin)" />
      {/* brwi i oczy */}
      <path d="M39 41 q5 -3 9 0 M52 41 q5 -3 9 0" stroke="#8f8577" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="44" cy="45" r="1.6" fill="#3b2b20" />
      <circle cx="56" cy="45" r="1.6" fill="#3b2b20" />
      {/* nos */}
      <path d="M50 46 l-2 8 h4" stroke="#a96f4a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      {/* długa broda */}
      <path d="M34 54 C34 66 40 88 50 92 C60 88 66 66 66 54 C62 60 56 61 50 61 C44 61 38 60 34 54 Z" fill="url(#leo-hair)" />
      <path d="M44 72 q6 10 12 0 M42 64 q8 16 16 0" stroke="#a39a8c" strokeWidth="1" fill="none" />
      {/* wąsy */}
      <path d="M41 59 q9 -5 18 0" stroke="#e6e0d6" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* czapka */}
      <path d="M26 34 C28 18 72 18 74 34 C64 29 36 29 26 34 Z" fill="#2d2420" />
    </svg>
  );
}

// size: średnica portretu w px; still: bez animacji lotu
export default function LeonardoBadge({ size = 34, still = false, title = inventorName(LEONARDO_NAME) }) {
  useSettings(); // zmiana jakości grafiki przełącza zdjęcie od razu

  return (
    <span
      className={`leonardo ${still ? "leonardo--still" : ""}`}
      style={{ "--leo-size": `${size}px` }}
      role="img"
      aria-label={t("Znacznik: {name}", { name: title })}
      title={`${title}: ${t("wygrywa remisy przy nagrodach")}`}
    >
      <span className="leonardo__flight">
        <span className="leonardo__halo" aria-hidden="true" />
        <span className="leonardo__wing leonardo__wing--left" aria-hidden="true" />
        <span className="leonardo__wing leonardo__wing--right" aria-hidden="true" />
        <span className="leonardo__portrait">
          {LEONARDO_PHOTO ? <img src={quality(LEONARDO_PHOTO)} alt="" /> : <DrawnPortrait />}
        </span>
      </span>
    </span>
  );
}
