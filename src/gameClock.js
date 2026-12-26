/* Zegar rozgrywki: czas bieżącej tury i całego meczu. Trzyma go zwykły obiekt poza stanem
   Reacta, więc upływ czasu nie przerysowuje całej gry (PocketWatch sam go odczytuje). */

const createStopwatch = () => {
  let total = 0; // ms przed ostatnim zatrzymaniem
  let since = null; // od kiedy idzie, null = stoi
  return {
    start: () => {
      since ??= performance.now();
    },
    stop: () => {
      if (since !== null) total += performance.now() - since;
      since = null;
    },
    reset: () => {
      total = 0;
      if (since !== null) since = performance.now();
    },
    // ustawia, ile już minęło (ms)
    set: (elapsed) => {
      total = elapsed;
      if (since !== null) since = performance.now();
    },
    read: () => total + (since === null ? 0 : performance.now() - since),
  };
};

export const createGameClock = () => ({
  turn: createStopwatch(),
  match: createStopwatch(),
  pick: createStopwatch(), // wybór nagrody w grze sieciowej
});

// 75 → "1:15", 3675 → "1:01:15"
export function formatClock(seconds) {
  const two = (value) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const rest = `${two(Math.floor(seconds) % 60)}`;
  return hours > 0 ? `${hours}:${two(minutes)}:${rest}` : `${minutes}:${rest}`;
}
