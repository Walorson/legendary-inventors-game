import { useEffect, useRef, useState } from "react";
import background from "../assets/menu/menu-background.jpg";
import { quality } from "../images";
import "./SplashScreen.css";

/* Ekran przed menu głównym: przyciemniony obraz z menu, tytuł i "Kliknij, aby wejść do gry".
   Przeglądarki nie pozwalają grać dźwięku przed pierwszym kliknięciem albo klawiszem,
   więc dopiero to kliknięcie wpuszcza do menu, a muzyka i dźwięki menu działają od razu. */

const FADE_OUT = 600; // ms, tyle samo co splash-out w SplashScreen.css

export default function SplashScreen({ title, onEnter }) {
  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);

  const enter = () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    setTimeout(onEnter, FADE_OUT);
  };

  // dowolny klawisz też wpuszcza (to też odblokowuje dźwięk)
  useEffect(() => {
    const onKey = (event) => {
      if (event.repeat || ["Shift", "Control", "Alt", "Meta", "Tab"].includes(event.key)) return;
      enter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div
      className={`splash ${leaving ? "splash--leaving" : ""}`}
      style={{ "--bg": `url(${quality(background)})` }}
      onClick={enter}
      role="button"
      tabIndex={0}
      aria-label={`${title}. Kliknij, aby wejść do gry`}
    >
      <div className="splash__content">
        <h1 className="splash__title" aria-label={title}>
          {/* każde słowo w osobnej linii, jak w menu */}
          {title.split(" ").map((word) => (
            <span key={word} aria-hidden="true">
              {word}
            </span>
          ))}
        </h1>
        <p className="splash__hint">Kliknij, aby wejść do gry</p>
      </div>
    </div>
  );
}
