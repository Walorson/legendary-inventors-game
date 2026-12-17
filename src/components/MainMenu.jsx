import { useEffect, useRef, useState } from "react";
import "./MainMenu.css";

/* ---------- Do uzupełnienia ---------- */

const GAME_TITLE = "Wynalazcy";

const AUTHORS = ["Imię i nazwisko"];

// Zjawy losują się z tej listy, możesz dopisać kolejne zdjęcia
const INVENTOR_IMAGES = [
  "https://upload.wikimedia.org/wikipedia/commons/d/d4/N.Tesla.JPG",
];

/* ---------- Ustawienia efektu glitch (w milisekundach) ---------- */

const GLITCH_MIN_DELAY = 5000;
const GLITCH_MAX_DELAY = 11000;
const GLITCH_DURATION = 620; // tyle samo co --glitch-time w MainMenu.css
const EXIT_DURATION = 450; // tyle samo co --exit-time w MainMenu.css

const GHOST_POSITIONS = ["left", "center", "right"];
const GLITCH_STORAGE_KEY = "menu-glitch";

const randomItem = (list) => list[Math.floor(Math.random() * list.length)];

function readGlitchSetting() {
  try {
    const saved = localStorage.getItem(GLITCH_STORAGE_KEY);
    if (saved !== null) return saved === "on";
  } catch {
    // brak dostępu do localStorage: zostaje ustawienie domyślne
  }
  // Domyślnie wyłączone u osób, które ograniczyły animacje w systemie
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Co kilka sekund zwraca na chwilę { image, position }, a poza tym null
function useGlitch(enabled) {
  const [glitch, setGlitch] = useState(null);
  const loadedImages = useRef([]);

  // Wczytaj zdjęcia wcześniej, żeby zjawa pojawiała się od razu
  useEffect(() => {
    INVENTOR_IMAGES.forEach((src) => {
      const img = new Image();
      img.onload = () => {
        if (!loadedImages.current.includes(src)) loadedImages.current.push(src);
      };
      img.src = src;
    });
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    let timer;

    const schedule = () => {
      const delay =
        GLITCH_MIN_DELAY + Math.random() * (GLITCH_MAX_DELAY - GLITCH_MIN_DELAY);
      timer = setTimeout(() => {
        // Nie strasz, gdy karta przeglądarki jest w tle
        if (!document.hidden) {
          setGlitch({
            image: randomItem(loadedImages.current),
            position: randomItem(GHOST_POSITIONS),
          });
        }
        timer = setTimeout(() => {
          setGlitch(null);
          schedule();
        }, GLITCH_DURATION);
      }, delay);
    };

    schedule();
    return () => {
      clearTimeout(timer);
      setGlitch(null);
    };
  }, [enabled]);

  return glitch;
}

/* ---------- Części menu ---------- */

function Title({ text }) {
  return (
    <h1 className="main-menu__title" data-text={text} aria-label={text}>
      {[...text].map((letter, i) => (
        <span
          className="main-menu__letter"
          style={{ "--i": i }}
          aria-hidden="true"
          key={i}
        >
          {letter === " " ? "\u00A0" : letter}
        </span>
      ))}
    </h1>
  );
}

function MenuButton({ primary = false, children, ...props }) {
  return (
    <button
      type="button"
      className={`main-menu__button ${primary ? "main-menu__button--primary" : ""}`}
      {...props}
    >
      {children}
    </button>
  );
}

/* ---------- Menu główne ---------- */

export default function MainMenu({ onPlay }) {
  const [view, setView] = useState("main"); // "main" | "options" | "authors"
  const [glitchEnabled, setGlitchEnabled] = useState(readGlitchSetting);
  const [isLeaving, setIsLeaving] = useState(false);
  const glitch = useGlitch(glitchEnabled && !isLeaving);

  // Po kliknięciu "Graj" menu gaśnie, a potem włącza się gra
  useEffect(() => {
    if (!isLeaving) return undefined;
    const timer = setTimeout(onPlay, EXIT_DURATION);
    return () => clearTimeout(timer);
  }, [isLeaving, onPlay]);

  const toggleGlitch = () => {
    const next = !glitchEnabled;
    setGlitchEnabled(next);
    try {
      localStorage.setItem(GLITCH_STORAGE_KEY, next ? "on" : "off");
    } catch {
      // ustawienie zadziała do odświeżenia strony
    }
  };

  return (
    <div
      className={[
        "main-menu",
        glitch && "main-menu--glitch",
        isLeaving && "main-menu--leaving",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="main-menu__gears" aria-hidden="true">
        <span className="main-menu__gear main-menu__gear--left" />
        <span className="main-menu__gear main-menu__gear--right" />
        <span className="main-menu__gear main-menu__gear--center" />
      </div>

      <Title text={GAME_TITLE} />

      <main className="main-menu__panel">
        {view === "main" && (
          <nav className="main-menu__view" aria-label="Menu główne">
            <MenuButton
              primary
              disabled={isLeaving}
              onClick={() => setIsLeaving(true)}
            >
              Graj
            </MenuButton>
            <MenuButton onClick={() => setView("options")}>Opcje</MenuButton>
            <MenuButton onClick={() => setView("authors")}>Autorzy</MenuButton>
          </nav>
        )}

        {view === "options" && (
          <section className="main-menu__view">
            <h2 className="main-menu__heading">Opcje</h2>
            <button
              type="button"
              role="switch"
              aria-checked={glitchEnabled}
              className="main-menu__switch"
              onClick={toggleGlitch}
            >
              Glitch i zjawy
            </button>
            <MenuButton autoFocus onClick={() => setView("main")}>
              Wróć
            </MenuButton>
          </section>
        )}

        {view === "authors" && (
          <section className="main-menu__view">
            <h2 className="main-menu__heading">Autorzy</h2>
            <ul className="main-menu__authors">
              {AUTHORS.map((author) => (
                <li key={author}>{author}</li>
              ))}
            </ul>
            <MenuButton autoFocus onClick={() => setView("main")}>
              Wróć
            </MenuButton>
          </section>
        )}
      </main>

      {glitch?.image && (
        <div
          className={`main-menu__ghost main-menu__ghost--${glitch.position}`}
          aria-hidden="true"
        >
          <img src={glitch.image} alt="" />
        </div>
      )}
    </div>
  );
}
