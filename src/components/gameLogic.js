/* Zasady gry: zwykłe funkcje bez Reacta.
   Biorą dane i zwracają nowe dane, niczego nie zmieniają w miejscu. */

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

export const REWARD_ITEMS = 2;

const randomItem = (list) => list[Math.floor(Math.random() * list.length)];

// Rozkłada wynalazki na planszy i od razu przydziela każdemu losowe żetony-nagrody,
// żeby gracze widzieli, co dostaną za ukończenie (mogą się powtarzać)
export function dealBoard(inventions, count, itemPool) {
  return drawRandom(inventions, count).map((invention) => ({
    ...invention,
    // kto włożył klocki: dla każdej z 4 statystyk lista id graczy, po jednym na pole
    filled: invention.requirements.map(() => []),
    rewardItems: Array.from({ length: REWARD_ITEMS }, () => ({
      ...randomItem(itemPool),
      id: uniqueId("item"),
      flipped: false,
    })),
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
// 2. przy remisie wcześniej wybiera ten, kto w kolejce tur jest bliżej
//    gracza, który ukończył wynalazek (on sam jest najbliżej).
export function getPickOrder(invention, finisherId, players) {
  const finisherIndex = players.findIndex((player) => player.id === finisherId);
  const distance = (playerId) => {
    const index = players.findIndex((player) => player.id === playerId);
    return (index - finisherIndex + players.length) % players.length;
  };

  return getShares(invention)
    .sort((a, b) => b.count - a.count || distance(a.playerId) - distance(b.playerId))
    .map(({ playerId }) => playerId);
}

export function startRewardRound(invention, finisherId, players) {
  return {
    invention,
    rewards: createRewards(invention),
    pickOrder: getPickOrder(invention, finisherId, players),
    picks: {}, // rewardId -> playerId
  };
}

/* ---------- Wkładanie klocków ---------- */

// Ile pól każdej statystyki jest jeszcze wolnych
export const emptySlots = (invention) =>
  invention.requirements.map((count, i) => count - invention.filled[i].length);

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

export const getItemLabel = (item) =>
  item.flipped ? `Punkt ulepszania +${FLIPPED_UPGRADE}` : item.name;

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
  1: "Prehistoria",
  2: "Starożytność",
  3: "Średniowiecze",
  4: "Nowożytność",
  5: "Współczesność",
  6: "Przyszłość",
};

export const eraLabel = (era) => ERA_NAMES[era] ?? String(era);

// Nazwa dla graczy: `displayName` z klasy Invention,
// a gdyby go nie było, nazwa pliku, np. "smoke_signals" → "Smoke signals"
export function inventionTitle(invention) {
  if (invention.displayName) return invention.displayName;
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