import { useEffect, useRef, useState } from "react";
import "./MainMenu.css";

import background from "../assets/menu/menu-background.jpg";
import backgroundScary from "../assets/menu/menu-background-scary.jpg";
import backgroundScary2 from "../assets/menu/menu-background-scary2.jpg";
import menuMusic from "../assets/menu/menu-music.mp3";
import { FONT_SIZES, GRAPHICS, setSetting, useSettings, volumeFactor } from "../settings";
import { quality } from "../images";
import SettingsPreview from "./SettingsPreview";
import LocalGameSetup from "./LocalGameSetup";
import { Choice, MenuButton } from "./MenuControls";
import { SOUNDS, playEffect } from "../sounds";

/* ---------- Do uzupełnienia ---------- */

const GAME_TITLE = "Legendarni Wynalazcy";

const AUTHORS = ["Mateusz Gniadek", "Szymon Gniadek"];

/* ---------- Ustawienia (w milisekundach) ---------- */

// Drobny glitch co kilka sekund, a co któryś raz straszny wariant obrazu
const GLITCH_MIN_DELAY = 2500;
const GLITCH_MAX_DELAY = 6000;
const MINOR_DURATION = 380; // tyle samo co --minor-time w MainMenu.css
const MAJOR_DURATION = 1150; // tyle samo co --major-time w MainMenu.css
const MAJOR_CHANCE = 0.35;

const EXIT_DURATION = 900; // tyle samo co --exit-time w MainMenu.css
const MUSIC_VOLUME = 0.55;

const STORAGE = { glitch: "menu-glitch" };
const DEFAULT_VOLUME = 80;

// Straszne warianty tła; przy dużym glitchu losuje się jeden z nich
const SCARY_BACKGROUNDS = [backgroundScary, backgroundScary2];

// Data i godzina na kamerze zmieniają się co tyle (losowo z przedziału)
const DATE_MIN_DELAY = 2500;
const DATE_MAX_DELAY = 5500;
const SCRAMBLE_STEPS = 9;
const SCRAMBLE_STEP_TIME = 45;

/* ---------- Ustawienia zapisane w przeglądarce ---------- */

function readSetting(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null) return saved === "on";
  } catch {
    // brak dostępu do localStorage: zostaje ustawienie domyślne
  }
  return fallback;
}

function saveSetting(key, value) {
  try {
    localStorage.setItem(key, value ? "on" : "off");
  } catch {
    // ustawienie zadziała do odświeżenia strony
  }
}

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Hooki ---------- */

// null albo { kind: "minor" | "major", scary: numer strasznego wariantu }
function useGlitch(enabled) {
  const [glitch, setGlitch] = useState(null);

  // Wczytaj straszne warianty wcześniej, żeby pojawiały się od razu
  useEffect(() => {
    SCARY_BACKGROUNDS.forEach((src) => {
      new Image().src = src;
    });
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    let timer;
    let count = 0;

    const schedule = () => {
      const delay =
        GLITCH_MIN_DELAY + Math.random() * (GLITCH_MAX_DELAY - GLITCH_MIN_DELAY);
      timer = setTimeout(() => {
        // pierwszy zawsze drobny, potem czasem straszny
        const kind = count > 0 && Math.random() < MAJOR_CHANCE ? "major" : "minor";
        count += 1;
        // nie strasz, gdy karta przeglądarki jest w tle
        if (!document.hidden) {
          setGlitch({ kind, scary: Math.floor(Math.random() * SCARY_BACKGROUNDS.length) });
        }
        timer = setTimeout(
          () => {
            setGlitch(null);
            schedule();
          },
          kind === "major" ? MAJOR_DURATION : MINOR_DURATION
        );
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

// Muzyka w pętli. Przeglądarki nie pozwalają grać przed pierwszym kliknięciem
// albo klawiszem, więc wtedy czeka na pierwszą interakcję.
function useMenuMusic(enabled, fadeOut, volume) {
  const audioRef = useRef(null);

  useEffect(() => {
    const audio = new Audio(menuMusic);
    audio.loop = true;
    audio.volume = MUSIC_VOLUME * volumeFactor();
    audioRef.current = audio;
    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!enabled || fadeOut) {
      if (!fadeOut) audio.pause();
      return undefined;
    }

    const removeListeners = () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
    };
    function start() {
      audio.volume = MUSIC_VOLUME * volumeFactor();
      audio.play().then(removeListeners).catch(() => {
        // jeszcze nie wolno; spróbuje przy następnej interakcji
      });
    }

    start();
    window.addEventListener("pointerdown", start);
    window.addEventListener("keydown", start);
    return removeListeners;
  }, [enabled, fadeOut]);

  // Suwak głośności w opcjach: zmiana słychać od razu
  useEffect(() => {
    if (fadeOut) return;
    // volume (z suwaka) tylko wyzwala efekt; poziom liczy volumeFactor (z bazowym ściszeniem)
    audioRef.current.volume = MUSIC_VOLUME * volumeFactor();
  }, [volume, fadeOut]);

  // Przy wejściu do gry muzyka płynnie cichnie
  useEffect(() => {
    if (!fadeOut) return undefined;
    const audio = audioRef.current;
    const startVolume = audio.volume;
    const startTime = performance.now();
    let frame;
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / EXIT_DURATION);
      audio.volume = startVolume * (1 - progress);
      if (progress < 1) frame = requestAnimationFrame(step);
      else audio.pause();
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [fadeOut]);
}

/* ---------- Efekty obrazu ---------- */

// Szum jak na starej kamerze: mała kanwa z losowymi pikselami, rozciągnięta na ekran
// still: jedna nieruchoma klatka zamiast animacji (niskie ustawienia grafiki)
function Noise({ still }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    const { width, height } = canvas;
    const image = context.createImageData(width, height);
    const pixels = new Uint32Array(image.data.buffer);
    let frame;
    let last = 0;

    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 45 || document.hidden) return; // około 22 klatek na sekundę
      last = now;
      for (let i = 0; i < pixels.length; i++) {
        const v = (Math.random() * 255) | 0;
        pixels[i] = (255 << 24) | (v << 16) | (v << 8) | v;
      }
      context.putImageData(image, 0, 0);
    };

    if (still || prefersReducedMotion()) draw(Infinity);
    else frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [still]);

  return <canvas className="main-menu__noise" ref={canvasRef} width="320" height="180" />;
}

/* ---------- Losowa data i godzina na kamerze ---------- */

const pad = (number, length = 2) => String(number).padStart(length, "0");
const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

// Epoki, z których losuje się rok (ujemny = przed naszą erą)
const YEAR_RANGES = [
  [-40000, -3000], // prehistoria
  [-3000, 476], // starożytność
  [476, 1800], // dawne czasy
  [1800, 1990], // epoka wynalazków
  [1990, 2026], // teraźniejszość
  [2027, 2400], // niedaleka przyszłość
  [2400, 99999], // daleka przyszłość
];

function randomTimestamp() {
  const [from, to] = YEAR_RANGES[randomInt(0, YEAR_RANGES.length - 1)];
  const year = randomInt(from, to) || 1;
  const date = `${pad(randomInt(1, 28))}.${pad(randomInt(1, 12))}.${
    year < 0 ? `${-year} P.N.E.` : pad(year, 4)
  }`;
  const time = `${pad(randomInt(0, 23))}:${pad(randomInt(0, 59))}:${pad(randomInt(0, 59))}`;
  return `${date} ${time}`;
}

// Litery i cyfry podmieniane w trakcie "przeskakiwania" daty
const NOISE_CHARS = "0123456789#%&@$▒░";

function scrambled(target, revealed) {
  return [...target]
    .map((char, i) =>
      i < revealed || char === " " || char === "." || char === ":"
        ? char
        : NOISE_CHARS[randomInt(0, NOISE_CHARS.length - 1)]
    )
    .join("");
}

// Napisy jak na obrazie z kamery. Data i godzina co chwilę przeskakują
// na losowe (od prehistorii po daleką przyszłość), także przy każdym glitchu.
function CameraOverlay({ glitch }) {
  const [stamp, setStamp] = useState(randomTimestamp);
  const [isScrambling, setIsScrambling] = useState(false);
  const scrambleRef = useRef(null);

  // Przeskok: przez chwilę losowe znaki, potem odsłania się nowa data od lewej
  const jump = () => {
    clearInterval(scrambleRef.current);
    const target = randomTimestamp();
    let step = 0;
    setIsScrambling(true);
    scrambleRef.current = setInterval(() => {
      step += 1;
      const revealed = Math.round((step / SCRAMBLE_STEPS) * target.length);
      setStamp(scrambled(target, revealed));
      if (step >= SCRAMBLE_STEPS) {
        clearInterval(scrambleRef.current);
        setStamp(target);
        setIsScrambling(false);
      }
    }, SCRAMBLE_STEP_TIME);
  };
  const jumpRef = useRef(jump);
  useEffect(() => {
    jumpRef.current = jump;
  });

  // Sama z siebie co kilka sekund
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let timer;
    const schedule = () => {
      timer = setTimeout(() => {
        jumpRef.current();
        schedule();
      }, randomInt(DATE_MIN_DELAY, DATE_MAX_DELAY));
    };
    schedule();
    return () => {
      clearTimeout(timer);
      clearInterval(scrambleRef.current);
    };
  }, []);

  // I przy każdym glitchu obrazu
  useEffect(() => {
    if (!glitch) return undefined;
    const timer = setTimeout(() => jumpRef.current(), 0);
    return () => clearTimeout(timer);
  }, [glitch]);

  return (
    <div className="main-menu__osd" aria-hidden="true">
      <span className="main-menu__osd-rec">REC</span>
      <span className="main-menu__osd-cam">CAM 03 · LABORATORIUM</span>
      <span
        className={`main-menu__osd-time ${isScrambling ? "main-menu__osd-time--jump" : ""}`}
      >
        {stamp}
      </span>
    </div>
  );
}

/* ---------- Części menu ---------- */

function Title({ text }) {
  let index = 0;
  return (
    <h1 className="main-menu__title" aria-label={text}>
      {text.split(" ").map((word) => (
        <span className="main-menu__word" data-text={word} aria-hidden="true" key={word}>
          {[...word].map((letter) => (
            <span className="main-menu__letter" style={{ "--i": index++ }} key={index}>
              {letter}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}

function Switch({ checked, onChange, children }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="main-menu__switch"
      onClick={onChange}
    >
      {children}
    </button>
  );
}

// Suwak głośności 0–100%; onCommit: po puszczeniu suwaka (myszką albo klawiszem)
function VolumeSlider({ label, value, onChange, onCommit }) {
  return (
    <label className="main-menu__slider">
      <span className="main-menu__setting-label">
        {label} <output>{value === 0 ? "wyciszone" : `${value}%`}</output>
      </span>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
      />
    </label>
  );
}

/* ---------- Menu główne ---------- */

export default function MainMenu({ onPlay }) {
  const [view, setView] = useState("main"); // "main" | "create" | "local" | "options" | "authors"
  const [glitchEnabled, setGlitchEnabled] = useState(() =>
    readSetting(STORAGE.glitch, !prefersReducedMotion())
  );
  // ustawienia utworzonej gry; gdy już są, menu gaśnie i włącza się gra
  const [setup, setSetup] = useState(null);
  const isLeaving = setup !== null;
  const settings = useSettings();
  // wyciszenie = głośność 0; przycisk w rogu przywraca poprzednią głośność
  const musicEnabled = settings.volume > 0;
  const [lastVolume, setLastVolume] = useState(settings.volume || DEFAULT_VOLUME);

  const glitch = useGlitch(glitchEnabled && !isLeaving);
  useMenuMusic(musicEnabled, isLeaving, settings.volume);

  // Po rozpoczęciu gry obraz i muzyka gasną, a potem włącza się gra
  useEffect(() => {
    if (!setup) return undefined;
    const timer = setTimeout(() => onPlay(setup), EXIT_DURATION);
    return () => clearTimeout(timer);
  }, [setup, onPlay]);

  const toggleGlitch = () => {
    setGlitchEnabled(!glitchEnabled);
    saveSetting(STORAGE.glitch, !glitchEnabled);
  };

  const toggleMusic = () => {
    if (musicEnabled) {
      setLastVolume(settings.volume);
      setSetting("volume", 0);
    } else setSetting("volume", lastVolume || DEFAULT_VOLUME);
  };

  return (
    <div
      className={[
        "main-menu",
        glitch && "main-menu--glitch",
        glitch && `main-menu--glitch-${glitch.kind}`,
        isLeaving && "main-menu--leaving",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        "--bg": `url(${quality(background)})`,
        "--bg-scary": `url(${SCARY_BACKGROUNDS[glitch?.scary ?? 0]})`,
      }}
    >
      {/* obraz: zwykły, straszny (tylko w glitchu) i przesunięte paski zakłóceń */}
      <div className="main-menu__scene" aria-hidden="true">
        <img className="main-menu__bg" src={quality(background)} alt="" />
        <img
          className="main-menu__bg main-menu__bg--scary"
          src={quality(SCARY_BACKGROUNDS[glitch?.scary ?? 0])}
          alt=""
        />
        <span className="main-menu__slice main-menu__slice--red" />
        <span className="main-menu__slice main-menu__slice--cyan" />
        <span className="main-menu__slice main-menu__slice--plain" />
        <span className="main-menu__lightning" />
      </div>

      <Noise still={settings.graphics === "low"} />
      <div className="main-menu__tv" aria-hidden="true" />
      <CameraOverlay glitch={glitch} />

      <div
        className={[
          "main-menu__content",
          view === "options" && "main-menu__content--wide",
          view === "local" && "main-menu__content--wide main-menu__content--setup",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <Title text={GAME_TITLE} />

        <main className="main-menu__panel">
          {view === "main" && (
            <nav className="main-menu__view" aria-label="Menu główne">
              <MenuButton primary onClick={() => setView("create")}>
                Stwórz grę
              </MenuButton>
              <MenuButton onClick={() => setView("options")}>Opcje</MenuButton>
              <MenuButton onClick={() => setView("authors")}>Autorzy</MenuButton>
            </nav>
          )}

          {view === "create" && (
            <section className="main-menu__view">
              <h2 className="main-menu__heading">Stwórz grę</h2>
              <MenuButton primary autoFocus onClick={() => setView("local")}>
                Gra lokalna
              </MenuButton>
              <MenuButton disabled>
                Gra sieciowa <small>wkrótce</small>
              </MenuButton>
              <MenuButton disabled>
                Hotseat <small>wkrótce</small>
              </MenuButton>
              <MenuButton onClick={() => setView("main")}>Wróć</MenuButton>
            </section>
          )}

          {view === "local" && (
            <LocalGameSetup
              disabled={isLeaving}
              onStart={setSetup}
              onBack={() => setView("create")}
            />
          )}

          {view === "options" && (
            <section className="main-menu__view">
              <h2 className="main-menu__heading">Opcje</h2>
              <div className="main-menu__options">
                <VolumeSlider
                  label="Muzyka"
                  value={settings.volume}
                  onChange={(value) => setSetting("volume", value)}
                />
                <VolumeSlider
                  label="Efekty"
                  value={settings.effectsVolume}
                  onChange={(value) => setSetting("effectsVolume", value)}
                  // po puszczeniu suwaka słychać próbkę efektu w nowej głośności
                  onCommit={() => playEffect(SOUNDS.itemGet, { maxDuration: 1200, fade: 500 })}
                />
                <Choice
                  label="Grafika"
                  options={GRAPHICS}
                  value={settings.graphics}
                  onChange={(value) => setSetting("graphics", value)}
                />
                <Choice
                  label="Rozmiar czcionki"
                  options={FONT_SIZES}
                  value={settings.fontSize}
                  onChange={(value) => setSetting("fontSize", value)}
                />
                <Switch checked={glitchEnabled} onChange={toggleGlitch}>
                  Zakłócenia i straszny obraz
                </Switch>
              </div>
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
      </div>

      {/* w opcjach: po prawej podgląd, jak ustawienia wyglądają na elementach gry */}
      {view === "options" && (
        <div className="main-menu__preview">
          <SettingsPreview />
        </div>
      )}

      <button
        type="button"
        className="main-menu__sound"
        aria-pressed={musicEnabled}
        aria-label={musicEnabled ? "Wycisz muzykę" : "Włącz muzykę"}
        title={musicEnabled ? "Wycisz muzykę" : "Włącz muzykę"}
        onClick={toggleMusic}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
          {musicEnabled ? (
            <path
              d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M16 9l5 6M21 9l-5 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>
    </div>
  );
}