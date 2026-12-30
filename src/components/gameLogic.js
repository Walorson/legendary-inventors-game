/* Zasady gry: zwykłe funkcje bez Reacta.
   Biorą dane i zwracają nowe dane, niczego nie zmieniają w miejscu. */

import { findFlexSequences, findSequence, sequencePoints } from "./sequences";
import { inventionName, inventorName, t } from "../i18n";
import { random, uniqueId } from "../utilities/random";

// Zwraca `count` różnych, losowych elementów listy (tasowanie Fishera-Yatesa)
export function drawRandom(list, count) {
  const pool = [...list];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

/* ---------- Profesje ---------- */

// player.profession: "nobel" | "archivist" | "scientist" | "credit" | "shareholder" (data/professions.js)
// albo null, gdy tryb jest wyłączony
export const hasProfession = (player, profession) => player.profession === profession;

/* ---------- Zespoły wynalazców ---------- */

// Zamienia wybory z panelu tworzenia gry na drużyny (i tak samo na profesje): null (losowa) dostaje
// losową spośród tych, których nikt nie wybrał, więc każdy gracz ma inną.
export function resolveTeams(choices, teams) {
  const free = drawRandom(teams.filter((team) => !choices.includes(team)), teams.length);
  return choices.map((team) => team ?? free.pop());
}

// „Mieszane składy”: drużyny zostają przy swoich kolorach, ale wynalazców losują ze wspólnej puli
// wszystkich drużyn (everyone). Nikt się nie powtarza
const SQUAD = 4;
export function mixTeams(teams, everyone) {
  const pool = everyone.flatMap(({ inventors }) => inventors);
  const drawn = drawRandom(pool, SQUAD * teams.length);
  return teams.map(({ name, color }, i) => ({
    name,
    color,
    mixed: true,
    inventors: drawn.slice(SQUAD * i, SQUAD * (i + 1)),
  }));
}

// Nazwa gracza na danym miejscu (od 0). Ludzie i boty mają osobną numerację:
// "Gracz 1", "Bot 1", "Gracz 2"... bots: czy na danym miejscu gra bot,
// nickname: pseudonim z opcji, dostaje go pierwszy człowiek
export function seatName(seat, bots, nickname = "") {
  const number = bots.slice(0, seat + 1).filter((bot) => bot === bots[seat]).length;
  if (!bots[seat] && number === 1 && nickname.trim()) return nickname.trim();
  return `${bots[seat] ? t("Bot") : t("Gracz")} ${number}`;
}

// Model Inventor trzyma statystyki jako obiekt, a logika gry (wymagania wynalazków,
// klocki) jako tablicę. Kolejność taka jak na kartach (InventionCard):
// [elektryczność, chemia, mechanika, matematyka]
export const STAT_KEYS = ["electricity", "chemistry", "mechanics", "math"];
const toStatArray = (stats) => STAT_KEYS.map((key) => stats[key] ?? 0);
// i z powrotem, do wyświetlania na karcie: [1, 0, 2, 0] → { electricity: 1, chemistry: 0, ... }
export const toStatObject = (values) =>
  Object.fromEntries(STAT_KEYS.map((key, i) => [key, values[i] ?? 0]));

// W szybkiej grze zadania są warte połowę: 3, 6 i 9 zamiast 6, 12 i 18
const QUICK_QUESTS = 0.5;

// Wynalazcy gracza na podstawie wylosowanego zespołu.
// partialQuests: działa „Częściowe zadanie” (patrz questEarned); profession: profesja gracza
export const createInventors = (team, playerId, quick = false, partialQuests = false, profession = null) =>
  team.inventors.map((inventor, i) => {
    const stats = toStatArray(inventor.stats);
    return fitQuest({
      id: `${playerId}-${i + 1}`,
      name: inventor.name,
      team: team.color,
      model: inventor, // do wyświetlania karty (InventorCard)
      // aktualne statystyki (z ulepszeniami); modelu nie zmieniamy, bo ten sam zespół
      // może trafić do dwóch graczy
      stats,
      upgrades: stats.map(() => 0), // ile razy ulepszono każdą statystykę
      questReward: inventor.questReward * (quick ? QUICK_QUESTS : 1),
      nirvanaReward: quick ? QUICK_NIRVANA_REWARD : NIRVANA_REWARD,
      partialQuests,
      paid: 0, // przeplatanka: ile punktów z tego zadania wzięli już poprzedni właściciele
      asleep: false,
      ...RESTED,
    }, profession);
  });

// Ospałość, której nie ma wypoczęty wynalazca:
//   drowsy: Naukowiec, oświecony po pierwszej z dwóch pobudek
//   tired:  Kredyt senny, ile razy był użyty bez snu (0–2), a debt: ile spadła mu przez to każda statystyka
const RESTED = { drowsy: false, tired: 0, debt: null };

/* ---------- Zadanie wynalazcy i Oświecenie ---------- */

const fullQuest = (inventor) => toStatArray(inventor.model.quest);

// Naukowiec: o tyle ulepszeń łatwiejsze jest zadanie, ale zawsze zostaje co najmniej jedno.
// Odpadają po kolei najwyższe, czyli te, na które najtrudniej o żeton
const EASIER_QUEST = 4;
function easeQuest(quest, stats) {
  const goals = [...quest];
  const missing = () => goals.reduce((sum, goal, i) => sum + Math.max(0, goal - stats[i]), 0);
  for (let i = 0; i < EASIER_QUEST && missing() > 1; i++) {
    const highest = Math.max(...goals.filter((goal, stat) => goal > stats[stat]));
    goals[goals.findIndex((goal, stat) => goal === highest && goal > stats[stat])]--;
  }
  return goals;
}

// Nirwana (drugi poziom u Naukowca): całe zadanie z karty i jeszcze tyle ulepszeń w najniższych statystykach
const NIRVANA_EXTRA = 1;
function nirvanaQuest(quest) {
  const goals = [...quest];
  for (let i = 0; i < NIRVANA_EXTRA; i++) goals[goals.indexOf(Math.min(...goals))]++;
  return goals;
}

// Zadanie zależy od profesji obecnego właściciela (w Przeplatance się zmienia).
// nirvana: cel drugiego poziomu, tylko u Naukowca (u innych null)
function fitQuest(inventor, profession) {
  const quest = fullQuest(inventor);
  return profession === "scientist"
    ? { ...inventor, quest: easeQuest(quest, toStatArray(inventor.model.stats)), nirvana: nirvanaQuest(quest) }
    : { ...inventor, quest, nirvana: null };
}

// Zadanie do Oświecenia: do ilu trzeba podnieść każdą statystykę (0 = nie wymaga)
export const getQuest = (inventor) => inventor.quest;

const meets = (inventor, quest) => quest.every((goal, i) => inventor.stats[i] >= goal);

// Zadanie wykonane: wynalazca doznał Oświecenia
export const isEnlightened = (inventor) => meets(inventor, getQuest(inventor));

/* Nirwana:
     daje razem NIRVANA_REWARD razy tyle punktów co Oświecenie (w szybkiej grze QUICK_NIRVANA_REWARD),
     w chwili, gdy ktoś ją osiąga, budzi cały zespół (upgradeInventor),
     wzmacnia mu na stałe każdą statystykę (powerOf). Ospały po pierwszej pobudce jeszcze tego nie ma */
export const NIRVANA_REWARD = 3;
export const QUICK_NIRVANA_REWARD = 2;
export const NIRVANA_POWER = 1;
export const isNirvana = (inventor) => Boolean(inventor.nirvana) && meets(inventor, inventor.nirvana);

// Do czego wynalazca teraz dąży i ile punktów będzie wtedy razem za jego zadania
export const nextQuest = (inventor) =>
  inventor.nirvana && isEnlightened(inventor)
    ? { quest: inventor.nirvana, reward: inventor.nirvanaReward * inventor.questReward }
    : { quest: getQuest(inventor), reward: inventor.questReward };

/* Częściowe zadanie (funkcja eksperymentalna): każda statystyka podniesiona do celu daje od razu
   1/4 punktów zadania (w dół), a całe zadanie resztę. Statystyka, która od początku spełnia
   swój cel, niczego sama nie daje, bo nikt jej nie ukończył. */
export const questPart = (inventor) => (inventor.partialQuests ? Math.floor(inventor.questReward / 4) : 0);

// Ile punktów dało już to zadanie, licząc wszystkich właścicieli wynalazcy
export function questEarned(inventor) {
  if (isEnlightened(inventor)) return inventor.questReward * (isNirvana(inventor) ? inventor.nirvanaReward : 1);
  const start = toStatArray(inventor.model.stats);
  const done = getQuest(inventor).filter((goal, i) => goal > start[i] && inventor.stats[i] >= goal);
  return done.length * questPart(inventor);
}

// Ile z tego ma jego obecny właściciel
export const questPoints = (inventor) => questEarned(inventor) - inventor.paid;

/* ---------- Tryb drużynowy ---------- */

// group: numer drużyny gracza (1 albo 2), null = każdy gra dla siebie.
// Drużyny są zawsze równe, więc graczy jest dokładnie czterech
export const TEAM_NUMBERS = [1, 2];
export const TEAM_SEATS = 4;
export const isMate = (player, other) =>
  player.group !== null && player.group === other.group && player.id !== other.id;

// Gracz na miejscu `seat` przechodzi do drużyny `group` (null = na razie bez drużyny). W pełnej
// drużynie zamienia się miejscem z kimś z niej, najchętniej z botem (bots[i]). Zwraca nowe numery
export function swapGroups(groups, seat, group, bots) {
  if (groups[seat] === group) return groups;
  const others = groups.flatMap((entry, i) => (entry === group ? [i] : []));
  const isFull = group !== null && others.length >= TEAM_SEATS / 2;
  const partner = isFull ? (others.findLast((i) => bots[i]) ?? others.at(-1)) : null;
  return groups.map((entry, i) => {
    if (i === seat) return group;
    return i === partner ? groups[seat] : entry;
  });
}

// Przed startem gracze bez drużyny ("–") losowo zajmują wolne miejsca. To samo robi serwer (server/rooms.js)
export function fillGroups(groups) {
  const filled = [...groups];
  const undecided = groups.flatMap((group, i) => (group === null ? [i] : []));
  drawRandom(undecided, undecided.length).forEach((i) => {
    filled[i] = TEAM_NUMBERS.find((number) => filled.filter((entry) => entry === number).length < TEAM_SEATS / 2);
  });
  return filled;
}

// Kolejność miejsc, w której drużyny grają na zmianę; zaczyna drużyna pierwszego miejsca.
// To samo robi serwer przed startem gry sieciowej (server/rooms.js)
export function alternateSeats(groups) {
  const seats = groups.map((_, i) => i);
  const first = seats.filter((i) => groups[i] === groups[0]);
  const second = seats.filter((i) => groups[i] !== groups[0]);
  return first.flatMap((seat, i) => (second[i] === undefined ? [seat] : [seat, second[i]]));
}

export const teamLabel = (number) => t("Drużyna {number}", { number });

export const teamPoints = (players, group) =>
  total(players.filter((player) => player.group === group).map((player) => getPoints(player).total));

// Ile żetonów gracz może wysłać w jednej erze; patenty bez limitu
export const GIFTS_PER_ERA = 2;
export const giftsLeft = (player, era) => Math.max(0, GIFTS_PER_ERA - (player.gifts[era] ?? 0));

// Poczta gołębia: żeton (itemId) albo patent (inventionId) przechodzi do gracza z drużyny
// era: do limitu której ery liczy się wysłany żeton
export function sendGift(players, fromId, toId, { itemId, inventionId, era }) {
  const from = players.find((player) => player.id === fromId);
  const items = from.equipment.filter((item) => item.id === itemId);
  const patents = from.inventions.filter((invention) => invention.id === inventionId);
  return players.map((player) => {
    if (player.id === fromId) {
      return {
        ...player,
        equipment: player.equipment.filter((item) => !items.includes(item)),
        inventions: player.inventions.filter((invention) => !patents.includes(invention)),
        gifts: { ...player.gifts, [era]: (player.gifts[era] ?? 0) + items.length },
      };
    }
    if (player.id !== toId) return player;
    return {
      ...player,
      equipment: [...player.equipment, ...items],
      inventions: [...player.inventions, ...patents],
    };
  });
}

/* ---------- Pomoc dla przegrywających ---------- */

// Po każdej erze oprócz ostatniej ostatni gracz (zwykła gra) wybiera z HELP_TYPES dwa różne
// żetony, a w trybie drużynowym każdy z przegrywającej drużyny dostaje jeden losowy.
// Szybka gra bez drużyn tego nie ma.
export const HELP_CHOICE = 2;
export const HELP_TYPES = ["upgrade-2", "upgrade-3", "upgrade-4", "coffee", "any-points", "chain"];

// Wybrane rodzaje żetonów; niemożliwe i powtórzone numery odpadają
export const getHelpTypes = (picks) =>
  [...new Set(Array.isArray(picks) ? picks : [])]
    .filter((index) => Number.isInteger(index) && index in HELP_TYPES)
    .slice(0, HELP_CHOICE)
    .map((index) => HELP_TYPES[index]);

// Kto dostaje żetony: { ids: gracze, group: numer drużyny albo null }.
// Przy remisie na końcu dostają wszyscy ostatni, a gdy remisują wszyscy, nikt (null)
export function getHelp(players, quick) {
  const teamPlay = players[0].group !== null;
  if (quick && !teamPlay) return null;
  const scores = players.map((player) =>
    teamPlay ? teamPoints(players, player.group) : getPoints(player).total
  );
  const lowest = Math.min(...scores);
  if (scores.every((score) => score === lowest)) return null;
  const last = players.filter((_, i) => scores[i] === lowest);
  return {
    ids: last.map(({ id }) => id),
    group: teamPlay ? last[0].group : null,
  };
}

// gifts: [{ playerId, items }]
export const giveItems = (players, gifts) =>
  players.map((player) => {
    const items = gifts.find(({ playerId }) => playerId === player.id)?.items;
    return items ? { ...player, equipment: [...player.equipment, ...items] } : player;
  });

/* ---------- Szybka gra ---------- */

// Po każdej erze gracz podnosi o 1 tyle różnych statystyk swoich wynalazców
const GROWTH_POINTS = 2;
const MAX_STAT = 4;

export const canGrow = (inventor, statIndex) => inventor.stats[statIndex] < MAX_STAT;

// Ile ulepszeń gracz może teraz zrobić (mniej, gdy prawie wszystko jest już na maksimum)
export const growthLimit = (player) =>
  Math.min(
    GROWTH_POINTS,
    total(player.inventors.map(({ stats }) => stats.filter((value) => value < MAX_STAT).length))
  );

// picks: [[numer wynalazcy, numer statystyki]]; niemożliwe i powtórzone odpadają
export function growInventors(players, playerId, picks) {
  const seen = new Set();
  return (Array.isArray(picks) ? picks : []).slice(0, GROWTH_POINTS).reduce((current, pick) => {
    const [index, statIndex] = Array.isArray(pick) ? pick : [];
    const inventor = current.find((player) => player.id === playerId)?.inventors[index];
    const key = `${index}-${statIndex}`;
    if (!inventor || !(statIndex in STAT_KEYS) || seen.has(key) || !canGrow(inventor, statIndex)) return current;
    seen.add(key);
    return upgradeInventor(current, playerId, inventor.id, statIndex);
  }, players);
}

/* ---------- Przeplatanka ---------- */

// Co erę każdy zestaw naukowców przechodzi do innego gracza. Zwraca, od kogo (indeks) dostaje
// swój nowy zestaw każdy gracz; nikt nie zostaje przy swoim
export function drawPassing(count) {
  const seats = Array.from({ length: count }, (_, i) => i);
  let sources;
  do sources = drawRandom(seats, count);
  while (sources.some((source, i) => source === i));
  return sources;
}

// Zestawy idą z ulepszeniami i przychodzą wypoczęte. Za wykonane zadanie (albo jego część) ma punkty
// ten, kto je dokończył (player.doneQuests), a następny właściciel naukowca już ich nie dostaje (paid).
// rewardedTo: kto ostatni dokończył całe zadanie
export function passInventors(players, sources) {
  return players.map((player, i) => {
    const from = players[sources[i]];
    return {
      ...player,
      doneQuests: [...player.doneQuests, ...player.inventors.filter((inventor) => questPoints(inventor) > 0)],
      inventors: from.inventors.map((inventor) => {
        // u nowego gracza zadanie może być łatwiejsze albo trudniejsze (Naukowiec)
        const passed = fitQuest({ ...inventor, asleep: false, ...RESTED }, player.profession);
        return {
          ...passed,
          team: player.theme ?? inventor.team, // mieszane składy: karta zawsze w kolorze gracza
          paid: questEarned(passed),
          rewardedTo: questPoints(inventor) > 0 && isEnlightened(inventor) ? from.name : inventor.rewardedTo,
        };
      }),
    };
  });
}

/* ---------- Punkty zwycięstwa ---------- */

// Karta wynalazku jest warta tyle punktów, który to numer ery (era 1 = 1, era 2 = 2...),
// a po wygranej w kasynie dwa razy więcej (boost, patrz settleSpin)
export const inventionPoints = (invention) => invention.era * (invention.boost ?? 1);

const total = (list) => list.reduce((sum, value) => sum + value, 0);

// Żeton punktów zwycięstwa liczy się, dopóki leży przodem do góry. Odwrócony jest
// ulepszeniem 1 (jak każdy żeton), więc punktów wtedy nie daje.
export const getItemPoints = (item) => (item.flipped ? 0 : (item.points ?? 0));

/* Sekwencja numerów kategorii (zasady w sequences.js) */

// Łańcuch działa sam, dopóki leży przodem do góry
const activeChains = (player) =>
  player.equipment.filter((item) => item.type === "chain" && !item.flipped);

export const getCardNumbers = (player) => player.inventions.map(({ category }) => category);

// Sekwencje gracza, każda to [{ number, chain }]: najwyżej jedna, a w szybkiej grze
// (player.flexSequences) może ich być kilka
export function getSequences(player) {
  const numbers = getCardNumbers(player);
  const chains = activeChains(player).length;
  if (player.flexSequences) return findFlexSequences(numbers, chains, hasProfession(player, "archivist"));
  const steps = findSequence(numbers, chains);
  return steps.length > 0 ? [steps] : [];
}

const pointsForSteps = (player, steps) =>
  sequencePoints(steps, player.flexSequences, hasProfession(player, "archivist"));

// Co uzupełnia dany łańcuch: { number, steps, points } albo null.
// Pierwszy łańcuch w ekwipunku zajmuje najniższą lukę, następny kolejną
export function getChainFill(player, itemId) {
  const fills = getSequences(player).flatMap((steps) =>
    steps
      .filter(({ chain }) => chain)
      .map(({ number }) => ({ number, steps, points: pointsForSteps(player, steps) }))
  );
  return fills[activeChains(player).findIndex((item) => item.id === itemId)] ?? null;
}

// Nobel: punkty za wszystkie zdobycia Leonarda (leonardos: za każde wylosowane osobno)
const leonardoPoints = ({ leonardos = [] }) => total(leonardos);

// Za co gracz ma punkty, od najcenniejszych: karty wynalazków, sekwencje, żetony, zadania,
// żetony wykute w kuźni i zdobycia Leonarda (Nobel).
// Liczone z tego, co gracz ma, więc puli nie trzeba osobno zapisywać.
// partial: na razie część zadania („Częściowe zadanie”)
//   [{ id, type: "invention" | "sequence" | "token" | "quest" | "forge" | "leonardo", name, points, era?, boost?, steps?, item?, partial? }]
export function getPointSources(player) {
  const inventions = player.inventions.map((invention) => ({
    id: `invention-${invention.id}`,
    type: "invention",
    name: inventionTitle(invention),
    era: invention.era,
    boost: invention.boost,
    points: inventionPoints(invention),
  }));
  // ten sam naukowiec może być tu dwa razy: w Przeplatance wrócił i zrobił dalszą część zadania
  const quests = [...player.doneQuests, ...player.inventors]
    .map((inventor, i) => ({
      id: `quest-${inventor.id}-${i}`,
      type: "quest",
      name: inventorName(inventor.name),
      points: questPoints(inventor),
      partial: !isEnlightened(inventor),
    }))
    .filter(({ points }) => points > 0);
  const tokens = player.equipment
    .filter((item) => getItemPoints(item) > 0)
    .map((item) => ({
      id: `token-${item.id}`,
      type: "token",
      name: item.name,
      item,
      points: getItemPoints(item),
    }));
  const sequences = getSequences(player).map((steps) => ({
    id: `sequence-${steps[0].number}`,
    type: "sequence",
    name: t("Sekwencja"),
    steps,
    points: pointsForSteps(player, steps),
  }));
  const forged = player.forged.length === 0 ? [] : [{
    id: "forge",
    type: "forge",
    name: t("Wykute żetony: {count}", { count: player.forged.length }),
    points: total(player.forged),
  }];
  const leonardo = !player.leonardos?.length ? [] : [{
    id: "leonardo",
    type: "leonardo",
    name: t("Zdobycia Leonarda da Vinci: {count}", { count: player.leonardos.length }),
    points: leonardoPoints(player),
  }];
  return [...quests, ...sequences, ...inventions, ...tokens, ...forged, ...leonardo].sort((a, b) => b.points - a.points);
}

// Same sumy punktów: bot i tabela liczą je bardzo często, więc bez nazw i kolejności
export function getPoints(player) {
  const quest = (sum, inventor) => sum + Math.max(0, questPoints(inventor));
  const inventions = total(player.inventions.map(inventionPoints));
  const quests = player.inventors.reduce(quest, player.doneQuests.reduce(quest, 0));
  const tokens = total(player.equipment.map(getItemPoints));
  const sequence = total(getSequences(player).map((steps) => pointsForSteps(player, steps)));
  const forge = total(player.forged);
  const leonardo = leonardoPoints(player);
  return {
    inventions, sequence, tokens, quests, forge, leonardo,
    total: inventions + sequence + tokens + quests + forge + leonardo,
  };
}

/* ---------- Sen wynalazców ---------- */

const updateInventors = (players, playerId, update) =>
  players.map((player) =>
    player.id === playerId ? { ...player, inventors: update(player.inventors) } : player
  );

const sleep = (inventor) => ({ ...inventor, asleep: true, ...RESTED });

// Wynalazca zasypia: płytka się obraca i nie można go wybrać
export const putToSleep = (players, playerId, inventorId) =>
  updateInventors(players, playerId, (inventors) =>
    inventors.map((inventor) => (inventor.id === inventorId ? sleep(inventor) : inventor))
  );

/* Statystyki, z którymi wynalazca teraz pracuje. Ulepszenia i zadanie zawsze liczą się z inventor.stats,
   ale ospały wkłada mniej klocków: u Naukowca tyle, ile miał na początku gry, a przy Kredycie sennym
   bez tego, co stracił po poprzednich użyciach. W Nirwanie każda statystyka jest o NIRVANA_POWER mocniejsza */
export function powerOf(inventor) {
  if (inventor.drowsy) return toStatArray(inventor.model.stats);
  if (isNirvana(inventor)) return inventor.stats.map((value) => value + NIRVANA_POWER);
  if (!inventor.debt) return inventor.stats;
  return inventor.stats.map((value, i) => Math.max(0, value - inventor.debt[i]));
}

// Pobudka coś mu da: śpi albo jest ospały
export const needsWaking = (inventor) => inventor.asleep || inventor.drowsy || inventor.tired > 0;

/* Kredyt senny: wynalazca zasypia dopiero po trzecim użyciu.
   Pierwsze nic nie kosztuje: staje się tylko ospały (1. stopień).
   Po drugim gracz wybiera statystykę, która spada mu o 1 aż do pobudki (2. stopień).
   Przy trzecim część jego klocków wypada, a potem zasypia */
const MAX_TIRED = 2;
export const SLIP_CHANCE = [0, 0, 0.25]; // szansa każdego klocka, że wypadnie, według stopnia ospałości

// Które statystyki można mu odjąć za to użycie (indeksy); pusta lista: nic nie traci
export const lossesOf = (player, inventor) =>
  hasProfession(player, "credit") && inventor.tired === 1
    ? powerOf(inventor).flatMap((value, i) => (value > 0 ? [i] : []))
    : [];

// Użyty wynalazca zasypia albo (Kredyt senny) staje się bardziej ospały. loss: którą statystykę traci
export function tireInventor(players, playerId, inventorId, loss) {
  const player = players.find(({ id }) => id === playerId);
  return updateInventors(players, playerId, (inventors) =>
    inventors.map((inventor) => {
      if (inventor.id !== inventorId) return inventor;
      if (!hasProfession(player, "credit") || inventor.tired >= MAX_TIRED) return sleep(inventor);
      const tired = { ...inventor, tired: inventor.tired + 1 };
      if (inventor.tired === 0) return tired;
      if (!lossesOf(player, inventor).includes(loss)) return sleep(inventor);
      tired.debt = STAT_KEYS.map((_, i) => (i === loss ? 1 : 0));
      // bez żadnej statystyki nie ma już po co czuwać
      return powerOf(tired).some((value) => value > 0) ? tired : sleep(inventor);
    })
  );
}

// Ile klocków każdej statystyki wypadnie ospałemu. draws: liczby 0–1, po jednej na klocek
export function slippedBlocks({ tired }, contribution, draws) {
  let block = 0;
  return contribution.map(
    (count) => Array.from({ length: count }, () => draws[block++]).filter((draw) => draw < SLIP_CHANCE[tired]).length
  );
}

/* ---------- Ulepszanie wynalazców ---------- */

// Co robi żeton po przeciągnięciu:
//   "upgrade" – na statystykę mojego wynalazcy, w każdej chwili
//   "coffee"  – na mojego wynalazcę, tylko w mojej turze: budzi wszystkich śpiących
//   "bonus"   – na wynalazek, tylko w mojej turze: dwa dowolne klocki
// Odwrócony żeton to zawsze ulepszenie 1. Żetonu punktów i łańcucha się nie używa:
// działają same, dopóki się je ma (null).
export function getItemAction(item) {
  if (getUpgradeValue(item) !== null) return "upgrade";
  if (item.type === "coffee") return "coffee";
  if (item.type === "any-points") return "bonus";
  return null;
}

// Żetony działające tylko w turze właściciela
export const isTurnOnlyAction = (action) => action === "coffee" || action === "bonus";

// Ile klocków dokłada żeton "Dwa dowolne punkty wynalazku"; Udziałowcowi dwa razy tyle
const BONUS_BLOCKS = 2;
export const bonusBlocks = (player) => BONUS_BLOCKS * (hasProfession(player, "shareholder") ? 2 : 1);

// Udziałowiec: raz na erę może w jednej turze użyć dwóch wynalazców, każdego na innym wynalazku.
// player.doubledIn: era, w której już to zrobił
export const hasDoubleMove = (player, era) => hasProfession(player, "shareholder") && player.doubledIn !== era;

// Czy w tej turze może jeszcze użyć wynalazcy. placed: id wynalazków, na których w niej pracował
export const canUseMore = (player, placed, era) =>
  placed.length === 0 || (placed.length === 1 && hasDoubleMove(player, era));

// Po użyciu wynalazcy: drugi w tej samej turze zużywa podwójny ruch tej ery
export const noteDoubleMove = (players, playerId, placed, era) =>
  placed.length < 2
    ? players
    : players.map((player) => (player.id === playerId ? { ...player, doubledIn: era } : player));

// Pobudka (kawa albo tura odpoczynku). Oświecony u Naukowca budzi się dopiero za drugim razem,
// a po pierwszym jest ospały
export const wake = (inventor) =>
  needsWaking(inventor)
    ? { ...inventor, asleep: false, ...RESTED, drowsy: Boolean(inventor.asleep && inventor.nirvana && isEnlightened(inventor)) }
    : inventor;

export const wakeAll = (players, playerId) =>
  updateInventors(players, playerId, (inventors) => inventors.map(wake));

export const allAsleep = (player) => player.inventors.every((inventor) => inventor.asleep);

// Na jaką wartość żeton podnosi statystykę: ulepszenia idą po kolei,
// więc 2 pasuje tylko do 1, 3 do 2, a 4 do 3. Odwrócony żeton to zawsze 1 (z 0 na 1). Żetony bez ulepszenia zwracają null.
export function getUpgradeValue(item) {
  if (item.flipped) return FLIPPED_UPGRADE;
  if (item.type?.startsWith("upgrade")) return item.value ?? null;
  return null;
}

// Które statystyki wynalazcy da się ulepszyć tym żetonem (indeksy)
export const upgradableStats = (inventor, value) =>
  value == null
    ? []
    : inventor.stats.flatMap((current, i) => (current === value - 1 ? [i] : []));

// Na stałe (do końca gry) podnosi statystykę wynalazcy o 1.
// Kto osiąga Nirwanę, ten od razu całkiem budzi cały swój zespół
export const upgradeInventor = (players, playerId, inventorId, statIndex) =>
  updateInventors(players, playerId, (inventors) => {
    const before = inventors.find(({ id }) => id === inventorId);
    const after = {
      ...before,
      stats: before.stats.map((v, i) => (i === statIndex ? v + 1 : v)),
      upgrades: before.upgrades.map((n, i) => (i === statIndex ? n + 1 : n)),
    };
    const next = inventors.map((inventor) => (inventor === before ? after : inventor));
    return isNirvana(after) && !isNirvana(before)
      ? next.map((inventor) => ({ ...inventor, asleep: false, ...RESTED }))
      : next;
  });

// Ile wynalazków leży na stole w każdej erze: przy 2 graczach 6, przy 5 graczach 9,
// a w szybkiej grze o jeden więcej, niż jest graczy (ostatni wynalazek ery nie powstaje)
export const boardSize = (playerCount, quick = false) => (quick ? 1 : 4) + playerCount;

const REWARD_ITEMS = 2;

// Tasuje żetony tak, żeby na jednej karcie nie leżały dwa takie same (o ile się da)
function shuffleTokens(tokens) {
  let shuffled = tokens;
  for (let attempt = 0; attempt < 60; attempt++) {
    shuffled = drawRandom(tokens, tokens.length);
    const repeats = shuffled.some(
      ({ type }, i) => i % REWARD_ITEMS > 0 && type === shuffled[i - 1].type
    );
    if (!repeats) break;
  }
  return shuffled;
}

// Rozkłada wynalazki na planszy i od razu przydziela każdemu żetony-nagrody,
// żeby gracze widzieli, co dostaną za ukończenie.
// tokens: żetony tej ery (co najmniej po REWARD_ITEMS na kartę), każdy leży tylko raz
export function dealBoard(inventions, count, tokens) {
  const shuffled = shuffleTokens(tokens);
  return layBoard(drawRandom(inventions, count), shuffled);
}

// Żeton gotowy do gry: własne id, przodem do góry
export const newToken = (token) => ({ ...token, id: uniqueId("item"), flipped: false });

// Kładzie podane wynalazki po kolei, każdy z kolejnymi REWARD_ITEMS żetonami
export function layBoard(inventions, tokens) {
  return inventions.map((invention, i) => ({
    ...invention,
    // kto włożył klocki: dla każdej z 4 statystyk lista id graczy, po jednym na pole
    filled: invention.requirements.map(() => []),
    rewardItems: tokens.slice(i * REWARD_ITEMS, (i + 1) * REWARD_ITEMS).map(newToken),
  }));
}

/* Eureka (secret): wymagań i żetonów-nagród nie widać aż do ukończenia wynalazku. Klocki wkłada się
   w ciemno, a te, które się nie zmieszczą, przepadają. Wszyscy widzą, kto, gdzie i co próbował
   włożyć i co z tego weszło (blindResult), a co turę odkrywa się jedno wymagane pole (revealSlot).
     known: ile pierwszych pól każdej statystyki już odkryto
     full:  statystyki, w których coś się nie zmieściło, więc na pewno są pełne */

const FIRST_REVEALS = 3; // na tylu losowych kartach od początku ery widać po jednym polu

export const makeSecret = (board) => {
  const secret = board.map((invention) => ({
    ...invention,
    secret: true,
    known: STAT_KEYS.map(() => 0),
    full: STAT_KEYS.map(() => false),
  }));
  const chosen = drawRandom(secret, FIRST_REVEALS).map(({ id }) => id);
  return secret.map((invention) => (chosen.includes(invention.id) ? showSlot(invention, random()) : invention));
};

// Statystyki, w których jest jeszcze nieodkryte wolne pole; każda tyle razy, ile ma takich pól
const hiddenSlots = ({ requirements, filled, known }) =>
  requirements.flatMap((count, i) => Array(Math.max(0, count - Math.max(filled[i].length, known[i]))).fill(i));

// Odkrywa następne wolne pole losowej statystyki, a z nim te przed nim (co w nie weszło, każdy już
// widział). draw: liczba 0–1
function showSlot(invention, draw) {
  const hidden = hiddenSlots(invention);
  const stat = hidden[Math.floor(draw * hidden.length)];
  return {
    ...invention,
    known: invention.known.map((count, i) =>
      i === stat ? Math.max(count, invention.filled[i].length) + 1 : count
    ),
  };
}

// Początek tury: jedno pole na losowej karcie. draws: dwie liczby 0–1 (karta i pole), wylosowane
// wcześniej, więc w sieci u wszystkich takie same. Ostatni wynalazek ery i tak nie powstanie
export function revealSlot(board, [card, slot]) {
  const hidden = board.filter((invention) => invention?.secret && hiddenSlots(invention).length > 0);
  if (hidden.length === 0 || board.filter(Boolean).length <= 1) return board;
  const chosen = hidden[Math.floor(card * hidden.length)];
  return board.map((invention) => (invention === chosen ? showSlot(invention, slot) : invention));
}

// Pól na notatki jest w każdym rzędzie tyle samo, żeby nic nie zdradzały (największe wymaganie to 5).
// Włożone klocki widać tylko w odkrytych polach
export const NOTE_SLOTS = 5;
export const hideNeeds = (invention) => ({
  ...invention,
  requirements: STAT_KEYS.map(() => NOTE_SLOTS),
  filled: invention.filled.map((category, i) => category.slice(0, invention.known[i])),
});

// Co weszło z próby włożenia: dla każdej użytej statystyki { stat: numer, tried, count, slipped }
// slipped: ile klocków się zmieściło, ale wypadło ospałemu (slippedBlocks)
export const blindResult = (invention, stats, slipped) =>
  getContribution(invention, stats).flatMap((count, stat) => {
    const lost = slipped?.[stat] ?? 0;
    return stats[stat] > 0 ? [{ stat, tried: stats[stat], count: count - lost, slipped: lost }] : [];
  });

// Nagrody za wynalazek: jego karta i żetony przydzielone mu na planszy
function createRewards(invention) {
  const { rewardItems = [], ...card } = invention;
  return [
    { type: "invention", id: uniqueId("card"), invention: { ...card, filled: undefined, secret: false, known: undefined, full: undefined } },
    ...rewardItems.map((item) => ({ type: "item", id: uniqueId("reward"), item })),
  ];
}

// Ile klocków włożył każdy gracz: { [playerId]: liczba }
export function countContributions(invention) {
  const counts = {};
  for (const category of invention.filled) {
    for (const playerId of category) counts[playerId] = (counts[playerId] ?? 0) + 1;
  }
  return counts;
}

// Udziały procentowe, od największego: [{ playerId, count, share }]
export function getShares(invention) {
  const slots = total(invention.requirements);
  return Object.entries(countContributions(invention))
    .map(([playerId, count]) => ({
      playerId: Number(playerId),
      count,
      share: slots ? count / slots : 0,
    }))
    .sort((a, b) => b.count - a.count);
}

// Kolejność wybierania nagród:
// 1. większy udział wybiera wcześniej,
// 2. przy remisie rozstrzyga znacznik Leonarda da Vinci (dostaje go ten, kto położył
//    ostatni klocek): najpierw jego posiadacz, potem kolejni gracze zgodnie z numerami,
//    licząc od niego w kółko (np. Leonardo u gracza 3 z 4: 3, 4, 1, 2).
export function getPickOrder(invention, leonardoId, players) {
  const leonardoIndex = players.findIndex((player) => player.id === leonardoId);
  const distance = (playerId) => {
    const index = players.findIndex((player) => player.id === playerId);
    return (index - leonardoIndex + players.length) % players.length;
  };

  return getShares(invention)
    .sort((a, b) => b.count - a.count || distance(a.playerId) - distance(b.playerId))
    .map(({ playerId }) => playerId);
}

export function startRewardRound(invention, leonardoId, players) {
  return {
    invention,
    rewards: createRewards(invention),
    pickOrder: getPickOrder(invention, leonardoId, players),
    picks: {}, // rewardId -> playerId
  };
}

/* ---------- Wkładanie klocków ---------- */

// Ile pól każdej statystyki jest jeszcze wolnych
export const emptySlots = (invention) =>
  invention.requirements.map((count, i) => count - invention.filled[i].length);

// Czy wynalazca ma co włożyć do wynalazku. Do ukrytego może próbować zawsze: czy coś się
// zmieści, nie wiadomo
export const canTry = (invention, inventor) =>
  powerOf(inventor).some(
    (value, i) => value > 0 && (invention.secret || invention.requirements[i] > invention.filled[i].length)
  );

// Czy któryś obudzony wynalazca gracza może dołożyć choć jeden klocek do wynalazku na planszy.
// placed: wynalazki, na których w tej turze już pracował (Udziałowiec)
export const canAnyoneContribute = (player, board, placed = []) =>
  player.inventors.some(
    (inventor) =>
      !inventor.asleep &&
      board.some((invention) => invention && !placed.includes(invention.id) && canTry(invention, inventor))
  );

export const isInventionComplete = ({ requirements, filled }) =>
  requirements.every((count, i) => count === filled[i].length);

// Ile klocków wynalazca włoży w każdą statystykę: tyle, ile ma punktów,
// ale nie więcej niż jest wolnych pól
export const getContribution = (invention, stats) =>
  emptySlots(invention).map((empty, i) => Math.min(empty, stats[i] ?? 0));

export const contributionSize = total;

// Wkłada klocki gracza do wynalazku na planszy; zwraca nową planszę
// Ukryty wynalazek pamięta też, które statystyki okazały się pełne (full)
// slipped: ile klocków każdej statystyki wypadło (slippedBlocks)
export function placeBlocks(board, inventionId, playerId, stats, slipped) {
  return board.map((invention) => {
    if (invention?.id !== inventionId) return invention;
    const contribution = getContribution(invention, stats);
    return {
      ...invention,
      ...(invention.secret && {
        full: invention.full.map((full, i) => full || (stats[i] ?? 0) > contribution[i]),
      }),
      filled: invention.filled.map((category, i) => [
        ...category,
        ...Array(contribution[i] - (slipped?.[i] ?? 0)).fill(playerId),
      ]),
    };
  });
}

// Czyja jest teraz kolej wybierać (null, gdy wszyscy wybrali albo nagrody się skończyły)
export function getCurrentPicker(round) {
  const picked = Object.keys(round.picks).length;
  if (picked >= round.rewards.length) return null;
  return round.pickOrder[picked] ?? null;
}

export function pickReward(round, playerId, rewardId) {
  if (getCurrentPicker(round) !== playerId || round.picks[rewardId]) return round;
  return { ...round, picks: { ...round.picks, [rewardId]: playerId } };
}

// Jedyny uczestnik zabiera wszystkie nagrody
export function takeAllRewards(round, playerId) {
  const picks = Object.fromEntries(round.rewards.map((reward) => [reward.id, playerId]));
  return { ...round, picks };
}

// Wynalazek zrobiła sama jedna drużyna: nagrodę, której nikt nie wybrał, dostaje ten,
// kto miał największy udział (wybierał jako pierwszy). Zwraca jego id albo null
export function getTeamBonusId(round, players) {
  const [first, ...rest] = round.pickOrder.map((id) => players.find((player) => player.id === id));
  const isTeamWork = rest.length > 0 && rest.every((player) => isMate(first, player));
  return isTeamWork && round.rewards.length > round.pickOrder.length ? first.id : null;
}

export function giveTeamBonus(round, players) {
  const bonusId = getTeamBonusId(round, players);
  if (bonusId === null) return round;
  const picks = Object.fromEntries(leftoverRewards(round).map((reward) => [reward.id, bonusId]));
  return { ...round, picks: { ...round.picks, ...picks } };
}

export const isRoundFinished = (round) => getCurrentPicker(round) === null;

// Nagrody, których nikt nie wybrał (mniej chętnych niż nagród): trafią do odrzuconych
export const leftoverRewards = (round) =>
  round.rewards.filter((reward) => round.picks[reward.id] === undefined);

// Nobel: raz na erę dostaje losowe punkty za zdobycie Leonarda, czyli gdy dokończy wynalazek, a Leonarda miał
// kto inny. player.nobelIn: era, w której już je dostał
export const canWinNobel = (player, leonardoId, era) =>
  hasProfession(player, "nobel") && leonardoId !== player.id && player.nobelIn !== era;
const NOBEL_POINTS = [3, 4, 5];
const QUICK_NOBEL_POINTS = [1, 2, 3]; // w szybkiej grze wynalazki kończą się częściej, a punktów jest mniej
export const drawNobelPoints = (quick = false) => drawRandom(quick ? QUICK_NOBEL_POINTS : NOBEL_POINTS, 1)[0];

// Dodaje wybrane nagrody do graczy: karty do wynalazków, przedmioty do ekwipunku
// round.nobel (opcjonalnie): { playerId, points, era } za Leonarda
export function giveRewards(players, round) {
  return players.map((winner) => {
    let player = winner;
    if (round.nobel?.playerId === winner.id) {
      player = {
        ...winner,
        leonardos: [...(winner.leonardos ?? []), round.nobel.points],
        nobelIn: round.nobel.era,
      };
    }
    const won = round.rewards.filter((reward) => round.picks[reward.id] === player.id);
    if (won.length === 0) return player;

    return {
      ...player,
      // ukończony wynalazek staje się patentem z nazwiskiem wynalazcy
      inventions: [
        ...player.inventions,
        ...won
          .filter((r) => r.type === "invention")
          .map((r) => ({ ...r.invention, patentedBy: player.name })),
      ],
      equipment: [
        ...player.equipment,
        ...won.filter((r) => r.type === "item").map((r) => r.item),
      ],
    };
  });
}

// Zdejmuje wynalazek z planszy; jego pole zostaje puste, reszta się nie przesuwa
export const removeFromBoard = (board, inventionId) =>
  board.map((invention) => (invention?.id === inventionId ? null : invention));

/* ---------- Żetony ---------- */

// Każdy żeton po odwróceniu działa jak punkt ulepszania o tej wartości
export const FLIPPED_UPGRADE = 1;

// Ulepszenie do `value`; pasuje tylko do statystyki o jeden niższej
export const upgradeLabel = (value) => 
  t("Ulepszenie {value} (z {from} na {value})", { value, from: value - 1 });

export const getItemLabel = (item) =>
  item.flipped ? upgradeLabel(FLIPPED_UPGRADE) : item.name;

const updateEquipment = (players, playerId, update) =>
  players.map((player) =>
    player.id === playerId ? { ...player, equipment: update(player.equipment) } : player
  );

// Odwraca żeton na drugą stronę (i z powrotem, dopóki nie zostanie użyty)
export const flipItem = (players, playerId, itemId) =>
  updateEquipment(players, playerId, (equipment) =>
    equipment.map((item) =>
      item.id === itemId ? { ...item, flipped: !item.flipped } : item
    )
  );

// Zużywa żeton: znika z ekwipunku
export const spendItem = (players, playerId, itemId) =>
  updateEquipment(players, playerId, (equipment) =>
    equipment.filter((item) => item.id !== itemId)
  );

/* ---------- Brak zmian (funkcja eksperymentalna) ---------- */

// Z końcem tury gracza znikają jego nieużyte żetony. Żetony punktów i łańcuchy działają same,
// dopóki się je ma, więc nieodwrócone zostają
export const expiringItems = (player) => player.equipment.filter((item) => getItemAction(item) !== null);

export const dropItems = (players, playerId, items) =>
  updateEquipment(players, playerId, (equipment) =>
    equipment.filter(({ id }) => !items.some((item) => item.id === id))
  );

/* ---------- Kuźnia (funkcja eksperymentalna) ---------- */

// Z dwóch ulepszeń powstaje jedno o sumie ich wartości, najwyżej 5: 1+1=2, 1+2=3, 2+3=5…
// Liczy się strona, która leży do góry, więc każdy odwrócony żeton to 1.
// Wykuty żeton (forged) nie nadaje się już do dalszego kucia.
const FORGE_MAX = 5;

const forgeValue = (item) => (item && !item.forged ? getUpgradeValue(item) : null);

// Wartość ulepszenia z tych dwóch żetonów albo null, gdy nic z nich nie będzie
export function getForgedValue(first, second) {
  const [a, b] = [forgeValue(first), forgeValue(second)];
  if (a === null || b === null || first.id === second.id || a + b > FORGE_MAX) return null;
  return a + b;
}

// Przepisy możliwe z tego, co gracz ma, od najniższego ulepszenia:
// [{ id: "1+2", value: 3, items: [żeton, żeton] }]. Jest ich najwyżej sześć
export function getRecipes(equipment) {
  const recipes = new Map();
  equipment.forEach((first, i) =>
    equipment.slice(i + 1).forEach((second) => {
      const value = getForgedValue(first, second);
      if (value === null) return;
      const items = [first, second].sort((a, b) => getUpgradeValue(a) - getUpgradeValue(b));
      const id = items.map(getUpgradeValue).join("+");
      if (!recipes.has(id)) recipes.set(id, { id, value, items });
    })
  );
  return [...recipes.values()].sort((a, b) => a.value - b.value || (a.id < b.id ? -1 : 1));
}

// Oba żetony znikają, a wykuty trafia na koniec ekwipunku. Za wykucie jest tyle punktów,
// ile wynosi wartość nowego żetonu; zostają także po jego użyciu (player.forged)
export const forgeItems = (players, playerId, usedIds, forged) =>
  players.map((player) =>
    player.id === playerId
      ? {
          ...player,
          equipment: [...player.equipment.filter((item) => !usedIds.includes(item.id)), forged],
          forged: [...player.forged, forged.value],
        }
      : player
  );

/* ---------- Hazard (funkcja eksperymentalna) ---------- */

/* Gracz stawia patent na ruletce: 1/5 na podwojenie jego punktów, 1/5 na losowe ulepszenie od 2 do 4
   (patent zostaje), a 3/5 na to, że patent trafia na rynek (patentPrice). Kręcić można, dopóki ma się
   patenty, także tym samym patentem jeszcze raz (×2, ×4…). */

// Przegródki koła po kolei: cztery razy ta sama piątka
export const WHEEL = Array(4).fill(["double", "lose", "token", "lose", "lose"]).flat();
const PRIZES = [2, 3, 4]; // wartości ulepszeń do wygrania

// Zakręcenie: { pocket: numer przegródki, outcome, value: wartość ulepszenia }
export function drawSpin() {
  const pocket = Math.floor(random() * WHEEL.length);
  return { pocket, outcome: WHEEL[pocket], value: PRIZES[Math.floor(random() * PRIZES.length)] };
}

// Skutek zakręcenia. token: wygrany żeton (tylko przy "token")
export const settleSpin = (players, playerId, inventionId, outcome, token) =>
  players.map((player) => {
    if (player.id !== playerId) return player;
    const played = { ...player, spins: player.spins + 1 };
    if (outcome === "token") return { ...played, equipment: [...player.equipment, token] };
    return {
      ...played,
      inventions:
        outcome === "lose"
          ? player.inventions.filter(({ id }) => id !== inventionId)
          : player.inventions.map((invention) =>
              invention.id === inventionId ? { ...invention, boost: (invention.boost ?? 1) * 2 } : invention
            ),
    };
  });

// Rynek: patenty przegrane przez wszystkich graczy. Każdy może je wykupić, płacąc dowolnymi żetonami:
// 2 za zwykły patent, 3 za podwojony, 4 za poczwórny… Podwojenie zostaje na patencie
export const patentPrice = (patent) => 2 + Math.log2(patent.boost ?? 1);

// Czy to różne żetony tego gracza i jest ich dokładnie tyle, ile trzeba
export const canPay = (player, patent, itemIds) =>
  Array.isArray(itemIds) &&
  itemIds.length === patentPrice(patent) &&
  new Set(itemIds).size === itemIds.length &&
  itemIds.every((id) => player.equipment.some((item) => item.id === id));

export const buyPatent = (players, playerId, patent, itemIds) =>
  players.map((player) =>
    player.id === playerId
      ? {
          ...player,
          equipment: player.equipment.filter(({ id }) => !itemIds.includes(id)),
          inventions: [...player.inventions, patent],
        }
      : player
  );

/* ---------- Wyświetlanie ---------- */

const ERA_NAMES = {
  get 1() { return t("Prehistoria"); },
  get 2() { return t("Starożytność"); },
  get 3() { return t("Średniowiecze"); },
  get 4() { return t("Nowożytność"); },
  get 5() { return t("Współczesność"); },
  get 6() { return t("Przyszłość"); },
};

export const eraLabel = (era) => ERA_NAMES[era] ?? String(era);

// Nazwa dla graczy w ich języku (i18n/names.js), a gdyby jej nie było, `displayName` z klasy
// Invention albo nazwa pliku, np. "smoke_signals" → "Smoke signals"
export function inventionTitle(invention) {
  const name = inventionName(invention.name) ?? invention.displayName;
  if (name) return name;
  const text = String(invention.name ?? "").replace(/[_-]+/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Dane do pokolorowania pól karty: kolory włożonych klocków
// i opcjonalnie podgląd klocków, które gracz zamierza włożyć
export function buildSlots(invention, colorOf, preview) {
  return invention.filled.map((category, i) => [
    ...category.map((playerId) => ({ color: colorOf(playerId) })),
    ...Array(preview?.contribution[i] ?? 0).fill({ color: preview?.color, preview: true }),
  ]);
}