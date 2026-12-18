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
    rewardItems: Array.from({ length: REWARD_ITEMS }, () => ({
      ...randomItem(itemPool),
      id: uniqueId("item"),
      flipped: false,
    })),
  }));
}

// Nagrody za wynalazek: jego karta i żetony przydzielone mu na planszy
export function createRewards(invention) {
  const { rewardItems = [], ...card } = invention;
  return [
    { type: "invention", id: uniqueId("card"), invention: card },
    ...rewardItems.map((item) => ({ type: "item", id: uniqueId("reward"), item })),
  ];
}

// Kolejność wybierania: najpierw ten, kto ukończył, potem reszta w kolejności tur.
// TODO: gdy będzie wiadomo, kto ile pól zapełnił, można sortować po wkładzie.
export function getPickOrder(participantIds, finisherId, players) {
  const others = players
    .map((player) => player.id)
    .filter((id) => id !== finisherId && participantIds.includes(id));
  return [finisherId, ...others];
}

// Rozpoczyna rozdawanie nagród za ukończony wynalazek
export function startRewardRound(invention, participantIds, finisherId, players) {
  return {
    invention,
    rewards: createRewards(invention),
    pickOrder: getPickOrder(participantIds, finisherId, players),
    picks: {}, // rewardId -> playerId
  };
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