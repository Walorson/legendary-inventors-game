import { useState } from "react";
import { HintBubble } from "./ChainHint";
import { professionOf } from "../data/professions";
import { t } from "../i18n";
import "./ProfessionBadge.css";

/* Profesja gracza: mały certyfikat w jego panelu i odznaka na karcie pozostałych graczy.
   Pytajnik: najechanie mówi w skrócie, co ona daje, a kliknięcie otwiera zasady (ProfessionDialog) */

// Znak profesji na medalu (środek w 0,0, promień ok. 26)
const SIGNS = {
  // laur i gwiazda
  nobel: (
    <>
      <path d="M0-17 5-5.5 17-4.5 8 4 10.5 16 0 10-10.5 16-8 4-17-4.5-5-5.5z" fill="currentColor" stroke="none" />
      <path d="M-13 21C-25 12-27-3-20-16M13 21C25 12 27-3 20-16" />
    </>
  ),
  // dokument spięty łańcuchem
  archivist: (
    <>
      <path d="M-13-22H6l9 9v35h-28z" />
      <path d="M-7-10H3M-7-3H8" />
      <rect x="-12" y="5" width="13" height="9" rx="4.5" />
      <rect x="-1" y="5" width="13" height="9" rx="4.5" />
    </>
  ),
  // atom
  scientist: (
    <>
      <circle r="4.5" fill="currentColor" stroke="none" />
      <ellipse rx="23" ry="8.5" />
      <ellipse rx="23" ry="8.5" transform="rotate(60)" />
      <ellipse rx="23" ry="8.5" transform="rotate(120)" />
    </>
  ),
  // księżyc i moneta na kredyt
  credit: (
    <>
      <path d="M4-22A20 20 0 1 0 19 13 17 17 0 0 1 4-22z" fill="currentColor" stroke="none" />
      <circle cx="13" cy="-8" r="9" />
      <path d="M10-11.5h6l-6 7h6" />
    </>
  ),
  // udziały w kole
  shareholder: (
    <>
      <path d="M-3-20A20 20 0 1 0 17 3H-3z" fill="currentColor" stroke="none" />
      <path d="M4-22A18 18 0 0 1 22-4H4z" />
    </>
  ),
};

export function ProfessionEmblem({ id }) {
  return (
    <svg className="profession-emblem" data-profession={id} viewBox="-50 -50 100 100" aria-hidden="true">
      <path className="profession-emblem__ribbon" d="M-20 22-30 49-18 43-10 50 0 26 10 50 18 43 30 49 20 22z" />
      <circle className="profession-emblem__rim" r="40" />
      <circle className="profession-emblem__face" r="33" />
      <g className="profession-emblem__sign">{SIGNS[id]}</g>
    </svg>
  );
}

// small: sama odznaka z nazwą, na kartę innego gracza
export default function ProfessionBadge({ player, small = false, onOpen }) {
  const { id, name, about } = professionOf(player.profession);
  const [hovered, setHovered] = useState(null); // przycisk, nad którym jest dymek
  const showHint = (event) => setHovered(event.currentTarget);
  const hideHint = () => setHovered(null);
  // fokus po kliknięciu (i powrót z okna z zasadami) nie pokazuje dymka, tylko ten z klawiatury
  const showOnFocus = (event) => {
    if (event.currentTarget.matches(":focus-visible")) showHint(event);
  };
  return (
    <>
      <button
        type="button"
        className={`profession-badge ${small ? "profession-badge--small" : ""}`}
        data-profession={id}
        aria-label={`${player.name}: ${t("Profesja")}, ${name}. ${about}`}
        onPointerEnter={showHint}
        onPointerLeave={hideHint}
        onFocus={showOnFocus}
        onBlur={hideHint}
        onClick={() => {
          hideHint();
          onOpen(player.id);
        }}
      >
        <ProfessionEmblem id={id} />
        <span className="profession-badge__text">
          {!small && <span className="profession-badge__kicker">{t("Profesja")}</span>}
          <span className="profession-badge__name">{name}</span>
        </span>
        <span className="profession-badge__hint" aria-hidden="true">
          ?
        </span>
      </button>
      {hovered && (
        <HintBubble element={hovered}>
          <strong>{name}</strong>
          <br />
          {about}
        </HintBubble>
      )}
    </>
  );
}
