import { memo } from "react";
/* Stół rzemieślniczy pod wynalazkami: drewniany blat (tło w Game.css, .game-board),
   a między kartami narzędzia i ślady pracy: linijka, młotek, klucz, ołówek, cyrkiel,
   gwoździe, plamy po kawie i oleju, przypalenia, wióry. Tylko ozdoba, nie łapie kliknięć.
   Narzędzia są w SVG, ale z realistycznymi teksturami: metal z gradientami i połyskiem,
   drewno ze słojami i brud/rdza z szumu (filtry i gradienty we wspólnym <defs> niżej).
   Po wyłożeniu kart cały stół się rozmywa (Game.css), żeby nie zlewał się z kartami. */

// Wspólne gradienty, faktury i filtry dla wszystkich narzędzi
function Defs() {
  return (
    <svg className="workbench__defs" width="0" height="0" aria-hidden="true">
      <defs>
        {/* polerowana stal: jasny refleks, ciemny środek, odbity blask na dole */}
        <linearGradient id="wb-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2f5f7" />
          <stop offset="0.18" stopColor="#b9c1c7" />
          <stop offset="0.45" stopColor="#6d767d" />
          <stop offset="0.62" stopColor="#3e454b" />
          <stop offset="0.82" stopColor="#8c959c" />
          <stop offset="1" stopColor="#4a5056" />
        </linearGradient>
        {/* kuta, ciemna stal obucha młotka */}
        <linearGradient id="wb-forged" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7d858b" />
          <stop offset="0.25" stopColor="#4d5459" />
          <stop offset="0.6" stopColor="#2a2f33" />
          <stop offset="1" stopColor="#454c51" />
        </linearGradient>
        {/* stare drewno trzonka: obłe, z jaśniejszym grzbietem */}
        <linearGradient id="wb-handle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a3416" />
          <stop offset="0.3" stopColor="#a36d3a" />
          <stop offset="0.5" stopColor="#c48b4f" />
          <stop offset="0.75" stopColor="#7d4a1f" />
          <stop offset="1" stopColor="#3b210c" />
        </linearGradient>
        {/* linijka z bukszpanu, wytarta */}
        <linearGradient id="wb-boxwood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e6c98f" />
          <stop offset="0.5" stopColor="#cfa868" />
          <stop offset="1" stopColor="#a47c3e" />
        </linearGradient>
        {/* mosiądz cyrkla i okuć */}
        <linearGradient id="wb-brass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0b8" />
          <stop offset="0.3" stopColor="#d8a945" />
          <stop offset="0.65" stopColor="#8f6420" />
          <stop offset="1" stopColor="#c99a3e" />
        </linearGradient>
        {/* lakierowany ołówek: graniaste ścianki */}
        <linearGradient id="wb-pencil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7d27a" />
          <stop offset="0.33" stopColor="#e4a92e" />
          <stop offset="0.34" stopColor="#c98d1c" />
          <stop offset="0.66" stopColor="#b67d14" />
          <stop offset="0.67" stopColor="#8f5f0c" />
          <stop offset="1" stopColor="#6b450a" />
        </linearGradient>

        {/* słoje drewna: rozciągnięty szum nałożony na kształt */}
        <filter id="wb-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.35" numOctaves="3" seed="4" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.1  0 0 0 0 0.03  0 0 0 1.3 -0.45" result="grain" />
          <feComposite in="grain" in2="SourceGraphic" operator="in" result="clipped" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="clipped" />
          </feMerge>
        </filter>
        {/* metal: drobne rysy wzdłuż, plamki rdzy i brudu */}
        <filter id="wb-metal" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.02" numOctaves="2" seed="7" result="brush" />
          <feColorMatrix in="brush" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.32 -0.1" result="scratches" />
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="4" seed="11" result="blotch" />
          <feColorMatrix in="blotch" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.16  0 0 0 0 0.05  0 0 0 2.4 -1.25" result="rust" />
          <feMerge result="marks">
            <feMergeNode in="scratches" />
            <feMergeNode in="rust" />
          </feMerge>
          <feComposite in="marks" in2="SourceGraphic" operator="in" result="clipped" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="clipped" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}

// Stara linijka z bukszpanu z mosiężnymi okuciami na końcach
function Ruler() {
  return (
    <svg viewBox="0 0 400 36" className="workbench__tool workbench__ruler">
      <g filter="url(#wb-grain)">
        <rect x="1" y="2" width="398" height="32" rx="2" fill="url(#wb-boxwood)" />
      </g>
      <rect x="1" y="2" width="398" height="32" rx="2" fill="none" stroke="#5c3d14" strokeWidth="1.5" />
      <rect x="2" y="3" width="396" height="3" fill="#fff4d6" opacity="0.35" />
      {Array.from({ length: 77 }, (_, i) => (
        <line
          key={i}
          x1={12 + i * 5}
          x2={12 + i * 5}
          y1="2"
          y2={i % 10 === 0 ? 17 : i % 5 === 0 ? 13 : 8}
          stroke="#2b1a08"
          strokeWidth={i % 10 === 0 ? 1.4 : 0.9}
          opacity="0.85"
        />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <text key={i} x={12 + i * 50 - 3} y="28" fontSize="9" fill="#2b1a08" fontFamily="Georgia, serif" opacity="0.85">
          {i}
        </text>
      ))}
      {/* okucia */}
      <g filter="url(#wb-metal)">
        <rect x="0" y="1" width="9" height="34" rx="1.5" fill="url(#wb-brass)" />
        <rect x="391" y="1" width="9" height="34" rx="1.5" fill="url(#wb-brass)" />
      </g>
    </svg>
  );
}

// Młotek ciesielski: kuty obuch z pazurem, drewniany trzonek z klinem
function Hammer() {
  return (
    <svg viewBox="0 0 220 90" className="workbench__tool workbench__hammer">
      <g filter="url(#wb-grain)">
        <path d="M58 37 H206 Q216 37 216 45 Q216 53 206 53 H58 Z" fill="url(#wb-handle)" />
      </g>
      <path d="M58 37 H206 Q216 37 216 45 Q216 53 206 53 H58" fill="none" stroke="#2a1606" strokeWidth="1.5" />
      <rect x="62" y="39" width="140" height="2.5" rx="1.2" fill="#f0c890" opacity="0.35" />
      <g filter="url(#wb-metal)">
        {/* obuch */}
        <path d="M10 22 H76 Q80 22 80 26 V64 Q80 68 76 68 H10 Q4 68 4 62 V28 Q4 22 10 22 Z" fill="url(#wb-forged)" />
        {/* twarz młotka (jaśniejsza, wybita) */}
        <rect x="2" y="26" width="10" height="38" rx="2" fill="url(#wb-steel)" />
        {/* pazur */}
        <path d="M80 26 Q104 22 112 6 Q116 4 118 8 Q112 34 80 40 Z" fill="url(#wb-forged)" />
      </g>
      <path d="M10 22 H76 Q80 22 80 26 V64 Q80 68 76 68 H10 Q4 68 4 62 V28 Q4 22 10 22 Z" fill="none" stroke="#15181a" strokeWidth="1.5" />
      <rect x="14" y="25" width="60" height="4" rx="2" fill="#dfe6ea" opacity="0.45" />
      {/* klin w obuchu */}
      <rect x="38" y="40" width="10" height="10" rx="1" fill="#3a2410" />
    </svg>
  );
}

// Klucz płaski: polerowana stal z rysami
function Wrench() {
  return (
    <svg viewBox="0 0 230 64" className="workbench__tool workbench__wrench">
      <g filter="url(#wb-metal)">
        <path
          d="M32 8 a24 24 0 1 0 15 41 L204 40 a11 11 0 0 0 0 -17 L47 23 A24 24 0 0 0 32 8 Z M23 24 h16 v17 h-16 Z"
          fill="url(#wb-steel)"
          fillRule="evenodd"
        />
      </g>
      <path
        d="M32 8 a24 24 0 1 0 15 41 L204 40 a11 11 0 0 0 0 -17 L47 23 A24 24 0 0 0 32 8 Z M23 24 h16 v17 h-16 Z"
        fill="none"
        stroke="#23272a"
        strokeWidth="1.5"
        fillRule="evenodd"
      />
      <rect x="62" y="26" width="130" height="2.5" rx="1.2" fill="#ffffff" opacity="0.55" />
      <text x="110" y="37" fontSize="7" fill="#2b3034" fontFamily="Georgia, serif" opacity="0.7">
        Nr 19 · STAL
      </text>
    </svg>
  );
}

// Ołówek stolarski: lakier, obsadka, struganie widać na drewnie
function Pencil() {
  return (
    <svg viewBox="0 0 230 26" className="workbench__tool workbench__pencil">
      <rect x="34" y="3" width="168" height="20" fill="url(#wb-pencil)" />
      <g filter="url(#wb-metal)">
        <rect x="200" y="2" width="12" height="22" fill="url(#wb-brass)" />
      </g>
      <rect x="212" y="3" width="14" height="20" rx="3" fill="#b8574f" />
      <rect x="212" y="4" width="14" height="5" rx="2" fill="#e08e85" opacity="0.6" />
      <g filter="url(#wb-grain)">
        <path d="M34 3 L6 13 L34 23 Z" fill="#e3c08f" />
      </g>
      <path d="M14 10 L4 13 L14 16 Z" fill="#2c2c2c" />
      <path d="M34 3 L6 13 L34 23" fill="none" stroke="#5c3d14" strokeWidth="1" />
    </svg>
  );
}

// Mosiężny cyrkiel ze stalowymi ostrzami
function Compass() {
  return (
    <svg viewBox="0 0 80 134" className="workbench__tool workbench__compass">
      <g filter="url(#wb-metal)">
        <path d="M36 22 L14 112 L20 113 L40 32 Z" fill="url(#wb-brass)" />
        <path d="M44 22 L66 112 L60 113 L40 32 Z" fill="url(#wb-brass)" />
        <path d="M14 112 L11 130 L18 113 Z" fill="url(#wb-steel)" />
        <path d="M66 112 L69 130 L62 113 Z" fill="url(#wb-steel)" />
        <circle cx="40" cy="16" r="11" fill="url(#wb-brass)" />
      </g>
      <circle cx="40" cy="16" r="11" fill="none" stroke="#5a3f10" strokeWidth="1.5" />
      <circle cx="40" cy="16" r="3.5" fill="#5a3f10" />
      <path d="M24 82 Q40 76 56 82" stroke="#6b4a14" strokeWidth="2.5" fill="none" />
    </svg>
  );
}

function Nail({ style }) {
  return (
    <svg viewBox="0 0 60 12" className="workbench__tool workbench__nail" style={style}>
      <g filter="url(#wb-metal)">
        <rect x="8" y="4" width="48" height="4" fill="url(#wb-steel)" />
        <path d="M56 4 L60 6 L56 8 Z" fill="#6d7378" />
        <rect x="2" y="0" width="7" height="12" rx="1.5" fill="url(#wb-forged)" />
      </g>
    </svg>
  );
}

// [lewo %, góra %, szerokość %, obrót]
const NAILS = [
  [30.5, 14, 3.2, 70],
  [64, 58, 3, -20],
  [8, 64.5, 2.8, 15],
  [86, 31, 3, 100],
  [47, 97, 3, 8],
];

// plamy: [lewo %, góra %, rozmiar %, rodzaj]
const STAINS = [
  [31, 30, 9, "coffee"],
  [70, 64, 7, "coffee"],
  [12, 92, 12, "oil"],
  [94, 8, 10, "oil"],
  [52, 34, 6, "burn"],
  [18, 40, 8, "burn"],
  [80, 96, 9, "dust"],
  [40, 66, 10, "dust"],
];

export default memo(function Workbench() {
  return (
    <div className="workbench" aria-hidden="true">
      <Defs />
      {STAINS.map(([left, top, size, kind], i) => (
        <span
          key={i}
          className={`workbench__stain workbench__stain--${kind}`}
          style={{ left: `${left}%`, top: `${top}%`, "--size": `${size}%` }}
        />
      ))}
      <Ruler />
      <Hammer />
      <Wrench />
      <Pencil />
      <Compass />
      {NAILS.map(([left, top, width, rotate], i) => (
        <Nail key={i} style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, rotate: `${rotate}deg` }} />
      ))}
    </div>
  );
});
