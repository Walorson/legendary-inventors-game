import "./MailBird.css";

/* Gołąb pocztowy: mechaniczny ptak w stylu machin Leonarda. Ikona na karcie gracza z drużyny
   i ten sam ptak w locie z przesyłką (MailFx w GameEffects.jsx). Leci w prawo.
   flying: macha skrzydłami, angry: macha nimi wściekle i ma czerwone oko */
export default function MailBird({ flying = false, angry = false, label }) {
  const wing = "M55 52C52 30 36 12 9 6c5 8 5 12 3 18 7 1 9 4 11 10 7 0 10 4 11 10 6 0 9 4 21 8z";
  return (
    <svg
      className={["mail-bird", flying && "mail-bird--flying", angry && "mail-bird--angry"].filter(Boolean).join(" ")}
      viewBox="0 0 100 100"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : "true"}
    >
      <g stroke="#2a1608" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
        {/* dalsze skrzydło, w cieniu */}
        <g className="mail-bird__wing">
          <path d={wing} transform="translate(13 -1)" fill="#a07a45" />
        </g>
        {/* płócienny ogon na listwach */}
        <path d="M28 58 5 45l5 12-7 7 8 4-2 9 21-8z" fill="#e3c48c" />
        <path d="M28 60 10 57M28 62 11 68" stroke="#7a4a22" strokeWidth="2" />
        {/* nóżki */}
        <path d="M48 78v9l-5 3M48 87l5 3M59 77v9l-5 3M59 86l5 3" fill="none" stroke="#8b9aa3" strokeWidth="3" />
        {/* dziób i mosiężny kadłub z blach */}
        <path d="M87 43 99 50 86 54z" fill="#b9c8cf" />
        <path d="M24 60C34 46 52 48 63 45c3-14 26-13 26 3 0 8-6 11-9 15-5 14-19 19-33 16-11-2-19-9-23-19z" fill="#d99a3c" />
        <path d="M33 54c10-5 22-3 32-7 2-8 8-11 14-9" fill="none" stroke="#ffe3a0" strokeWidth="3" />
        <path d="M65 46c-3 8 1 15 12 21M36 55c-3 7 0 15 7 21" fill="none" stroke="#7a4818" strokeWidth="2" />
        {/* zębatka napędu w boku */}
        <circle cx="54" cy="64" r="8.5" fill="none" stroke="#6b3d14" strokeWidth="4" strokeDasharray="3.34 3.34" strokeLinecap="butt" />
        <circle className="mail-bird__gear" cx="54" cy="64" r="6.5" fill="#e8b04e" stroke="#6b3d14" strokeWidth="2" />
        <circle cx="54" cy="64" r="1.8" fill="#2a1608" stroke="none" />
        {/* gogle */}
        <path d="M64 45 72 45" stroke="#3a2114" strokeWidth="4" />
        <circle cx="78" cy="45" r="6" fill={angry ? "#ff4a2e" : "#5fd0cf"} stroke="#7a4818" strokeWidth="3.5" />
        <path d="M75.5 43.5q1.5-2 3.5-1.5" fill="none" stroke="#fff" strokeWidth="1.8" />
        {angry && <path d="M69 36 86 42" stroke="#3a1206" strokeWidth="4" />}
        {/* bliższe skrzydło: płótno na drewnianych żebrach */}
        <g className="mail-bird__wing mail-bird__wing--near">
          <path d={wing} fill="#f0d9a6" />
          <path d="M55 52 9 6M55 52 12 24M55 52 23 34M55 52 34 44" fill="none" stroke="#7a4a22" />
          <circle cx="54" cy="51" r="4" fill="#e8b04e" />
        </g>
      </g>
      <g fill="#6b3d14">
        <circle cx="34" cy="64" r="1.5" />
        <circle cx="41" cy="72" r="1.5" />
        <circle cx="69" cy="66" r="1.5" />
      </g>
    </svg>
  );
}
