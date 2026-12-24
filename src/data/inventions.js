import { Invention, Era } from "../model/Invention";
import Category from "./categories";

// Pula wynalazków do losowania.
// new Invention(nazwa pliku, epoka, [elektryczność, chemia, mechanika, matematyka], kategoria)
// Elektryczność oznacza też energię: ogień, wodę, wiatr, naciąg.
// Suma wymagań rośnie z erą: era 1 = 3–4 klocki, era 2 = 5–6, era 3 = 7–8, era 4 = 9–10, era 5 = 11–12.
// Kategorie (numery 0–9 do sekwencji) są rozłożone po równo: w całej puli 5–6 kart każdej.
export const INVENTIONS = [
  // Era 1: assets/inventions/1/
  new Invention("boomerang", Era.prehistory, [0, 0, 1, 2], Category.ENTERTAINMENT),
  new Invention("bow", Era.prehistory, [1, 0, 2, 0], Category.WEAPON),
  new Invention("ceramics", Era.prehistory, [1, 2, 1, 0], Category.MATERIAL),
  new Invention("fire", Era.prehistory, [2, 1, 0, 0], Category.ENERGY),
  new Invention("hand-axe", Era.prehistory, [0, 0, 3, 0], Category.INDUSTRY),
  new Invention("paintings", Era.prehistory, [0, 2, 0, 1], Category.ENTERTAINMENT),
  new Invention("smoke-signals", Era.prehistory, [1, 1, 0, 1], Category.COMMUNICATION),
  new Invention("spear", Era.prehistory, [1, 1, 1, 0], Category.WEAPON),
  new Invention("wheel", Era.prehistory, [0, 0, 2, 2], Category.TRANSPORT),
  new Invention("hut", Era.prehistory, [1, 0, 2, 1], Category.INDUSTRY),
  new Invention("sickle", Era.prehistory, [0, 1, 2, 0], Category.AGRICULTURE),

  // Era 2: assets/inventions/2/
  new Invention("bronze", Era.anquity, [2, 2, 1, 0], Category.INDUSTRY),
  new Invention("glass", Era.anquity, [2, 3, 0, 0], Category.MATERIAL),
  new Invention("iron", Era.anquity, [2, 2, 2, 0], Category.WEAPON),
  new Invention("millstone", Era.anquity, [1, 0, 3, 1], Category.AGRICULTURE),
  new Invention("writing", Era.anquity, [0, 1, 1, 3], Category.COMMUNICATION),
  new Invention("chocolate", Era.anquity, [1, 3, 0, 1], Category.ENTERTAINMENT),
  new Invention("hourglass", Era.anquity, [1, 1, 1, 2], Category.TIME),
  new Invention("parchment", Era.anquity, [0, 3, 1, 1], Category.SCIENCE),
  new Invention("porcelain", Era.anquity, [2, 3, 0, 1], Category.MATERIAL),
  new Invention("water-clock", Era.anquity, [1, 0, 2, 3], Category.TIME),
  new Invention("water-mill", Era.anquity, [2, 0, 3, 1], Category.ENERGY),

  // Era 3: assets/inventions/3/
  new Invention("blast-furnace", Era.medieval, [3, 3, 2, 0], Category.INDUSTRY),
  new Invention("compass", Era.medieval, [3, 0, 1, 3], Category.TRANSPORT),
  new Invention("glasses", Era.medieval, [1, 2, 1, 3], Category.SCIENCE),
  new Invention("gunpowder", Era.medieval, [3, 4, 1, 0], Category.WEAPON),
  new Invention("match", Era.medieval, [3, 4, 0, 0], Category.ENERGY),
  new Invention("mechanical-clock", Era.medieval, [1, 0, 4, 3], Category.TIME),
  new Invention("printing-press", Era.medieval, [0, 2, 4, 2], Category.COMMUNICATION),
  new Invention("reel", Era.medieval, [1, 1, 3, 2], Category.MATERIAL),
  new Invention("wheelbarrow", Era.medieval, [1, 0, 4, 2], Category.AGRICULTURE),
  new Invention("windmill", Era.medieval, [3, 0, 4, 1], Category.AGRICULTURE),

  // Era 4: assets/inventions/4/
  new Invention("balloon", Era.modern, [4, 3, 1, 1], Category.ENTERTAINMENT),
  new Invention("diving-bell", Era.modern, [1, 2, 4, 2], Category.SCIENCE),
  new Invention("hydraulic-press", Era.modern, [2, 1, 5, 2], Category.INDUSTRY),
  new Invention("kerosene-lamp", Era.modern, [4, 4, 1, 0], Category.ENERGY),
  new Invention("pencil", Era.modern, [1, 5, 2, 1], Category.COMMUNICATION),
  new Invention("piano", Era.modern, [0, 1, 4, 4], Category.ENTERTAINMENT),
  new Invention("sextant", Era.modern, [0, 1, 3, 5], Category.TIME),
  new Invention("steam-engine", Era.modern, [5, 2, 3, 0], Category.ENERGY),
  new Invention("steering-wheel", Era.modern, [1, 0, 5, 3], Category.TRANSPORT),
  new Invention("submarine", Era.modern, [3, 1, 4, 2], Category.WEAPON),
  new Invention("telescope", Era.modern, [0, 3, 2, 5], Category.SCIENCE),
  new Invention("thermometer", Era.modern, [3, 4, 0, 2], Category.SCIENCE),

  // Era 5: assets/inventions/5/
  new Invention("airplane", Era.present, [3, 1, 5, 3], Category.TRANSPORT),
  new Invention("atomic-clock", Era.present, [4, 2, 1, 4], Category.TIME),
  new Invention("bulb", Era.present, [5, 4, 2, 0], Category.ENERGY),
  new Invention("combine-harvester", Era.present, [2, 1, 5, 3], Category.AGRICULTURE),
  new Invention("electron-microscope", Era.present, [5, 2, 2, 3], Category.SCIENCE),
  new Invention("film-camera", Era.present, [2, 4, 3, 2], Category.ENTERTAINMENT),
  new Invention("nuclear-plant", Era.present, [5, 4, 1, 2], Category.INDUSTRY),
  new Invention("plastic", Era.present, [2, 5, 2, 2], Category.MATERIAL),
  new Invention("radio", Era.present, [5, 1, 2, 3], Category.COMMUNICATION),
  new Invention("tank", Era.present, [2, 3, 5, 1], Category.WEAPON),
  new Invention("telephone", Era.present, [5, 1, 3, 2], Category.COMMUNICATION),
  new Invention("zeppelin", Era.present, [2, 4, 3, 3], Category.TRANSPORT),
];

export const eraPool = (era) => INVENTIONS.filter((invention) => invention.era === era);

// Wszystkie ery po kolei; grać można tylko w te, które mają już wynalazki
export const ERAS = Object.values(Era);
export const PLAYABLE_ERAS = ERAS.filter((era) => eraPool(era).length > 0);
