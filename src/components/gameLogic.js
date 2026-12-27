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

/* ---------- Zespoły wynalazców ---------- */

// Zamienia wybory z panelu tworzenia gry na drużyny: null (losowa) dostaje losowy zespół
// spośród tych, których nikt nie wybrał, więc każdy gracz ma inny.
export function resolveTeams(choices, teams) {
  const free = drawRandom(teams.filter((team) => !choices.includes(team)), teams.length);
  return choices.map((team) => team ?? free.pop());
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
export const toStatArray = (stats) => STAT_KEYS.map((key) => stats[key] ?? 0);
// i z powrotem, do wyświetlania na karcie: [1, 0, 2, 0] → { electricity: 1, chemistry: 0, ... }
export const toStatObject = (values) =>
  Object.fromEntries(STAT_KEYS.map((key, i) => [key, values[i] ?? 0]));

// W szybkiej grze zadania są warte połowę: 3, 6 i 9 zamiast 6, 12 i 18
const QUICK_QUESTS = 0.5;

// Wynalazcy gracza na podstawie wylosowanego zespołu.
export const createInventors = (team, playerId, quick = false) =>
  team.inventors.map((inventor, i) => {
    const stats = toStatArray(inventor.stats);
    return {
      id: `${playerId}-${i + 1}`,
      name: inventor.name,
      team: team.color,
      model: inventor, // do wyświetlania karty (InventorCard)
      // aktualne statystyki (z ulepszeniami); modelu nie zmieniamy, bo ten sam zespół
      // może trafić do dwóch graczy
      stats,
      upgrades: stats.map(() => 0), // ile razy ulepszono każdą statystykę
      questReward: inventor.questReward * (quick ? QUICK_QUESTS : 1),
      asleep: false,
    };
  });

/* ---------- Zadanie wynalazcy i Oświecenie ---------- */

// Zadanie: do ilu trzeba podnieść każdą statystykę (0 = nie wymaga)
export const getQuest = (inventor) => toStatArray(inventor.model.quest);

// Zadanie wykonane: wynalazca doznał Oświecenia
export const isEnlightened = (inventor) =>
  getQuest(inventor).every((goal, i) => inventor.stats[i] >= goal);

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
export const GROWTH_POINTS = 2;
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

// Zestawy idą z ulepszeniami i przychodzą wypoczęte. Za wykonane zadanie ma punkty ten, kto je
// dokończył (player.doneQuests), a następny właściciel naukowca już ich nie dostaje (rewardedTo)
export function passInventors(players, sources) {
  const isNew = (inventor) => isEnlightened(inventor) && !inventor.rewardedTo;
  return players.map((player, i) => {
    const from = players[sources[i]];
    return {
      ...player,
      doneQuests: [...player.doneQuests, ...player.inventors.filter(isNew)],
      inventors: from.inventors.map((inventor) => ({
        ...inventor,
        asleep: false,
        rewardedTo: isNew(inventor) ? from.name : inventor.rewardedTo,
      })),
    };
  });
}

/* ---------- Punkty zwycięstwa ---------- */

// Karta wynalazku jest warta tyle punktów, który to numer ery (era 1 = 1, era 2 = 2...)
export const inventionPoints = (invention) => invention.era;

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
  if (player.flexSequences) return findFlexSequences(numbers, chains);
  const steps = findSequence(numbers, chains);
  return steps.length > 0 ? [steps] : [];
}

// Co uzupełnia dany łańcuch: { number, steps, points } albo null.
// Pierwszy łańcuch w ekwipunku zajmuje najniższą lukę, następny kolejną
export function getChainFill(player, itemId) {
  const fills = getSequences(player).flatMap((steps) =>
    steps
      .filter(({ chain }) => chain)
      .map(({ number }) => ({ number, steps, points: sequencePoints(steps, player.flexSequences) }))
  );
  return fills[activeChains(player).findIndex((item) => item.id === itemId)] ?? null;
}

// Za co gracz ma punkty, od najcenniejszych: karty wynalazków, sekwencje, żetony, zadania
// i żetony wykute w kuźni.
// Liczone z tego, co gracz ma, więc puli nie trzeba osobno zapisywać.
//   [{ id, type: "invention" | "sequence" | "token" | "quest" | "forge", name, points, era?, steps?, item? }]
export function getPointSources(player) {
  const inventions = player.inventions.map((invention) => ({
    id: `invention-${invention.id}`,
    type: "invention",
    name: inventionTitle(invention),
    era: invention.era,
    points: inventionPoints(invention),
  }));
  const quests = [
    ...player.doneQuests,
    ...player.inventors.filter((inventor) => isEnlightened(inventor) && !inventor.rewardedTo),
  ]
    .filter((inventor) => inventor.questReward > 0)
    .map((inventor) => ({
    id: `quest-${inventor.id}`,
    type: "quest",
    name: inventorName(inventor.name),
    points: inventor.questReward,
  }));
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
    points: sequencePoints(steps, player.flexSequences),
  }));
  const forged = player.forged.length === 0 ? [] : [{
    id: "forge",
    type: "forge",
    name: t("Wykute żetony: {count}", { count: player.forged.length }),
    points: total(player.forged),
  }];
  return [...quests, ...sequences, ...inventions, ...tokens, ...forged].sort((a, b) => b.points - a.points);
}

export function getPoints(player) {
  const sources = getPointSources(player);
  const pointsOf = (type) =>
    total(sources.filter((source) => source.type === type).map((source) => source.points));
  const inventions = pointsOf("invention");
  const quests = pointsOf("quest");
  const tokens = pointsOf("token");
  const sequence = pointsOf("sequence");
  const forge = pointsOf("forge");
  return {
    inventions,
    sequence,
    tokens,
    quests,
    forge,
    total: inventions + sequence + tokens + quests + forge,
  };
}

/* ---------- Sen wynalazców ---------- */

const updateInventors = (players, playerId, update) =>
  players.map((player) =>
    player.id === playerId ? { ...player, inventors: update(player.inventors) } : player
  );

// Użyty wynalazca zasypia: płytka się obraca i nie można go wybrać
export const putToSleep = (players, playerId, inventorId) =>
  updateInventors(players, playerId, (inventors) =>
    inventors.map((inventor) =>
      inventor.id === inventorId ? { ...inventor, asleep: true } : inventor
    )
  );

// Na początku tury gracza: jeśli śpią wszyscy jego wynalazcy, wszyscy się budzą
export const wakeIfAllAsleep = (players, playerId) =>
  updateInventors(players, playerId, (inventors) =>
    inventors.every((inventor) => inventor.asleep)
      ? inventors.map((inventor) => ({ ...inventor, asleep: false }))
      : inventors
  );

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

// Ile klocków dokłada żeton "Dwa dowolne punkty wynalazku"
export const BONUS_BLOCKS = 2;

// Kawa: wszyscy śpiący wynalazcy gracza się budzą
export const wakeAll = (players, playerId) =>
  updateInventors(players, playerId, (inventors) =>
    inventors.map((inventor) => (inventor.asleep ? { ...inventor, asleep: false } : inventor))
  );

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

// Na stałe (do końca gry) podnosi statystykę wynalazcy o 1
export const upgradeInventor = (players, playerId, inventorId, statIndex) =>
  updateInventors(players, playerId, (inventors) =>
    inventors.map((inventor) =>
      inventor.id === inventorId
        ? {
            ...inventor,
            stats: inventor.stats.map((v, i) => (i === statIndex ? v + 1 : v)),
            upgrades: inventor.upgrades.map((n, i) => (i === statIndex ? n + 1 : n)),
          }
        : inventor
    )
  );

// Ile wynalazków leży na stole w każdej erze: przy 2 graczach 6, przy 5 graczach 9,
// a w szybkiej grze o jeden więcej, niż jest graczy (ostatni wynalazek ery nie powstaje)
export const boardSize = (playerCount, quick = false) => (quick ? 1 : 4) + playerCount;

export const REWARD_ITEMS = 2;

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

/* Eureka (secret): wymagań, włożonych klocków i żetonów-nagród nie widać aż do ukończenia
   wynalazku. Klocki wkłada się w ciemno, a te, które się nie zmieszczą, przepadają. */

// Pól na notatki jest w każdym rzędzie tyle samo, żeby nic nie zdradzały (największe wymaganie to 5)
export const NOTE_SLOTS = 5;
export const hideNeeds = (invention) => ({
  ...invention,
  requirements: STAT_KEYS.map(() => NOTE_SLOTS),
  filled: STAT_KEYS.map(() => []),
});

// Co gracz wie o ukrytym wynalazku: ile sam włożył i gdzie coś mu się już nie zmieściło
export const knownBlocks = (invention, playerId) =>
  invention.filled.map((category, i) => ({
    own: category.filter((id) => id === playerId).length,
    full: Boolean(invention.full?.[playerId]?.[i]),
  }));

// Nagrody za wynalazek: jego karta i żetony przydzielone mu na planszy
export function createRewards(invention) {
  const { rewardItems = [], filled: _filled, ...card } = invention;
  return [
    { type: "invention", id: uniqueId("card"), invention: { ...card, secret: false, tried: undefined, full: undefined } },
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

const totalSlots = (invention) =>
  invention.requirements.reduce((sum, count) => sum + count, 0);

// Udziały procentowe, od największego: [{ playerId, count, share }]
export function getShares(invention) {
  const total = totalSlots(invention);
  return Object.entries(countContributions(invention))
    .map(([playerId, count]) => ({
      playerId: Number(playerId),
      count,
      share: total ? count / total : 0,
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
  inventor.stats.some((value, i) => value > 0 && (invention.secret || emptySlots(invention)[i] > 0));

// Czy któryś obudzony wynalazca gracza może dołożyć choć jeden klocek do wynalazku na planszy
export const canAnyoneContribute = (player, board) =>
  player.inventors.some(
    (inventor) => !inventor.asleep && board.some((invention) => invention && canTry(invention, inventor))
  );

export const isInventionComplete = (invention) =>
  emptySlots(invention).every((empty) => empty === 0);

// Ile klocków wynalazca włoży w każdą statystykę: tyle, ile ma punktów,
// ale nie więcej niż jest wolnych pól
export const getContribution = (invention, stats) =>
  emptySlots(invention).map((empty, i) => Math.min(empty, stats[i] ?? 0));

export const contributionSize = (contribution) =>
  contribution.reduce((sum, count) => sum + count, 0);

// Wkłada klocki gracza do wynalazku na planszy; zwraca nową planszę
// Ukryty wynalazek pamięta też dla każdego gracza, ile próbował włożyć (tried, to widzą wszyscy)
// i które statystyki okazały się pełne (full, to wie tylko on)
export function placeBlocks(board, inventionId, playerId, stats) {
  return board.map((invention) => {
    if (invention?.id !== inventionId) return invention;
    const contribution = getContribution(invention, stats);
    const add = (counts) => stats.map((count, i) => (counts?.[playerId]?.[i] ?? 0) + count);
    return {
      ...invention,
      ...(invention.secret && {
        tried: { ...invention.tried, [playerId]: add(invention.tried) },
        full: {
          ...invention.full,
          [playerId]: stats.map((count, i) => count > contribution[i] || Boolean(invention.full?.[playerId]?.[i])),
        },
      }),
      filled: invention.filled.map((category, i) => [
        ...category,
        ...Array(contribution[i]).fill(playerId),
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

// Dodaje wybrane nagrody do graczy: karty do wynalazków, przedmioty do ekwipunku
export function giveRewards(players, round) {
  return players.map((player) => {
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

// Zużywa żeton: znika z ekwipunku.
// TODO: tu dopisać działanie przedmiotu (item.type, item.value, item.flipped)
export const spendItem = (players, playerId, itemId) =>
  updateEquipment(players, playerId, (equipment) =>
    equipment.filter((item) => item.id !== itemId)
  );

/* ---------- Kuźnia (funkcja eksperymentalna) ---------- */

// Z dwóch ulepszeń powstaje jedno o sumie ich wartości, najwyżej 5: 1+1=2, 1+2=3, 2+3=5…
// Liczy się strona, która leży do góry, więc każdy odwrócony żeton to 1.
// Wykuty żeton (forged) nie nadaje się już do dalszego kucia.
export const FORGE_MAX = 5;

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