import { useEffect, useRef, useState } from "react";
import background from "../assets/menu/menu-background.jpg";
import { quality } from "../images";
import { SCREAMS, playEffect, prepareEffect } from "../sounds";
import Jumpscare from "./Jumpscare";
import { t } from "../i18n";
import "./SplashScreen.css";

/* Ekran przed menu głównym: przyciemniony obraz z menu, tytuł i "Kliknij, aby wejść do gry".
   Przeglądarki nie pozwalają grać dźwięku przed pierwszym kliknięciem albo klawiszem,
   więc dopiero to kliknięcie wpuszcza do menu, a muzyka i dźwięki menu działają od razu.
   Bardzo rzadko (SCARE_CHANCE) między kliknięciem a menu wyskakuje losowa twarz
   z losowym krzykiem (Jumpscare). */

const SCARE_CHANCE = 0.01; // szansa na jumpscare przy wejściu do gry (1 = zawsze)
const SCARE = 2400; // ms, cały jumpscare razem z glitchem; tyle samo trwa krzyk
const SOUND_WAIT = 250; // ms, najdłużej tyle skok czeka, aż krzyk zacznie grać
const FADE_OUT = 600; // ms, tyle samo co splash-out w SplashScreen.css

// Przy ograniczonych animacjach jumpscare'u nie ma nigdy, ekran tylko łagodnie gaśnie
const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function SplashScreen({ title, onEnter }) {
  const [leaving, setLeaving] = useState(null); // null | "scare" | "fade"
  const leavingRef = useRef(false);

  // o jumpscarze decyduje los już na starcie: bez niego nie wczytują się ani twarze, ani krzyki
  const [scary] = useState(() => Math.random() < SCARE_CHANCE && !prefersReducedMotion());

  // krzyk wylosowany i wczytany od razu, żeby po kliknięciu ruszył bez opóźnienia
  const [scream] = useState(() => SCREAMS[Math.floor(Math.random() * SCREAMS.length)]);
  const screamAudio = useRef(null);
  useEffect(() => {
    if (scary) screamAudio.current = prepareEffect(scream);
  }, [scary, scream]);

  // twarz skacze w chwili, gdy krzyk naprawdę zaczyna grać
  const startScare = () => {
    let started = false;
    const leap = () => {
      if (started) return;
      started = true;
      setLeaving("scare");
      setTimeout(onEnter, SCARE);
    };
    const audio = playEffect(scream, {
      audio: screamAudio.current,
      maxDuration: SCARE,
      fade: 250,
    });
    if (!audio) {
      leap();
      return;
    }
    audio.addEventListener("playing", leap, { once: true });
    setTimeout(leap, SOUND_WAIT);
  };

  const enter = () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    if (scary) {
      startScare();
      return;
    }
    setLeaving("fade");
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
      className={`splash ${leaving ? `splash--${leaving}` : ""}`}
      style={{ "--bg": `url(${quality(background)})` }}
      onClick={enter}
      role="button"
      tabIndex={0}
      aria-label={`${title}. ${t("Kliknij, aby wejść do gry")}`}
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
        <p className="splash__hint">{t("Kliknij, aby wejść do gry")}</p>
      </div>
      {scary && <Jumpscare playing={leaving === "scare"} duration={SCARE} />}
    </div>
  );
}
