import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import "./MainMenu.css";

import background from "../assets/menu/menu-background.webp";
import backgroundScary from "../assets/menu/menu-background-scary.webp";
import backgroundScary2 from "../assets/menu/menu-background-scary2.webp";
import menuMusic from "../assets/menu/menu-music.m4a";
import { useSettings, volumeFactor } from "../settings";
import { quality } from "../images";
import OptionsScreen from "./OptionsScreen";
import LocalGameSetup from "./LocalGameSetup";
import OnlineLobby from "./OnlineLobby";
import RoomList, { HostForm } from "./OnlineRooms";
import PenaltyBar from "./PenaltyBar";
import ReturnToGame from "./ReturnToGame";
import { InviteCard } from "./Invites";
import { connect, forgetKick, useOnline } from "../net/connection";
import Biographies from "./Biographies";
import Changelog from "./Changelog";
import { VERSION } from "../version";
import { MenuButton } from "./MenuControls";
import { isTutorialDone } from "../tutorialProgress";
import { t } from "../i18n";
import { reducedMotion } from "../utilities/reducedMotion";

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

// Szum jak na starej kamerze: mała kanwa z losowymi pikselami, rozciągnięta na dwa ekrany wzdłuż
// i wszerz. Piksele losują się raz, a obraz skacze między przypadkowymi fragmentami kanwy.
// still: jedna nieruchoma klatka zamiast animacji (niskie ustawienia grafiki)
const NOISE_FRAME = 45; // ms, około 22 klatek na sekundę
const NOISE_FRAMES = 24; // po tylu skokach w kółko od nowa

function Noise({ still }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    const image = context.createImageData(canvas.width, canvas.height);
    const pixels = new Uint32Array(image.data.buffer);
    for (let i = 0; i < pixels.length; i++) {
      const v = (Math.random() * 255) | 0;
      pixels[i] = (255 << 24) | (v << 16) | (v << 8) | v;
    }
    context.putImageData(image, 0, 0);
  }, []);

  useEffect(() => {
    if (still || reducedMotion()) return undefined;
    const frames = Array.from({ length: NOISE_FRAMES + 1 }, () => ({
      transform: `translate(${-50 * Math.random()}%, ${-50 * Math.random()}%)`,
      easing: "steps(1)",
    }));
    const animation = canvasRef.current.animate(frames, { duration: NOISE_FRAMES * NOISE_FRAME, iterations: Infinity });
    return () => animation.cancel();
  }, [still]);

  return <canvas className="main-menu__noise" ref={canvasRef} width="640" height="360" />;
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
    year < 0 ? `${-year} ${t("P.N.E.")}` : pad(year, 4)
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

// Data jak na obrazie z kamery. Razem z godziną co chwilę przeskakują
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
    if (reducedMotion()) return undefined;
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
            <span className="main-menu__letter" data-letter={letter} style={{ "--i": index++ }} key={index}>
              {letter}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}

/* ---------- Menu główne ---------- */

// startView: widok na początek ("online" po powrocie z gry sieciowej)
export default function MainMenu({ startView = "main", onPlay }) {
  // "main" | "create" | "local" | "online" | "bios" | "options" | "changes" | "authors"
  const [view, setView] = useState(startView);
  // gra sieciowa: lista pokoi, panel hostowania albo pokój, w którym jestem
  const connection = useOnline();
  const [hosting, setHosting] = useState(false);
  let onlineView = null;
  if (view === "online") onlineView = connection.room ? "lobby" : hosting ? "host" : "rooms";
  const enterOnline = () => {
    connect();
    setHosting(false);
    setView("online");
  };
  const leaveOnline = () => {
    forgetKick();
    setView("create");
  };
  // Połączenie jest od wejścia do menu: inni widzą, że jestem, i mogą mnie zaprosić,
  // a ja wiem, czy czeka na mnie niedokończona gra
  useEffect(() => {
    connect();
  }, []);
  const [glitchEnabled, setGlitchEnabled] = useState(() =>
    readSetting(STORAGE.glitch, !reducedMotion())
  );
  // ustawienia utworzonej gry; gdy już są, menu gaśnie i włącza się gra
  const [localSetup, setSetup] = useState(null);
  // w sieci grę zaczyna serwer
  const setup = localSetup ?? (connection.game && { network: connection.game });
  const isLeaving = setup !== null;
  // widoki na cały ekran, zamiast tytułu i panelu
  const isFullScreen = ["bios", "options", "changes"].includes(view);
  const settings = useSettings();

  const glitch = useGlitch(glitchEnabled && !isLeaving);
  useMenuMusic(settings.volume > 0, isLeaving, settings.volume);

  // Po rozpoczęciu gry obraz i muzyka gasną, a potem włącza się gra
  const play = useEffectEvent(() => onPlay(setup));
  useEffect(() => {
    if (!isLeaving) return undefined;
    const timer = setTimeout(play, EXIT_DURATION);
    return () => clearTimeout(timer);
  }, [isLeaving]);

  const backToMain = useCallback(() => setView("main"), []);
  const changeGlitch = (enabled) => {
    setGlitchEnabled(enabled);
    saveSetting(STORAGE.glitch, enabled);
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
      <span className="main-menu__version">release {VERSION}</span>

      {/* życiorysy i opcje zajmują cały ekran zamiast tytułu i panelu */}
      {view === "bios" && <Biographies onBack={() => setView("main")} />}

      {view === "changes" && <Changelog onBack={backToMain} />}

      {view === "options" && (
        <OptionsScreen
          glitch={glitchEnabled}
          defaultGlitch={!reducedMotion()}
          onGlitchChange={changeGlitch}
          onBack={() => setView("main")}
        />
      )}

      <div
        hidden={isFullScreen}
        className={[
          "main-menu__content",
          (view === "local" || onlineView === "lobby") &&
            "main-menu__content--wide main-menu__content--setup",
          onlineView === "lobby" && "main-menu__content--lobby",
          onlineView === "rooms" && "main-menu__content--wide main-menu__content--rooms",
          onlineView === "host" && "main-menu__content--wide main-menu__content--host",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <Title text={GAME_TITLE} />

        <main className="main-menu__panel">
          {view === "main" && (
            <nav className="main-menu__view" aria-label={t("Menu główne")}>
              <MenuButton primary onClick={() => setView("create")}>
                {t("Graj")}
              </MenuButton>
              <MenuButton disabled={isLeaving} onClick={() => setSetup({ tutorial: true })}>
                {t("Tutorial")}
                {isTutorialDone() && (
                  <span className="main-menu__done" title={t("Tutorial ukończony, możesz go powtórzyć")}>
                    {t("ukończony")}
                  </span>
                )}
              </MenuButton>
              <MenuButton onClick={() => setView("bios")}>{t("Życiorysy")}</MenuButton>
              <MenuButton onClick={() => setView("options")}>{t("Opcje")}</MenuButton>
              <MenuButton onClick={() => setView("changes")}>
                {t("Zmiany: Release {version}", { version: VERSION })}
              </MenuButton>
              <MenuButton onClick={() => setView("authors")}>{t("Autorzy")}</MenuButton>
            </nav>
          )}

          {view === "create" && (
            <section className="main-menu__view">
              <h2 className="main-menu__heading">{t("Graj")}</h2>
              <MenuButton primary autoFocus onClick={() => setView("local")}>
                {t("Gra lokalna")}
              </MenuButton>
              <MenuButton onClick={enterOnline}>{t("Gra sieciowa")}</MenuButton>
              <MenuButton onClick={() => setView("main")}>{t("Wróć")}</MenuButton>
            </section>
          )}

          {view === "local" && (
            <LocalGameSetup
              disabled={isLeaving}
              onStart={setSetup}
              onBack={() => setView("create")}
            />
          )}

          {onlineView === "rooms" && (
            <RoomList
              rooms={connection.rooms}
              connected={connection.status === "on"}
              busy={connection.resume !== null}
              penaltyUntil={connection.penaltyUntil}
              kicked={connection.kicked}
              onHost={() => setHosting(true)}
              onBack={leaveOnline}
            />
          )}
          {onlineView === "host" && <HostForm onBack={() => setHosting(false)} />}
          {onlineView === "lobby" && (
            <OnlineLobby
              room={connection.room}
              chat={connection.chat}
              disabled={isLeaving}
              onLeave={() => setHosting(false)}
            />
          )}

          {view === "authors" && (
            <section className="main-menu__view">
              <h2 className="main-menu__heading">{t("Autorzy")}</h2>
              <ul className="main-menu__authors">
                {AUTHORS.map((author) => (
                  <li key={author}>{author}</li>
                ))}
              </ul>
              <MenuButton autoFocus onClick={() => setView("main")}>
                {t("Wróć")}
              </MenuButton>
            </section>
          )}
        </main>
      </div>

      {connection.penaltyUntil !== null && (
        <PenaltyBar until={connection.penaltyUntil} total={connection.penaltyTotal} />
      )}

      {connection.invite && !isLeaving && (
        <InviteCard
          key={connection.invite.id}
          invite={connection.invite}
          onJoined={() => {
            setHosting(false);
            setView("online");
          }}
        />
      )}

      {connection.resume && !isLeaving && (
        <ReturnToGame
          key={connection.resume.id}
          game={connection.resume}
          connected={connection.status === "on"}
        />
      )}
    </div>
  );
}