/* Statystyki rozgrywki do podsumowania: zwykłe funkcje bez Reacta. */

import { getPoints } from "./gameLogic";

// Co liczymy w trakcie gry (punkty i patenty wynikają ze stanu gracza):
//   items: użyte żetony, blocks: włożone klocki, finished: dokończone wynalazki
const EMPTY = { items: 0, blocks: 0, finished: 0 };

export const createTally = (players) =>
  Object.fromEntries(players.map((player) => [player.id, EMPTY]));

export const addToTally = (tally, playerId, key, amount = 1) => ({
  ...tally,
  [playerId]: { ...tally[playerId], [key]: tally[playerId][key] + amount },
});

// Kolejność w klasyfikacji: punkty, a przy remisie więcej patentów
const compare = (a, b) => b.points.total - a.points.total || b.patents - a.patents;

// Stan na koniec ery: { era, rows: [{ id, points, patents, items, blocks, finished, place }] }.
// Wartości są od początku gry. Zupełny remis = to samo miejsce.
export function snapshotEra(era, players, tally) {
  const rows = players.map((player) => ({
    id: player.id,
    points: getPoints(player),
    patents: player.inventions.length,
    ...tally[player.id],
  }));
  return {
    era,
    rows: rows.map((row) => ({
      ...row,
      place: 1 + rows.filter((other) => compare(other, row) < 0).length,
    })),
  };
}

export const rowOf = (snapshot, playerId) => snapshot.rows.find((row) => row.id === playerId);

// Ile przybyło w samej erze (rounds[index]), a nie od początku gry
export const gainedIn = (rounds, index, playerId, key) =>
  rowOf(rounds[index], playerId)[key] - (index > 0 ? rowOf(rounds[index - 1], playerId)[key] : 0);

// Za co są punkty, w kolejności podliczania w finale
export const POINT_KINDS = [
  { key: "inventions", label: "Karty wynalazków", short: "Karty" },
  { key: "sequences", label: "Sekwencje", short: "Sekwencje" },
  { key: "tokens", label: "Żetony punktów", short: "Żetony" },
  { key: "quests", label: "Zadania naukowców", short: "Zadania" },
];
