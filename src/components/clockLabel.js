// Sekundy jako zegar: 754 → "12:34"
export const clockLabel = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
