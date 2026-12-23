import { subscribeSettings, volumeFactor } from "./settings";
import { shuffled } from "./sounds";
import introAmbient from "./assets/music/Ambient.mp3";

/* Muzyka w trakcie gry. Playlista to wszystkie nagrania z assets/music/: żeby dodać utwór,
   wystarczy wrzucić tam plik .mp3. Nazwa na gramofonie bierze się z nazwy pliku. */

const FILES = import.meta.glob("./assets/music/*.mp3", { eager: true, import: "default" });

// Głośność względem suwaka Muzyka. Nagrania są nierówno głośne, więc niektóre mają własną
const DEFAULT_LEVEL = 0.6;
const LEVELS = { CavemanInventedFireAndRock: 0.364, SessionOfThinking: 0.42, Ambient: 1, Ambient2: 1 };
const INTRO_LEVEL = 0.5; // ambient przy rozkładaniu kart
const INTRO_FADE = 1500; // ms, jak długo cichnie, gdy wchodzi playlista

// "SessionOfThinking" -> "Session of Thinking", "Ambient2" -> "Ambient 2"
const titleOf = (name) =>
  name
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z0-9])/g, "$1 $2")
    .replace(/ (Of|The|And|In|A) (?=\S)/g, (word) => word.toLowerCase());

const TRACKS = Object.entries(FILES).map(([path, url]) => {
  const name = path.split("/").pop().replace(/\.mp3$/, "");
  return { url, title: titleOf(name), level: LEVELS[name] ?? DEFAULT_LEVEL, ambient: /^ambient/i.test(name) };
});

// Losowa kolejność, ale zaraz po rozłożeniu kart gra utwór, a nie znowu ambient
const makePlaylist = () => {
  const list = shuffled(TRACKS);
  const first = Math.max(0, list.findIndex((track) => !track.ambient));
  return [...list.splice(first, 1), ...list];
};

// Odtwarzacz jednej gry. Kolejność utworów losuje się raz, przy tworzeniu.
//   start(): ambient na czas rozkładania kart, openPlaylist(): utwory, fadeOut(), stop(): cisza
//   subscribe / getState: stan dla gramofonu { title, open }.
// Głośność to suwak Muzyka z ustawień (na zerze utwór się zatrzymuje)
export function createMusicPlayer() {
  const playlist = makePlaylist();
  const listeners = new Set();
  let index = 0;
  let open = false;
  let intro = null;
  let audio = null;
  let introGain = 1;
  let fadeTimer = null;
  let unsubscribe = null;
  let outGain = 1; // przyciszanie na koniec gry (fadeOut)
  let outTimer = null;

  const isSilent = () => volumeFactor() === 0;
  const snapshot = () => ({
    title: open ? playlist[index].title : "Ambient",
    open,
  });
  let state = snapshot();

  // głośność i pauza według suwaka Muzyka
  const sync = () => {
    const update = (element, level) => {
      if (!element) return;
      element.volume = Math.min(1, level * outGain * volumeFactor());
      if (isSilent()) element.pause();
      else if (element.paused) element.play().catch(() => {});
    };
    update(intro, INTRO_LEVEL * introGain);
    if (open) update(audio, playlist[index].level);
    const next = snapshot();
    if (next.title === state.title && next.open === state.open) return;
    state = next;
    listeners.forEach((listener) => listener());
  };

  const dropIntro = () => {
    clearInterval(fadeTimer);
    intro?.pause();
    intro = null;
  };

  const go = (step) => {
    if (!open) return;
    index = (index + step + playlist.length) % playlist.length;
    dropIntro();
    audio.src = playlist[index].url;
    sync();
  };

  return {
    playlist,
    start() {
      introGain = 1;
      intro = new Audio(introAmbient);
      intro.loop = true;
      audio = new Audio();
      audio.preload = "auto";
      audio.src = playlist[index].url;
      audio.addEventListener("ended", () => go(1));
      unsubscribe = subscribeSettings(sync);
      sync();
    },
    openPlaylist() {
      if (open || !audio) return;
      open = true;
      const from = performance.now();
      fadeTimer = setInterval(() => {
        introGain = Math.max(0, 1 - (performance.now() - from) / INTRO_FADE);
        if (introGain === 0) dropIntro();
        else sync();
      }, 50);
      sync();
    },
    // cichnie przez `ms`, a potem staje
    fadeOut(ms = 1500) {
      const from = performance.now();
      clearInterval(outTimer);
      outTimer = setInterval(() => {
        outGain = Math.max(0, 1 - (performance.now() - from) / ms);
        if (outGain === 0) this.stop();
        else sync();
      }, 50);
    },
    stop() {
      clearInterval(outTimer);
      outGain = 1;
      dropIntro();
      unsubscribe?.();
      unsubscribe = null;
      audio?.pause();
      audio?.removeAttribute("src");
      audio = null;
      open = false;
    },
    next: () => go(1),
    previous: () => go(-1),
    // postęp utworu w sekundach (zera, dopóki playlista nie ruszy albo plik się wczytuje)
    getProgress: () =>
      open && Number.isFinite(audio?.duration)
        ? { time: audio.currentTime, duration: audio.duration }
        : { time: 0, duration: 0 },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getState: () => state,
  };
}
