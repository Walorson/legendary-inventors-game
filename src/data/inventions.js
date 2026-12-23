import { Invention, Era } from "../model/Invention";

// Pula wynalazków do losowania.
// new Invention(nazwa pliku, epoka, [elektryczność, chemia, mechanika, matematyka])
export const INVENTIONS = [
  // Era 1: assets/inventions/1/
  new Invention("boomerang", Era.prehistory, [0, 0, 1, 2]),
  new Invention("bow", Era.prehistory, [0, 0, 3, 0]),
  new Invention("ceramics", Era.prehistory, [0, 3, 1, 0]),
  new Invention("fire", Era.prehistory, [0, 2, 1, 0]),
  new Invention("hand-axe", Era.prehistory, [0, 0, 2, 0]),
  new Invention("paintings", Era.prehistory, [0, 2, 0, 1]),
  new Invention("smoke-signals", Era.prehistory, [0, 1, 1, 1]),
  new Invention("spear", Era.prehistory, [0, 1, 2, 0]),
  new Invention("wheel", Era.prehistory, [0, 0, 2, 1]),
  // TODO: wymagania do ustalenia (na razie propozycja)
  new Invention("hut", Era.prehistory, [0, 0, 2, 1]),
  new Invention("sickle", Era.prehistory, [0, 1, 2, 0]),

  // Era 2: assets/inventions/2/
  new Invention("bronze", Era.anquity, [0, 3, 1, 1]),
  new Invention("glass", Era.anquity, [0, 4, 1, 0]),
  new Invention("iron", Era.anquity, [0, 3, 2, 0]),
  new Invention("millstone", Era.anquity, [0, 0, 4, 1]),
  new Invention("writing", Era.anquity, [0, 1, 0, 4]),
  // TODO: wymagania do ustalenia (na razie propozycja)
  new Invention("chocolate", Era.anquity, [0, 3, 0, 1]),
  new Invention("hourglass", Era.anquity, [0, 2, 1, 2]),
  new Invention("parchment", Era.anquity, [0, 2, 0, 2]),
  new Invention("porcelain", Era.anquity, [0, 3, 2, 1]),
  new Invention("water-clock", Era.anquity, [0, 1, 2, 3]),
  new Invention("water-mill", Era.anquity, [0, 0, 4, 2]),

  // Era 3: assets/inventions/3/ — TODO: wymagania do ustalenia (na razie propozycja)
  new Invention("blast-furnace", Era.medieval, [0, 4, 3, 0]),
  new Invention("compass", Era.medieval, [2, 0, 1, 2]),
  new Invention("glasses", Era.medieval, [0, 3, 1, 2]),
  new Invention("gunpowder", Era.medieval, [0, 5, 1, 0]),
  new Invention("match", Era.medieval, [0, 4, 1, 1]),
  new Invention("mechanical-clock", Era.medieval, [0, 0, 4, 3]),
  new Invention("printing-press", Era.medieval, [0, 2, 4, 1]),
  new Invention("reel", Era.medieval, [0, 0, 3, 2]),
  new Invention("wheelbarrow", Era.medieval, [0, 0, 4, 1]),
  new Invention("windmill", Era.medieval, [0, 0, 4, 2]),

  // Era 4: assets/inventions/4/ — TODO: wymagania do ustalenia (na razie propozycja)
  new Invention("balloon", Era.modern, [0, 3, 2, 2]),
  new Invention("diving-bell", Era.modern, [0, 2, 4, 1]),
  new Invention("hydraulic-press", Era.modern, [0, 1, 5, 2]),
  new Invention("kerosene-lamp", Era.modern, [0, 5, 2, 0]),
  new Invention("pencil", Era.modern, [0, 4, 2, 0]),
  new Invention("piano", Era.modern, [0, 0, 5, 3]),
  new Invention("sextant", Era.modern, [0, 0, 3, 5]),
  new Invention("steam-engine", Era.modern, [0, 3, 5, 0]),
  new Invention("steering-wheel", Era.modern, [0, 0, 5, 1]),
  new Invention("submarine", Era.modern, [1, 1, 4, 2]),
  new Invention("telescope", Era.modern, [0, 2, 2, 4]),
  new Invention("thermometer", Era.modern, [0, 5, 0, 2]),
];

export const eraPool = (era) => INVENTIONS.filter((invention) => invention.era === era);

// Wszystkie ery po kolei; grać można tylko w te, które mają już wynalazki
export const ERAS = Object.values(Era);
export const PLAYABLE_ERAS = ERAS.filter((era) => eraPool(era).length > 0);
