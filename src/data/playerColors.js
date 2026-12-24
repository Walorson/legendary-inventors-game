/* Kolory graczy: jasne na ciemny stół i te same barwy jako atrament na papier. */

const COLORS = [
  { color: "#ef7a5f", ink: "#b23a1c" }, // miedziany czerwony
  { color: "#63b3ed", ink: "#1f6aa8" }, // stalowy niebieski
  { color: "#8bd17c", ink: "#4c7d22" }, // patyna
  { color: "#b794f4", ink: "#7440b8" }, // fiolet
  { color: "#4fd1c5", ink: "#008876" }, // morski
  { color: "#f687b3", ink: "#b02a66" }, // róż
  { color: "#f6ad55", ink: "#a55a08" }, // pomarańcz
  { color: "#e8d27a", ink: "#80680c" }, // słoma
];

export const PLAYER_COLORS = COLORS.map(({ color }) => color);

// Kolor gracza czytelny na papierze (podsumowanie gry)
export const inkOf = (color) => COLORS.find((entry) => entry.color === color)?.ink ?? color;
