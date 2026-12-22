/* Decyzje botów: zwykłe funkcje bez Reacta. Dostają stan gry i zwracają jeden ruch,
   który potem wykonuje Game. W jednej turze bot może wykonać kilka ruchów
   (żetony), a turę kończy dopiero "place", "rest" albo "end".

   Poziomy trudności:
     "easy" – patrzy na siebie: wkłada jak najwięcej klocków i pilnuje własnego udziału
     "hard" – patrzy też na innych: odbiera prowadzenie, blokuje ukończenie wynalazku
              rywalowi, nie zostawia mu gotowca i przewiduje kilka tur naprzód. Rywalem jest każdy inny gracz,
              człowiek tak samo jak bot. */

import {
  BONUS_BLOCKS,
  FLIPPED_UPGRADE,
  STAT_KEYS,
  allAsleep,
  canAnyoneContribute,
  contributionSize,
  countContributions,
  emptySlots,
  getContribution,
  getItemAction,
  getPickOrder,
  getShares,
  getUpgradeValue,
  isInventionComplete,
  placeBlocks,
  putToSleep,
  upgradableStats,
  wakeAll,
} from "./gameLogic";

export const BOT_LEVELS = [
  { value: "easy", label: "Łatwy" },
  { value: "hard", label: "Trudny" },
];

const sum = (list) => list.reduce((total, value) => total + value, 0);

// Element z najwyższą oceną (null dla pustej listy)
const best = (list, score) => {
  let top = null;
  let topScore = -Infinity;
  for (const entry of list) {
    const value = score(entry);
    if (value > topScore) [top, topScore] = [entry, value];
  }
  return top;
};

/* ---------- Udziały ---------- */

const afterPlacing = (invention, playerId, stats) =>
  placeBlocks([invention], invention.id, playerId, stats)[0];

// Ile klocków ma gracz, a ile najlepszy z pozostałych
function standing(invention, playerId) {
  const counts = countContributions(invention);
  const others = Object.entries(counts).filter(([id]) => Number(id) !== playerId);
  return {
    own: counts[playerId] ?? 0,
    rival: Math.max(0, ...others.map(([, count]) => count)),
  };
}

// Czy gracz jednym ruchem ukończy wynalazek i będzie pierwszy do nagród.
// Remis wystarczy: kto kończy, dostaje znacznik Leonarda i wygrywa remisy.
const canWinNow = (invention, player) =>
  player.inventors.some((inventor) => {
    if (inventor.asleep) return false;
    const after = afterPlacing(invention, player.id, inventor.stats);
    if (!isInventionComplete(after)) return false;
    const { own, rival } = standing(after, player.id);
    return own >= rival;
  });

/* ---------- Wkładanie klocków ---------- */

function scorePlacement({ invention, inventor, player, rivals, level }) {
  const size = contributionSize(getContribution(invention, inventor.stats));
  const wasted = sum(inventor.stats) - size;
  const total = sum(invention.requirements);
  const after = afterPlacing(invention, player.id, inventor.stats);
  const before = standing(invention, player.id);
  const { own, rival } = standing(after, player.id);
  const complete = isInventionComplete(after);
  const leads = own > rival || (complete && own === rival);

  // najwięcej klocków, bez marnowania punktów, i jak największy procent
  const score = size * 10 - wasted * 4 + (own / total) * 20 + (leads ? 10 : 0);
  if (level !== "hard") return score + Math.random() * 6;

  // Trudny: ukończenie z prowadzeniem to pewna pierwsza nagroda, a kończenie
  // wynalazku, w którym prowadzi ktoś inny, to prezent dla niego
  if (complete) return score + (leads ? 45 : -25) + Math.random();

  let plan = score;
  // prowadzenia nie da się już odebrać
  if (own - rival > sum(emptySlots(after))) plan += 20;
  // odebrane prowadzenie
  if (leads && before.rival > 0 && before.own <= before.rival) plan += 10;
  const threatsBefore = rivals.filter((other) => canWinNow(invention, other)).length;
  const threatsAfter = rivals.filter((other) => canWinNow(after, other)).length;
  // rywal zaraz by to zgarnął, a po tym ruchu już nie może
  if (threatsBefore > 0 && threatsAfter === 0) plan += 25;
  // po tym ruchu rywalowi wystarczy jeden wynalazca, żeby zgarnąć nagrodę
  if (threatsAfter > 0) plan -= 30;
  return plan + Math.random();
}

// Wszystkie możliwe ruchy: [{ invention, inventor }]
const placements = (player, board) =>
  player.inventors
    .filter((inventor) => !inventor.asleep)
    .flatMap((inventor) =>
      board
        .filter(
          (invention) =>
            invention && contributionSize(getContribution(invention, inventor.stats)) > 0
        )
        .map((invention) => ({ invention, inventor }))
    );

const greedyPlacement = (player, board) =>
  best(placements(player, board), (option) =>
    scorePlacement({ ...option, player, rivals: [], level: "easy" })
  );

/* ---------- Przewidywanie (trudny) ---------- */

const CANDIDATES = 8; // tyle najlepiej ocenionych ruchów bot sprawdza dokładniej
const PLAYOUTS = 14; // ile razy rozgrywa "w głowie" ciąg dalszy każdego z nich
const ROUNDS_AHEAD = 3; // na ile kolejek do przodu

// Rozgrywa kilka następnych tur (wszyscy grają zachłannie, bez żetonów) i zwraca wynik bota:
// jego pierwsze miejsca minus pierwsze miejsca najgroźniejszego rywala
function playout(players, board, playerId, first) {
  const wins = Object.fromEntries(players.map((player) => [player.id, 0]));
  let turn = players.findIndex((player) => player.id === playerId);
  let move = first;

  for (let i = 0; i <= players.length * ROUNDS_AHEAD; i++) {
    const player = players[turn];
    const chosen = move ?? greedyPlacement(player, board);
    move = null;
    if (chosen) {
      const { invention, inventor } = chosen;
      const after = afterPlacing(invention, player.id, inventor.stats);
      players = putToSleep(players, player.id, inventor.id);
      const complete = isInventionComplete(after);
      if (complete) wins[getPickOrder(after, player.id, players)[0]] += 1;
      board = board.map((entry) => (entry !== invention ? entry : complete ? null : after));
      // został jeden wynalazek: era się kończy
      if (board.filter(Boolean).length <= 1) break;
    } else players = wakeAll(players, player.id);
    turn = (turn + 1) % players.length;
  }

  // niedokończone wynalazki, w których ktoś prowadzi, liczą się częściowo
  for (const invention of board) {
    if (!invention) continue;
    const [leader, second] = getShares(invention);
    if (leader && leader.count > (second?.count ?? 0)) wins[leader.playerId] += leader.share / 2;
  }
  const rivalWins = players.filter(({ id }) => id !== playerId).map(({ id }) => wins[id]);
  return wins[playerId] - Math.max(...rivalWins);
}

function bestPlacement({ player, players, board, level }) {
  if (level !== "hard") return greedyPlacement(player, board);

  const rivals = players.filter((other) => other.id !== player.id);
  const candidates = placements(player, board)
    .map((option) => ({ option, score: scorePlacement({ ...option, player, rivals, level }) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, CANDIDATES);
  return (
    best(candidates, ({ option, score }) => {
      let total = 0;
      for (let i = 0; i < PLAYOUTS; i++) total += playout(players, board, player.id, option);
      return total / PLAYOUTS + score / 100;
    })?.option ?? null
  );
}

/* ---------- Ulepszenia ---------- */

// Ile da podniesienie statystyki do `value` w tej erze: ile wynalazków ma dla niej tyle pól.
// To, co leży na stole i jest jeszcze wolne, liczy się podwójnie. 0 = w tej erze zbędne.
const usefulness = (statIndex, value, { board, eraInventions }) =>
  eraInventions.filter((invention) => invention.requirements[statIndex] >= value).length +
  2 * board.filter((invention) => invention && emptySlots(invention)[statIndex] >= value).length;

function bestUpgrade(player, value, state) {
  const options = player.inventors.flatMap((inventor) =>
    upgradableStats(inventor, value).map((statIndex) => ({ inventor, statIndex }))
  );
  const useful = options.filter(({ statIndex }) => usefulness(statIndex, value, state) > 0);
  // przy tej samej przydatności: lepszy wynalazca staje się jeszcze lepszy
  return best(
    useful,
    ({ inventor, statIndex }) =>
      usefulness(statIndex, value, state) + sum(inventor.stats) * 0.3 + Math.random() * 0.1
  );
}

// Czy warto zatrzymać żeton: któryś wynalazca jest o krok od tego, żeby go użyć
const worthKeeping = (player, value, state) =>
  player.inventors.some((inventor) =>
    STAT_KEYS.some((_, i) => inventor.stats[i] === value - 2 && usefulness(i, value, state) > 0)
  );

function upgradeMove(player, state) {
  for (const item of player.equipment) {
    if (getItemAction(item) !== "upgrade") continue;
    const target = bestUpgrade(player, getUpgradeValue(item), state);
    if (target) {
      return {
        type: "upgrade",
        item,
        inventorId: target.inventor.id,
        statIndex: target.statIndex,
      };
    }
  }

  // Przodem nieprzydatny (łańcuch, za wysokie ulepszenie albo jego duplikat): odwraca na +1
  if (!bestUpgrade(player, FLIPPED_UPGRADE, state)) return null;
  const spare = player.equipment.find((item) => {
    if (item.flipped) return false;
    const action = getItemAction(item);
    if (action !== "upgrade") return action === null;
    const duplicate = player.equipment.some(
      (other) => other.id !== item.id && !other.flipped && other.type === item.type
    );
    return duplicate || !worthKeeping(player, item.value, state);
  });
  return spare ? { type: "flip", item: spare } : null;
}

/* ---------- Dwa dowolne klocki ---------- */

// Wkłada klocki od razu, gdy będzie miał po nich największy udział w wynalazku.
// Najchętniej kończy wynalazek, potem odbiera komuś prowadzenie, a potem je powiększa.
function bonusMove({ player, players, board, level }) {
  const item = player.equipment.find((entry) => getItemAction(entry) === "bonus");
  if (!item) return null;

  const options = board.flatMap((invention) => {
    if (!invention) return [];
    const before = standing(invention, player.id);

    let blocks = BONUS_BLOCKS;
    const contribution = emptySlots(invention).map((free) => {
      const count = Math.min(free, blocks);
      blocks -= count;
      return count;
    });
    const after = afterPlacing(invention, player.id, contribution);
    const complete = isInventionComplete(after);
    const { own, rival } = standing(after, player.id);
    if (own < rival || (own === rival && !complete)) return [];
    // trudny: nie dokłada, jeśli rywal mógłby to zaraz skończyć i zgarnąć
    const gift =
      level === "hard" &&
      !complete &&
      players.some((other) => other.id !== player.id && canWinNow(after, other));
    if (gift) return [];
    const overtakes = before.rival > 0 && before.own <= before.rival;
    const share = own / sum(invention.requirements);
    return [
      { invention, contribution, score: (complete ? 2 : 0) + (overtakes ? 1 : 0) + share },
    ];
  });

  const option = best(options, ({ score }) => score);
  return (
    option && {
      type: "bonus",
      item,
      inventionId: option.invention.id,
      contribution: option.contribution,
    }
  );
}

/* ---------- Pobudka ---------- */

const GREAT_INVENTOR = 4; // suma punktów, od której dla niego samego warto zużyć kawę

function wakeMove(player, board) {
  const sleeping = player.inventors.filter((inventor) => inventor.asleep);
  if (sleeping.length === 0) return null;

  const coffee = player.equipment.find((item) => getItemAction(item) === "coffee");
  const mustWake = allAsleep(player) || !canAnyoneContribute(player, board);
  // po pobudce też nikt nic nie dołoży: szkoda kawy i tury
  const helps = canAnyoneContribute(
    { ...player, inventors: sleeping.map((inventor) => ({ ...inventor, asleep: false })) },
    board
  );

  // Bez pobudki nic nie zrobi: kawą albo kosztem tury, losowo
  if (mustWake) {
    if (coffee && helps && Math.random() < 0.5) return { type: "coffee", item: coffee };
    return { type: "rest" };
  }
  const worthCoffee =
    sleeping.length >= 2 || sleeping.some((inventor) => sum(inventor.stats) >= GREAT_INVENTOR);
  return coffee && helps && worthCoffee ? { type: "coffee", item: coffee } : null;
}

/* ---------- Ruch bota ---------- */

// Następny ruch bota:
//   { type: "upgrade", item, inventorId, statIndex } | { type: "flip", item }
//   { type: "bonus", item, inventionId, contribution } | { type: "coffee", item }
//   { type: "place", inventor, inventionId } | { type: "rest" } | { type: "end" }
// eraInventions: wszystkie wynalazki tej ery (z nich bot wie, jakie statystyki się przydadzą)
export function decideBotMove({ player, players, board, eraInventions, level }) {
  const early =
    upgradeMove(player, { board, eraInventions }) ??
    bonusMove({ player, players, board, level }) ??
    wakeMove(player, board);
  if (early) return early;

  const placement = bestPlacement({ player, players, board, level });
  return placement
    ? { type: "place", inventor: placement.inventor, inventionId: placement.invention.id }
    : { type: "end" };
}

/* ---------- Nagrody ---------- */

// Którą z wolnych nagród bierze bot: najpierw patent, potem najbardziej przydatny żeton
export function chooseBotReward({ player, round, board, eraInventions, level }) {
  const free = round.rewards.filter((reward) => round.picks[reward.id] === undefined);
  const state = { board, eraInventions };

  const score = (reward) => {
    if (reward.type === "invention") return 100;
    if (level !== "hard") return Math.random();
    const action = getItemAction(reward.item);
    if (action === "upgrade") {
      return bestUpgrade(player, getUpgradeValue(reward.item), state) ? 4 : 1;
    }
    if (action === "bonus") return 3;
    if (action === "coffee") return 2;
    return 0;
  };
  return best(free, score).id;
}
