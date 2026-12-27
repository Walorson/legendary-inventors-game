import { isShortcut } from "../utilities/shortcut";

/* Stałe kuźni wspólne dla okna (ForgeDialog.jsx) i gry (Game.jsx) */

const FORGE_KEY = "KeyC";
export const isForgeKey = (event) => isShortcut(event, FORGE_KEY);

// Jak długo trwa kucie (ms). Tyle samo trwa dźwięk (scripts/make-turn-sounds.mjs).
// Potem okno się zamyka, a gotowy żeton leci do ekwipunku
export const FORGE_TIME = 2600;

// Uderzenia młota (części FORGE_TIME), coraz szybsze. Te same chwile mają animacja młota
// (smithy-hammer w ForgeDialog.css) i dźwięk.
export const FORGE_HITS = [0.22, 0.36, 0.5, 0.62, 0.74];
