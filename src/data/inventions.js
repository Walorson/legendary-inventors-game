import { Invention, Era } from "../model/Invention";
import Category from "./categories";

// Pula wynalazków do losowania.
// new Invention(nazwa pliku, epoka, [elektryczność, chemia, mechanika, matematyka], kategoria)
// Elektryczność oznacza też energię: ogień, wodę, wiatr, naciąg.
// Suma wymagań rośnie z erą razem z siłą ulepszanych wynalazców, żeby każdy wynalazek zajmował
// podobnie dużo ruchów: średnio 5, 6, 7, 8, 9 i 10 klocków.
// W każdej erze są karty łatwe, zwykłe i trudne (o 1–3 klocki mniej lub więcej niż średnia),
// a punkty te same: różnicę robią losowe nagrody. Najwyżej 5 pól jednej statystyki (tyle mieści się w rzędzie karty).
// Po zmianie wymagań tempo sprawdza scripts/simulate-games.mjs.
// Kategorie (numery 0–9 do sekwencji): w całej puli 7–10 kart każdej.
export const INVENTIONS = [
  // Era 1: assets/inventions/1/
  new Invention("boomerang", Era.prehistory, [0, 0, 2, 2], Category.WEAPON),
  new Invention("bow", Era.prehistory, [2, 0, 3, 0], Category.WEAPON),
  new Invention("ceramics", Era.prehistory, [2, 4, 0, 0], Category.MATERIAL),
  new Invention("fire", Era.prehistory, [3, 2, 0, 0], Category.ENERGY),
  new Invention("hand-axe", Era.prehistory, [0, 0, 4, 1], Category.WEAPON),
  new Invention("paintings", Era.prehistory, [0, 3, 0, 2], Category.ENTERTAINMENT),
  new Invention("smoke-signals", Era.prehistory, [1, 1, 0, 2], Category.COMMUNICATION),
  new Invention("spear", Era.prehistory, [2, 1, 1, 0], Category.WEAPON),
  new Invention("wheel", Era.prehistory, [0, 0, 2, 3], Category.TRANSPORT),
  new Invention("hut", Era.prehistory, [2, 1, 2, 1], Category.INDUSTRY),
  new Invention("sickle", Era.prehistory, [0, 2, 2, 1], Category.AGRICULTURE),
  new Invention("flute", Era.prehistory, [0, 0, 3, 2], Category.ENTERTAINMENT),

  // Era 2: assets/inventions/2/
  new Invention("bronze", Era.anquity, [3, 2, 1, 0], Category.MATERIAL),
  new Invention("glass", Era.anquity, [3, 4, 0, 0], Category.MATERIAL),
  new Invention("iron", Era.anquity, [2, 2, 3, 0], Category.MATERIAL),
  new Invention("millstone", Era.anquity, [1, 0, 3, 1], Category.AGRICULTURE),
  new Invention("writing", Era.anquity, [0, 1, 1, 3], Category.COMMUNICATION),
  new Invention("chocolate", Era.anquity, [1, 3, 0, 2], Category.AGRICULTURE),
  new Invention("hourglass", Era.anquity, [1, 1, 1, 2], Category.TIME),
  new Invention("parchment", Era.anquity, [0, 3, 2, 1], Category.COMMUNICATION),
  new Invention("porcelain", Era.anquity, [2, 3, 0, 1], Category.MATERIAL),
  new Invention("water-clock", Era.anquity, [1, 0, 3, 3], Category.TIME),
  new Invention("water-mill", Era.anquity, [2, 0, 3, 1], Category.INDUSTRY),
  new Invention("dices", Era.anquity, [0, 1, 1, 4], Category.ENTERTAINMENT),
  new Invention("oil-lamp", Era.anquity, [3, 3, 0, 0], Category.ENERGY),
  new Invention("plow", Era.anquity, [1, 0, 4, 1], Category.AGRICULTURE),
  new Invention("sundial", Era.anquity, [1, 0, 1, 4], Category.TIME),

  // Era 3: assets/inventions/3/
  new Invention("blast-furnace", Era.medieval, [3, 3, 2, 0], Category.INDUSTRY),
  new Invention("compass", Era.medieval, [2, 0, 2, 3], Category.SCIENCE),
  new Invention("glasses", Era.medieval, [1, 2, 1, 3], Category.SCIENCE),
  new Invention("gunpowder", Era.medieval, [3, 4, 1, 0], Category.WEAPON),
  new Invention("match", Era.medieval, [2, 4, 0, 0], Category.ENERGY),
  new Invention("mechanical-clock", Era.medieval, [1, 0, 3, 3], Category.TIME),
  new Invention("printing-press", Era.medieval, [0, 2, 4, 2], Category.COMMUNICATION),
  new Invention("reel", Era.medieval, [1, 1, 2, 2], Category.INDUSTRY),
  new Invention("wheelbarrow", Era.medieval, [1, 1, 3, 1], Category.TRANSPORT),
  new Invention("windmill", Era.medieval, [3, 0, 3, 1], Category.INDUSTRY),
  new Invention("candle-clock", Era.medieval, [2, 3, 0, 2], Category.TIME),
  new Invention("cards", Era.medieval, [0, 2, 1, 3], Category.ENTERTAINMENT),
  new Invention("fireworks", Era.medieval, [4, 4, 0, 0], Category.ENTERTAINMENT),
  new Invention("mirror", Era.medieval, [1, 4, 1, 1], Category.MATERIAL),

  // Era 4: assets/inventions/4/
  new Invention("balloon", Era.modern, [3, 2, 1, 1], Category.TRANSPORT),
  new Invention("diving-bell", Era.modern, [2, 2, 3, 1], Category.TRANSPORT),
  new Invention("hydraulic-press", Era.modern, [2, 1, 4, 2], Category.INDUSTRY),
  new Invention("kerosene-lamp", Era.modern, [3, 4, 1, 0], Category.ENERGY),
  new Invention("pencil", Era.modern, [1, 4, 1, 1], Category.COMMUNICATION),
  new Invention("piano", Era.modern, [0, 1, 4, 4], Category.ENTERTAINMENT),
  new Invention("sextant", Era.modern, [0, 1, 3, 4], Category.SCIENCE),
  new Invention("steam-engine", Era.modern, [4, 2, 3, 0], Category.INDUSTRY),
  new Invention("steering-wheel", Era.modern, [1, 0, 3, 3], Category.TRANSPORT),
  new Invention("submarine", Era.modern, [3, 1, 3, 1], Category.TRANSPORT),
  new Invention("telescope", Era.modern, [0, 3, 2, 4], Category.SCIENCE),
  new Invention("thermometer", Era.modern, [2, 4, 0, 2], Category.SCIENCE),
  new Invention("battery", Era.modern, [4, 4, 0, 0], Category.ENERGY),
  new Invention("canned-food", Era.modern, [2, 3, 2, 0], Category.AGRICULTURE),
  new Invention("chronometer", Era.modern, [1, 0, 4, 4], Category.TIME),
  new Invention("reinforced-concrete", Era.modern, [1, 4, 2, 1], Category.MATERIAL),

  // Era 5: assets/inventions/5/
  new Invention("airplane", Era.present, [2, 1, 5, 3], Category.TRANSPORT),
  new Invention("atomic-clock", Era.present, [4, 2, 0, 4], Category.TIME),
  new Invention("bulb", Era.present, [4, 3, 1, 0], Category.ENERGY),
  new Invention("combine-harvester", Era.present, [2, 1, 4, 2], Category.AGRICULTURE),
  new Invention("electron-microscope", Era.present, [4, 1, 1, 3], Category.SCIENCE),
  new Invention("film-camera", Era.present, [2, 3, 1, 2], Category.ENTERTAINMENT),
  new Invention("nuclear-plant", Era.present, [5, 4, 0, 2], Category.ENERGY),
  new Invention("plastic", Era.present, [2, 5, 1, 1], Category.MATERIAL),
  new Invention("radio", Era.present, [3, 1, 1, 3], Category.COMMUNICATION),
  new Invention("tank", Era.present, [2, 2, 5, 1], Category.WEAPON),
  new Invention("telephone", Era.present, [3, 1, 2, 2], Category.COMMUNICATION),
  new Invention("tv", Era.present, [3, 2, 2, 3], Category.ENTERTAINMENT),
  new Invention("zeppelin", Era.present, [2, 4, 2, 2], Category.TRANSPORT),
  new Invention("gramophone", Era.present, [2, 1, 4, 1], Category.ENTERTAINMENT),
  new Invention("quartz-clock", Era.present, [4, 2, 1, 3], Category.TIME),

  // Era 6: assets/inventions/6/
  new Invention("autonomous-car", Era.future, [3, 1, 3, 4], Category.TRANSPORT),
  new Invention("drone", Era.future, [2, 0, 5, 2], Category.TRANSPORT),
  new Invention("fusion-reactor", Era.future, [5, 4, 1, 3], Category.ENERGY),
  new Invention("graphene", Era.future, [1, 5, 1, 3], Category.MATERIAL),
  new Invention("laser-cannon", Era.future, [5, 2, 2, 1], Category.WEAPON),
  new Invention("lunar-base", Era.future, [3, 2, 4, 3], Category.SCIENCE),
  new Invention("nano-robots", Era.future, [2, 4, 2, 2], Category.SCIENCE),
  new Invention("printer-3d", Era.future, [2, 3, 4, 1], Category.INDUSTRY),
  new Invention("quantum-computer", Era.future, [5, 1, 1, 5], Category.SCIENCE),
  new Invention("robot", Era.future, [3, 1, 4, 3], Category.SCIENCE),
  new Invention("smartphone", Era.future, [3, 1, 1, 4], Category.COMMUNICATION),
  new Invention("super-resilient-plant", Era.future, [2, 5, 0, 2], Category.AGRICULTURE),
  new Invention("vr", Era.future, [3, 2, 2, 2], Category.ENTERTAINMENT),
  new Invention("photovoltaic-panel", Era.future, [5, 3, 0, 2], Category.ENERGY),
  new Invention("smartwatch", Era.future, [4, 1, 1, 3], Category.TIME),
];

export const eraPool = (era) => INVENTIONS.filter((invention) => invention.era === era);

// Wszystkie ery po kolei; grać można tylko w te, które mają już wynalazki
export const ERAS = Object.values(Era);
export const PLAYABLE_ERAS = ERAS.filter((era) => eraPool(era).length > 0);
