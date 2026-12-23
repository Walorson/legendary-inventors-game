import { Invention, Era } from "../model/Invention";
import Category from "./categories";

// Pula wynalazków do losowania.
// new Invention(nazwa pliku, epoka, [elektryczność, chemia, mechanika, matematyka], kategoria)
export const INVENTIONS = [
  // Era 1: assets/inventions/1/
  new Invention("boomerang", Era.prehistory, [0, 0, 1, 2], Category.WEAPON),
  new Invention("bow", Era.prehistory, [0, 0, 3, 0], Category.WEAPON),
  new Invention("ceramics", Era.prehistory, [0, 3, 1, 0], Category.MATERIAL),
  new Invention("fire", Era.prehistory, [0, 2, 1, 0], Category.ENERGY),
  new Invention("hand-axe", Era.prehistory, [0, 0, 2, 0], Category.INDUSTRY),
  new Invention("paintings", Era.prehistory, [0, 2, 0, 1], Category.ENTERTAINMENT),
  new Invention("smoke-signals", Era.prehistory, [0, 1, 1, 1], Category.COMMUNICATION),
  new Invention("spear", Era.prehistory, [0, 1, 2, 0], Category.WEAPON),
  new Invention("wheel", Era.prehistory, [0, 0, 2, 1], Category.TRANSPORT),
  // TODO: wymagania do ustalenia (na razie propozycja)
  new Invention("hut", Era.prehistory, [0, 0, 2, 1], Category.INDUSTRY),
  new Invention("sickle", Era.prehistory, [0, 1, 2, 0], Category.AGRICULTURE),

  // Era 2: assets/inventions/2/
  new Invention("bronze", Era.anquity, [0, 3, 1, 1], Category.MATERIAL),
  new Invention("glass", Era.anquity, [0, 4, 1, 0], Category.MATERIAL),
  new Invention("iron", Era.anquity, [0, 3, 2, 0], Category.MATERIAL),
  new Invention("millstone", Era.anquity, [0, 0, 4, 1], Category.AGRICULTURE),
  new Invention("writing", Era.anquity, [0, 1, 0, 4], Category.COMMUNICATION),
  // TODO: wymagania do ustalenia (na razie propozycja)
  new Invention("chocolate", Era.anquity, [0, 3, 0, 1], Category.AGRICULTURE),
  new Invention("hourglass", Era.anquity, [0, 2, 1, 2], Category.TIME),
  new Invention("parchment", Era.anquity, [0, 2, 0, 2], Category.COMMUNICATION),
  new Invention("porcelain", Era.anquity, [0, 3, 2, 1], Category.MATERIAL),
  new Invention("water-clock", Era.anquity, [0, 1, 2, 3], Category.TIME),
  new Invention("water-mill", Era.anquity, [0, 0, 4, 2], Category.ENERGY),

  // Era 3: assets/inventions/3/ — TODO: wymagania do ustalenia (na razie propozycja)
  new Invention("blast-furnace", Era.medieval, [0, 4, 3, 0], Category.INDUSTRY),
  new Invention("compass", Era.medieval, [2, 0, 1, 2], Category.TRANSPORT),
  new Invention("glasses", Era.medieval, [0, 3, 1, 2], Category.SCIENCE),
  new Invention("gunpowder", Era.medieval, [0, 5, 1, 0], Category.WEAPON),
  new Invention("match", Era.medieval, [0, 4, 1, 1], Category.ENERGY),
  new Invention("mechanical-clock", Era.medieval, [0, 0, 4, 3], Category.TIME),
  new Invention("printing-press", Era.medieval, [0, 2, 4, 1], Category.COMMUNICATION),
  new Invention("reel", Era.medieval, [0, 0, 3, 2], Category.INDUSTRY),
  new Invention("wheelbarrow", Era.medieval, [0, 0, 4, 1], Category.TRANSPORT),
  new Invention("windmill", Era.medieval, [0, 0, 4, 2], Category.ENERGY),

  // Era 4: assets/inventions/4/ — TODO: wymagania do ustalenia (na razie propozycja)
  new Invention("balloon", Era.modern, [0, 3, 2, 2], Category.TRANSPORT),
  new Invention("diving-bell", Era.modern, [0, 2, 4, 1], Category.SCIENCE),
  new Invention("hydraulic-press", Era.modern, [0, 1, 5, 2], Category.INDUSTRY),
  new Invention("kerosene-lamp", Era.modern, [0, 5, 2, 0], Category.ENERGY),
  new Invention("pencil", Era.modern, [0, 4, 2, 0], Category.COMMUNICATION),
  new Invention("piano", Era.modern, [0, 0, 5, 3], Category.ENTERTAINMENT),
  new Invention("sextant", Era.modern, [0, 0, 3, 5], Category.SCIENCE),
  new Invention("steam-engine", Era.modern, [0, 3, 5, 0], Category.ENERGY),
  new Invention("steering-wheel", Era.modern, [0, 0, 5, 1], Category.TRANSPORT),
  new Invention("submarine", Era.modern, [1, 1, 4, 2], Category.TRANSPORT),
  new Invention("telescope", Era.modern, [0, 2, 2, 4], Category.SCIENCE),
  new Invention("thermometer", Era.modern, [0, 5, 0, 2], Category.SCIENCE),
];

export const eraPool = (era) => INVENTIONS.filter((invention) => invention.era === era);

// Wszystkie ery po kolei; grać można tylko w te, które mają już wynalazki
export const ERAS = Object.values(Era);
export const PLAYABLE_ERAS = ERAS.filter((era) => eraPool(era).length > 0);
