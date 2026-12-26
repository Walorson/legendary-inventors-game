import { useEffect, useRef } from "react";
import { EMOTES, emoteOf, isEmoteKey } from "../data/emotes";
import { quality } from "../images";
import { t } from "../i18n";
import "./Emotes.css";

/* Emotki: koło zębate do wyboru, przycisk w panelu gracza i emotka pokazana przy graczu. */

// Koło zębate o pięciu zębach (środek w 0,0); pierwszy ząb u góry
const TEETH = 5;
const BODY = 170;
const TIP = 204;
const GEAR = (() => {
  const at = (radius, degrees) => {
    const angle = ((degrees - 90) * Math.PI) / 180;
    return `${(Math.cos(angle) * radius).toFixed(1)} ${(Math.sin(angle) * radius).toFixed(1)}`;
  };
  const step = 360 / TEETH;
  const parts = Array.from({ length: TEETH }, (_, i) => {
    const middle = i * step;
    // ząb: szeroki u podstawy, węższy na końcu; dalej łuk do następnego zęba
    return [
      `${i === 0 ? "M" : "L"}${at(BODY, middle - 15)}`,
      `L${at(TIP, middle - 9)}`,
      `A${TIP} ${TIP} 0 0 1 ${at(TIP, middle + 9)}`,
      `L${at(BODY, middle + 15)}`,
      `A${BODY} ${BODY} 0 0 1 ${at(BODY, middle + step - 15)}`,
    ].join("");
  });
  return `${parts.join("")}Z`;
})();

// Przycisk w rogu panelu gracza. wait: ms przerwy po ostatniej emotce (0: można wysłać następną)
export function EmoteButton({ wait, onOpen }) {
  return (
    <button
      type="button"
      className="emote-button"
      aria-label={t("Emotki (klawisz E)")}
      title={t("Emotki (E)")}
      aria-haspopup="dialog"
      disabled={wait > 0}
      style={{ "--wait": `${wait}ms` }}
      onClick={onOpen}
    >
      <svg viewBox="-210 -210 420 420" aria-hidden="true">
        <path className="emote-button__gear" d={GEAR} />
        <circle className="emote-button__face" r="112" />
        <circle className="emote-button__ink" cx="-40" cy="-28" r="16" />
        <circle className="emote-button__ink" cx="40" cy="-28" r="16" />
        <path className="emote-button__smile" d="M-58 24A62 62 0 0 0 58 24" />
        {wait > 0 && <circle className="emote-button__wait" r="185" pathLength="1" />}
      </svg>
    </button>
  );
}

// Koło emotek na środku ekranu. Zamyka je środek koła, kliknięcie obok, Escape albo E.
export function EmoteWheel({ color, onPick, onClose }) {
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === "Escape" || isEmoteKey(event)) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="emote-wheel"
      data-overlay
      style={{ "--player": color }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="emote-wheel__gear" role="dialog" aria-modal="true" aria-label={t("Wybierz emotkę")}>
        <svg className="emote-wheel__drawing" viewBox="-210 -210 420 420" aria-hidden="true">
          <defs>
            <radialGradient id="emote-brass" cx="38%" cy="30%" r="80%">
              <stop offset="0" stopColor="#f3d08a" />
              <stop offset="0.45" stopColor="#c2893a" />
              <stop offset="1" stopColor="#6d4317" />
            </radialGradient>
          </defs>
          <path className="emote-wheel__body" d={GEAR} />
          <circle className="emote-wheel__plate" r="158" />
          {/* przegrody między polami */}
          {[45, 135, 225, 315].map((angle) => (
            <path
              className="emote-wheel__spoke"
              key={angle}
              d="M76 0H157"
              transform={`rotate(${angle})`}
            />
          ))}
        </svg>

        {EMOTES.map((emote, i) => (
          <button
            type="button"
            key={emote.id}
            className="emote-wheel__field"
            data-side={["top", "right", "bottom", "left"][i]}
            aria-label={emote.label}
            title={emote.label}
            onClick={() => onPick(emote.id)}
          >
            <span className="emote-wheel__disc">
              <img src={quality(emote.image)} alt="" draggable={false} />
            </span>
          </button>
        ))}

        <button
          type="button"
          className="emote-wheel__close"
          aria-label={t("Zamknij")}
          title={t("Zamknij")}
          ref={closeRef}
          onClick={onClose}
        >
          <svg viewBox="-50 -50 100 100" aria-hidden="true">
            <circle r="34" />
            <path d="M-14 -14L14 14M14 -14L-14 14" />
          </svg>
        </button>
      </div>
    </div>
  );
}

// Pokazane emotki: { id, emote, x, y, side, name, color }; x, y to środek na ekranie,
// side: z której strony emotki jest panel gracza ("left" | "right")
export function EmoteLayer({ shown, onDone }) {
  return (
    <div className="emote-layer" data-overlay>
      {shown.map(({ id, emote, x, y, side, name, color }) => (
        <div
          className={`emote-layer__emote emote-layer__emote--${side}`}
          key={id}
          role="status"
          style={{ left: x, top: y, "--player": color }}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) onDone(id);
          }}
        >
          <img
            className={`emote-layer__image emote-layer__image--${emote}`}
            src={quality(emoteOf(emote).image)}
            alt={`${name}: ${emoteOf(emote).label}`}
            draggable={false}
          />
        </div>
      ))}
    </div>
  );
}
