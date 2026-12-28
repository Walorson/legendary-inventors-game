import { subscribeSettings, volumeFactor } from "./settings";
import { shuffled } from "./sounds";

/* Muzyka w trakcie gry. Playlista to wszystkie nagrania z assets/music/: żeby dodać utwór,
   wystarczy wrzucić tam plik .mp3. Nazwa na gramofonie bierze się z nazwy pliku. */

const FILES = import.meta.glob("./assets/music/*.mp3", { eager: true, import: "default" });

// WebView2 traktuje osadzone nagrania jak strumienie bez czasu trwania.
// Lokalny Blob pozwala gramofonowi odczytać długość i pokazywać postęp.
if (import.meta.env.MODE === "desktop") {
  await Promise.all(Object.entries(FILES).map(async ([name, url]) => {
    const response = await fetch(url);
    if (response.ok) FILES[name] = URL.createObjectURL(await response.blob());
  }));
}

// Głośność względem suwaka Muzyka. Nagrania są nierówno głośne, więc niektóre mają własną
const DEFAULT_LEVEL = 0.6;
const LEVELS = {
  CavemanInventedFireAndRock: 0.364,
  Electromagnetism: 0.45,
  IHaveJustLearnHowToPlayPiano: 0.53,
  SessionOfThinking: 0.42,
};

// "SessionOfThinking" -> "Session of Thinking"
const titleOf = (name) =>
  name
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z0-9])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2") // "IHave" -> "I Have"
    .replace(/ (Of|The|And|In|To|A) (?=\S)/g, (word) => word.toLowerCase());

const TRACKS = Object.entries(FILES).map(([path, url]) => {
  const name = path.split("/").pop().replace(/\.mp3$/, "");
  return { url, title: titleOf(name), level: LEVELS[name] ?? DEFAULT_LEVEL };
});

// Odtwarzacz jednej gry. Kolejność utworów losuje się raz, przy tworzeniu.
//   start(): gotowy, ale jeszcze cisza (rozkładanie kart), openPlaylist(): gra, fadeOut(), stop(): cisza
//   subscribe / getState: stan dla gramofonu { title, open }.
// Głośność to suwak Muzyka z ustawień (na zerze utwór się zatrzymuje)
export function createMusicPlayer() {
  const playlist = shuffled(TRACKS);
  const listeners = new Set();
  let index = 0;
  let open = false;
  let audio = null;
  let unsubscribe = null;
  let outGain = 1; // przyciszanie na koniec gry (fadeOut)
  let outTimer = null;

  const isSilent = () => volumeFactor() === 0;
  const snapshot = () => ({
    title: open ? playlist[index].title : "…",
    open,
  });
  let state = snapshot();

  // głośność i pauza według suwaka Muzyka
  const sync = () => {
    if (open && audio) {
      audio.volume = Math.min(1, playlist[index].level * outGain * volumeFactor());
      if (isSilent()) audio.pause();
      else if (audio.paused) audio.play().catch(() => {});
    }
    const next = snapshot();
    if (next.title === state.title && next.open === state.open) return;
    state = next;
    listeners.forEach((listener) => listener());
  };

  const go = (step) => {
    if (!open) return;
    index = (index + step + playlist.length) % playlist.length;
    audio.src = playlist[index].url;
    sync();
  };

  return {
    playlist,
    start() {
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
