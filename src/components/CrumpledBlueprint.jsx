// Ikona pomiętego projektu: odrzucona karta wynalazku w "Ostatnich odrzuconych elementach"
import { t } from "../i18n";

export default function CrumpledBlueprint({ title }) {
  const label = t("Odrzucony projekt: {title}", { title });
  return (
    <svg
      className="crumpled-blueprint"
      viewBox="0 0 64 64"
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <defs>
        <radialGradient id="blueprint-paper" cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor="#4f8fd6" />
          <stop offset="0.6" stopColor="#2c63a8" />
          <stop offset="1" stopColor="#173a6b" />
        </radialGradient>
        <clipPath id="blueprint-ball">
          <path d="M14 18 L24 8 L36 11 L47 7 L56 19 L53 31 L58 42 L48 53 L36 51 L25 58 L13 49 L15 38 L7 29 Z" />
        </clipPath>
      </defs>

      <path
        d="M14 18 L24 8 L36 11 L47 7 L56 19 L53 31 L58 42 L48 53 L36 51 L25 58 L13 49 L15 38 L7 29 Z"
        fill="url(#blueprint-paper)"
        stroke="#0f2a50"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      <g clipPath="url(#blueprint-ball)">
        {/* siatka projektu, pognieciona */}
        <g stroke="#cfe3ff" strokeWidth="0.8" opacity="0.45" fill="none">
          <path d="M6 20 L20 22 L33 19 L46 23 L60 20" />
          <path d="M6 32 L19 34 L31 30 L45 34 L60 31" />
          <path d="M6 44 L18 42 L32 46 L46 43 L60 46" />
          <path d="M20 4 L22 18 L19 33 L22 47 L20 60" />
          <path d="M34 4 L32 19 L35 32 L32 46 L34 60" />
          <path d="M46 4 L48 20 L45 33 L48 45 L46 60" />
        </g>
        {/* fragment rysunku technicznego */}
        <g stroke="#ffffff" strokeWidth="1.3" opacity="0.8" fill="none">
          <circle cx="30" cy="31" r="8" />
          <path d="M22 31 L38 31 M30 23 L30 39" />
        </g>
        {/* zagięcia: jasne grzbiety i ciemne doliny */}
        <g strokeWidth="1.6" fill="none">
          <path d="M24 8 L28 26 L15 38" stroke="#0f2a50" opacity="0.55" />
          <path d="M47 7 L40 25 L53 31" stroke="#a9ccff" opacity="0.6" />
          <path d="M28 26 L40 25 L36 51" stroke="#0f2a50" opacity="0.45" />
          <path d="M40 25 L58 42" stroke="#0f2a50" opacity="0.35" />
          <path d="M28 26 L13 49" stroke="#a9ccff" opacity="0.35" />
        </g>
      </g>
    </svg>
  );
}
