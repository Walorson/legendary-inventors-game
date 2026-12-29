import { useEffect, useRef } from "react";
import { EMOTES, emoteOf, isEmoteKey } from "../data/emotes";
import { quality } from "../images";
import { t } from "../i18n";
import "./Emotes.css";

/* Emotki: koło zębate do wyboru, przycisk w panelu gracza i emotka pokazana przy graczu. */

// Koło zębate (środek w 0,0): na każdą emotkę jeden ząb i jedno pole, pierwsze u góry
const TEETH = EMOTES.length;
const STEP = 360 / TEETH; // stopnie na jedno pole
const BODY = 170;
const TIP = 204;
const GEAR = (() => {
  const at = (radius, degrees) => {
    const angle = ((degrees - 90) * Math.PI) / 180;
    return `${(Math.cos(angle) * radius).toFixed(1)} ${(Math.sin(angle) * radius).toFixed(1)}`;
  };
  const parts = Array.from({ length: TEETH }, (_, i) => {
    const middle = i * STEP;
    // ząb: szeroki u podstawy, węższy na końcu; dalej łuk do następnego zęba
    return [
      `${i === 0 ? "M" : "L"}${at(BODY, middle - 15)}`,
      `L${at(TIP, middle - 9)}`,
      `A${TIP} ${TIP} 0 0 1 ${at(TIP, middle + 9)}`,
      `L${at(BODY, middle + 15)}`,
      `A${BODY} ${BODY} 0 0 1 ${at(BODY, middle + STEP - 15)}`,
    ].join("");
  });
  return `${parts.join("")}Z`;
})();

// Punkt tarczy w procentach pola: radius od środka, kąt od góry zgodnie z zegarem
const onPlate = (radius, degrees) => {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return [50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius].map((value) => `${value.toFixed(2)}%`);
};
// Pole nr i: wycinek tarczy (sięga za jej brzeg, resztę ucina zaokrąglenie) i miejsce emotki
const fieldStyle = (i) => {
  const edge = (side) => onPlate(75, (i + side / 2) * STEP).join(" ");
  const [x, y] = onPlate(36, i * STEP);
  return { "--x": x, "--y": y, clipPath: `polygon(50% 50%, ${edge(-1)}, ${edge(1)})` };
};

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
      style={{ "--wait": `${wait}ms`, "--tooth": `${STEP}deg` }}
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
      style={{ "--player": color, "--tooth": `${STEP}deg` }}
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
          {EMOTES.map(({ id }, i) => (
            <path
              className="emote-wheel__spoke"
              key={id}
              d="M76 0H157"
              transform={`rotate(${(i + 0.5) * STEP - 90})`}
            />
          ))}
        </svg>

        {EMOTES.map((emote, i) => (
          <button
            type="button"
            key={emote.id}
            className="emote-wheel__field"
            style={fieldStyle(i)}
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
