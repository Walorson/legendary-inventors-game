import { useSyncExternalStore } from "react";

/* Ustawienia gry zapisane na komputerze (localStorage przeglądarki, zostają po zamknięciu): głośność, rozmiar czcionki, jakość grafiki.
   Czcionka i grafika trafiają na <html> (zmienna --font-scale i atrybut data-graphics),
   więc style całej gry mogą od nich zależeć. Komponenty czytają je przez useSettings(). */

// Rozmiary czcionki: skala mnoży każdy font-size w grze. Zakres jest wąski,
// żeby duże napisy dalej mieściły się w panelach i kartach.
export const FONT_SIZES = [
  { value: "small", label: "Mała", scale: 0.9 },
  { value: "medium", label: "Średnia", scale: 1 },
  { value: "large", label: "Duża", scale: 1.1 },
  { value: "xlarge", label: "Wielka", scale: 1.2 },
];

// Niskie: pomniejszone obrazki, mniej cząstek, bez rozmyć i animowanego tła.
// Wysokie: pełna jakość z cieniami i połyskiem.
export const GRAPHICS = [
  { value: "low", label: "Niskie" },
  { value: "high", label: "Wysokie" },
];

// volume: muzyka, effectsVolume: dźwięki w grze (np. budzenie wynalazców)
export const DEFAULT_SETTINGS = { volume: 80, effectsVolume: 40, fontSize: "medium", graphics: "high" };
const KEYS = {
  volume: "game-volume",
  effectsVolume: "game-effects-volume",
  fontSize: "game-font-size",
  graphics: "game-graphics",
};

function read(key, fallback, valid) {
  try {
    const saved = localStorage.getItem(KEYS[key]);
    if (saved !== null && valid(saved)) return key === "volume" || key === "effectsVolume" ? Number(saved) : saved;
  } catch {
    // brak dostępu do localStorage: zostaje domyślne
  }
  return fallback;
}

// Dawne przełączniki: "średnia" grafika to teraz wysoka, wyłączona muzyka to głośność 0
function migrate() {
  try {
    if (localStorage.getItem(KEYS.graphics) === "medium") localStorage.setItem(KEYS.graphics, "high");
    if (localStorage.getItem("menu-music") === "off" && localStorage.getItem(KEYS.volume) === null)
      localStorage.setItem(KEYS.volume, "0");
    localStorage.removeItem("menu-music");
  } catch {
    // brak dostępu do localStorage
  }
}
migrate();

const isPercent = (v) => /^\d+$/.test(v) && Number(v) <= 100;

let settings = {
  volume: read("volume", DEFAULT_SETTINGS.volume, isPercent),
  effectsVolume: read("effectsVolume", DEFAULT_SETTINGS.effectsVolume, isPercent),
  fontSize: read("fontSize", DEFAULT_SETTINGS.fontSize, (v) => FONT_SIZES.some((f) => f.value === v)),
  graphics: read("graphics", DEFAULT_SETTINGS.graphics, (v) => GRAPHICS.some((g) => g.value === v)),
};

const listeners = new Set();

function apply() {
  const root = document.documentElement;
  const font = FONT_SIZES.find((f) => f.value === settings.fontSize) ?? FONT_SIZES[1];
  root.style.setProperty("--font-scale", font.scale);
  root.dataset.graphics = settings.graphics;
}
apply();

export function setSetting(key, value) {
  settings = { ...settings, [key]: value };
  try {
    localStorage.setItem(KEYS[key], String(value));
  } catch {
    // zadziała do odświeżenia strony
  }
  apply();
  listeners.forEach((listener) => listener());
}

export const getSettings = () => settings;

export const subscribeSettings = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useSettings() {
  return useSyncExternalStore(subscribeSettings, getSettings);
}

// Nagrania są głośne, więc 100% na suwaku to połowa ich pełnej głośności (dotyczy wszystkich dźwięków)
const MASTER_VOLUME = 0.5;

// Głośność 0–100 jako mnożnik dla Audio.volume: muzyka i efekty osobno
export const volumeFactor = () => (settings.volume / 100) * MASTER_VOLUME;
export const effectsVolumeFactor = () => (settings.effectsVolume / 100) * MASTER_VOLUME;

// Ile cząstek rysować przy danej jakości (mnożnik liczby iskier, dymu itp.)
export const particleFactor = () => (settings.graphics === "low" ? 0.35 : 1);
