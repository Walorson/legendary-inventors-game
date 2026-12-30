/* Statystyki rozgrywki do podsumowania: zwykłe funkcje bez Reacta. */

import { getPoints, teamLabel } from "./gameLogic";
import { t } from "../i18n";

// Co liczymy w trakcie gry (punkty i patenty wynikają ze stanu gracza):
//   items: użyte żetony, blocks: włożone klocki, finished: dokończone wynalazki,
//   sent: żetony i patenty wysłane gołębiem (tryb drużynowy)
const EMPTY = { items: 0, blocks: 0, finished: 0, sent: 0 };

export const createTally = (players) =>
  Object.fromEntries(players.map((player) => [player.id, EMPTY]));

export const addToTally = (tally, playerId, key, amount = 1) => ({
  ...tally,
  [playerId]: { ...tally[playerId], [key]: tally[playerId][key] + amount },
});

// Kolejność w klasyfikacji: punkty, a przy remisie więcej patentów
const compare = (a, b) => b.points.total - a.points.total || b.patents - a.patents;

const withPlaces = (rows) =>
  rows.map((row) => ({ ...row, place: 1 + rows.filter((other) => compare(other, row) < 0).length }));

const addUp = (list, keys) =>
  Object.fromEntries(keys.map((key) => [key, list.reduce((sum, entry) => sum + entry[key], 0)]));

// Kto walczy o zwycięstwo: gracze, a w trybie drużynowym całe drużyny (w kolorze pierwszego
// gracza). [{ id, name, color, members: gracze }]
export function entrantsOf(players) {
  if (players[0].group === null) {
    return players.map((player) => ({ id: player.id, name: player.name, color: player.color, members: [player] }));
  }
  const groups = [...new Set(players.map(({ group }) => group))].sort();
  return groups.map((group) => {
    const members = players.filter((player) => player.group === group);
    return { id: `team-${group}`, name: teamLabel(group), color: members[0].color, members };
  });
}

// Stan na koniec ery: { era, rows: [{ id, points, patents, items, blocks, finished, sent, place }] }.
// Wartości są od początku gry. Zupełny remis = to samo miejsce.
// teams: takie same wiersze z sumami drużyn (puste, gdy każdy gra dla siebie)
export function snapshotEra(era, players, tally) {
  const rows = players.map((player) => ({
    id: player.id,
    points: getPoints(player),
    patents: player.inventions.length,
    ...tally[player.id],
  }));
  const teams = entrantsOf(players)
    .filter(({ id }) => typeof id === "string")
    .map(({ id, members }) => {
      const own = rows.filter((row) => members.some((member) => member.id === row.id));
      return {
        id,
        ...addUp(own, ["patents", ...Object.keys(EMPTY)]),
        points: addUp(own.map(({ points }) => points), Object.keys(own[0].points)),
      };
    });
  return { era, rows: withPlaces(rows), teams: withPlaces(teams) };
}

// Wiersz gracza (id) albo drużyny ("team-1")
export const rowOf = (snapshot, id) => [...snapshot.rows, ...snapshot.teams].find((row) => row.id === id);

// Ile przybyło w samej erze (rounds[index]), a nie od początku gry
export const gainedIn = (rounds, index, playerId, key) =>
  rowOf(rounds[index], playerId)[key] - (index > 0 ? rowOf(rounds[index - 1], playerId)[key] : 0);

// Za co są punkty, w kolejności podliczania w finale
export const POINT_KINDS = [
  { key: "inventions", get label() { return t("Karty wynalazków"); }, get short() { return t("Karty"); } },
  { key: "sequence", get label() { return t("Sekwencja"); }, get short() { return t("Sekwencja"); } },
  { key: "tokens", get label() { return t("Żetony punktów"); }, get short() { return t("Żetony"); } },
  { key: "quests", get label() { return t("Zadania naukowców"); }, get short() { return t("Zadania"); } },
  { key: "forge", get label() { return t("Wykute żetony"); }, get short() { return t("Kuźnia"); } },
  { key: "leonardo", get label() { return t("Zdobycia Leonarda"); }, get short() { return t("Leonardo"); } },
];
