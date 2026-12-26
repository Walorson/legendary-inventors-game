/* Zasady gry: zwykłe funkcje bez Reacta.
   Biorą dane i zwracają nowe dane, niczego nie zmieniają w miejscu. */

import { findSequence, sequencePoints } from "./sequences";
import { inventionName, inventorName, t } from "../i18n";

let nextId = 1;
const uniqueId = (prefix) => `${prefix}-${nextId++}`;

// Zwraca `count` różnych, losowych elementów listy (tasowanie Fishera-Yatesa)
export function drawRandom(list, count) {
  const pool = [...list];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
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

// Wynalazcy gracza na podstawie wylosowanego zespołu.
// enlightened: zaczynają już oświeceni, ze statystykami podniesionymi do zadania,
// questCounts: czy za to Oświecenie są punkty
export const createInventors = (team, playerId, { enlightened = false, questCounts = true } = {}) =>
  team.inventors.map((inventor, i) => {
    const base = toStatArray(inventor.stats);
    const quest = toStatArray(inventor.quest);
    const stats = enlightened ? base.map((value, k) => Math.max(value, quest[k])) : base;
    return {
      id: `${playerId}-${i + 1}`,
      name: inventor.name,
      team: team.color,
      model: inventor, // do wyświetlania karty (InventorCard)
      // aktualne statystyki (z ulepszeniami); modelu nie zmieniamy, bo ten sam zespół
      // może trafić do dwóch graczy
      stats,
      upgrades: stats.map((value, k) => value - base[k]), // ile razy ulepszono każdą statystykę
      questReward: enlightened && !questCounts ? 0 : inventor.questReward,
      asleep: false,
    };
  });

/* ---------- Zadanie wynalazcy i Oświecenie ---------- */

// Zadanie: do ilu trzeba podnieść każdą statystykę (0 = nie wymaga)
export const getQuest = (inventor) => toStatArray(inventor.model.quest);

// Zadanie wykonane: wynalazca doznał Oświecenia
export const isEnlightened = (inventor) =>
  getQuest(inventor).every((goal, i) => inventor.stats[i] >= goal);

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

// Jedyna sekwencja gracza: [{ number, chain }], pusta, gdy jej nie ma
export const getSequence = (player) =>
  findSequence(getCardNumbers(player), activeChains(player).length);

// Co uzupełnia dany łańcuch: { number, steps } albo null.
// Pierwszy łańcuch w ekwipunku zajmuje najniższą lukę, następny kolejną
export function getChainFill(player, itemId) {
  const steps = getSequence(player);
  const gaps = steps.filter((step) => step.chain);
  const gap = gaps[activeChains(player).findIndex((item) => item.id === itemId)];
  return gap ? { number: gap.number, steps } : null;
}

// Za co gracz ma punkty, od najcenniejszych: karty wynalazków, ich sekwencja, żetony i zadania.
// Liczone z tego, co gracz ma, więc puli nie trzeba osobno zapisywać.
//   [{ id, type: "invention" | "sequence" | "token" | "quest", name, points, era?, steps?, item? }]
export function getPointSources(player) {
  const inventions = player.inventions.map((invention) => ({
    id: `invention-${invention.id}`,
    type: "invention",
    name: inventionTitle(invention),
    era: invention.era,
    points: inventionPoints(invention),
  }));
  const quests = player.inventors
    .filter((inventor) => isEnlightened(inventor) && inventor.questReward > 0)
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
  const steps = getSequence(player);
  const sequence = {
    id: "sequence",
    type: "sequence",
    name: t("Sekwencja"),
    steps,
    points: sequencePoints(steps),
  };
  return [...quests, ...(steps.length > 0 ? [sequence] : []), ...inventions, ...tokens].sort((a, b) => b.points - a.points);
}

export function getPoints(player) {
  const sources = getPointSources(player);
  const pointsOf = (type) =>
    total(sources.filter((source) => source.type === type).map((source) => source.points));
  const inventions = pointsOf("invention");
  const quests = pointsOf("quest");
  const tokens = pointsOf("token");
  const sequence = pointsOf("sequence");
  return {
    inventions,
    sequence,
    tokens,
    quests,
    total: inventions + sequence + tokens + quests,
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

// Ile wynalazków leży na stole w każdej erze: przy 2 graczach 6, przy 5 graczach 9
export const boardSize = (playerCount) => 4 + playerCount;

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

// Nagrody za wynalazek: jego karta i żetony przydzielone mu na planszy
export function createRewards(invention) {
  const { rewardItems = [], filled: _filled, ...card } = invention;
  return [
    { type: "invention", id: uniqueId("card"), invention: card },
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

// Czy któryś obudzony wynalazca gracza może dołożyć choć jeden klocek do wynalazku na planszy
export const canAnyoneContribute = (player, board) =>
  player.inventors.some(
    (inventor) =>
      !inventor.asleep &&
      board.some(
        (invention) =>
          invention &&
          emptySlots(invention).some((free, i) => free > 0 && inventor.stats[i] > 0)
      )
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
export function placeBlocks(board, inventionId, playerId, stats) {
  return board.map((invention) => {
    if (invention?.id !== inventionId) return invention;
    const contribution = getContribution(invention, stats);
    return {
      ...invention,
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