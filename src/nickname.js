import { INVENTORS } from "./i18n/names";

/* Pseudonim gracza (opcje w menu). Losowy: imię albo nazwisko wynalazcy i łacińskie słowo,
   np. "Tesla Ignis". Zawsze alfabetem łacińskim, niezależnie od języka gry. */

export const NICKNAME_LENGTH = 16;

const LATIN_WORDS = [
  "Aqua", "Astra", "Aura", "Aurum", "Bellum", "Caelum", "Corvus", "Draco", "Ferrum", "Flamma",
  "Fortis", "Fulgur", "Gladius", "Ignis", "Invictus", "Leo", "Lumen", "Luna", "Lupus", "Lux",
  "Machina", "Magnus", "Mirus", "Mons", "Nova", "Nox", "Orbis", "Ratio", "Rex", "Rota",
  "Sol", "Tempus", "Terra", "Umbra", "Ursus", "Vapor", "Velox", "Ventus", "Vis", "Vulpes",
];

// Same imiona i nazwiska, bez "da", "von" i podobnych
const NAMES = [
  ...new Set(Object.keys(INVENTORS).flatMap((name) => name.split(" ").filter((part) => /^\p{Lu}[\p{L}-]{2,}$/u.test(part)))),
];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// previous: dotychczasowy pseudonim, żeby losowanie zawsze dało coś innego
export function randomNickname(previous) {
  let nickname;
  do {
    nickname = `${pick(NAMES)} ${pick(LATIN_WORDS)}`;
  } while (nickname.length > NICKNAME_LENGTH || nickname === previous);
  return nickname;
}
