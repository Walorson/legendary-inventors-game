/* Decyzje botów: zwykłe funkcje bez Reacta. Dostają stan gry i zwracają jeden ruch,
   który potem wykonuje Game. W jednej turze bot może wykonać kilka ruchów
   (żetony), a turę kończy dopiero "place", "rest" albo "end".

   Każdy bot gra wyłącznie dla siebie: ruch ocenia po tym, ile sam na nim zyska. Każdy inny
   gracz, człowiek tak samo jak bot, jest dla niego po prostu konkurentem do nagród. Nikomu
   nie przeszkadza dla samego przeszkadzania i nikomu nie pomaga. W trybie drużynowym
   trudny bot nie broni wynalazków przed graczami ze swojej drużyny, a każdy oddaje im żetony,
   których sam od kilku tur nie używa.
   Boty zbierają punkty zwycięstwa: karty wynalazków i Oświecenie swoich naukowców.
   Poziomy trudności:
     "easy" – patrzy tylko na siebie i często się myli: zapomina o żetonach, wysyła
              pierwszego lepszego wynalazcę, bierze przypadkową nagrodę (MISTAKE)
     "hard" – planuje zadania naukowców, odbiera prowadzenie, broni swojego, nie wkłada
              klocków tam, gdzie ktoś zaraz zgarnie nagrodę, i przewiduje kilka tur naprzód,
              licząc nagrody, które sam zdobędzie. */

import {
  HELP_CHOICE,
  BONUS_BLOCKS,
  FLIPPED_UPGRADE,
  STAT_KEYS,
  allAsleep,
  canAnyoneContribute,
  contributionSize,
  countContributions,
  emptySlots,
  getContribution,
  getForgedValue,
  getItemAction,
  getPickOrder,
  getPoints,
  getQuest,
  getShares,
  getUpgradeValue,
  giftsLeft,
  growthLimit,
  canGrow,
  inventionPoints,
  isInventionComplete,
  isMate,
  knownBlocks,
  placeBlocks,
  putToSleep,
  upgradableStats,
  wakeAll,
} from "./gameLogic";
import { t } from "../i18n";

export const BOT_LEVELS = [
  { value: "easy", get label() { return t("Łatwy"); } },
  { value: "hard", get label() { return t("Trudny"); } },
];

// Jak często (0–1) łatwy bot popełnia dany błąd
const MISTAKE = {
  tokens: 0.45, // w tej turze nie pamięta o żetonach
  placement: 0.4, // przypadkowy wynalazca do przypadkowego wynalazku
  reward: 0.4, // przypadkowa nagroda, nawet gdy leży karta z punktami
};
const errs = (level, kind) => level === "easy" && Math.random() < MISTAKE[kind];
// Jak często (0–1) bot przy danej decyzji w ogóle myśli o sekwencji numerów
const SEQUENCE_FOCUS = { easy: 0.2, hard: 0.35 };
const thinksOfSequence = (level) => Math.random() < SEQUENCE_FOCUS[level];
const randomOf = (list) => list[Math.floor(Math.random() * list.length)] ?? null;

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

/* ---------- Sekwencja ---------- */

// O ile urosłyby punkty za sekwencję z tą kartą albo z tym żetonem (łańcuchem)
// Pierwsze 0 samo nic nie daje, ale otwiera sekwencję, więc też ma dla bota wartość
const FIRST_ZERO = 1;

function sequenceGain(player, { invention, item }) {
  const after = {
    ...player,
    inventions: invention ? [...player.inventions, invention] : player.inventions,
    equipment: item ? [...player.equipment, item] : player.equipment,
  };
  const gain = getPoints(after).sequence - getPoints(player).sequence;
  const opens =
    !player.flexSequences &&
    invention?.category === 0 && player.inventions.every(({ category }) => category !== 0);
  return opens ? Math.max(gain, FIRST_ZERO) : gain;
}

// Ile punktów bot straci bez tego łańcucha (0, gdy lukę przejmie drugi łańcuch)
const pointsHeld = (player, item) =>
  getPoints(player).total -
  getPoints({ ...player, equipment: player.equipment.filter(({ id }) => id !== item.id) }).total;

// Zachęta do wynalazku pasującego do sekwencji: mniej więcej jeden dodatkowy klocek
// za punkt, najwyżej dwa, więc nie przebija dobrego ruchu
const sequenceBonus = (player) => {
  const cache = new Map();
  return (invention) => {
    if (!cache.has(invention.id)) {
      cache.set(invention.id, Math.min(sequenceGain(player, { invention }), 2) * 10);
    }
    return cache.get(invention.id);
  };
};
const noBonus = () => 0;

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

/* ---------- Eureka: ukryte wymagania ---------- */

// Stół oczami bota. Żetonów, wymagań i cudzych klocków nie zna, więc zgaduje tyle, co człowiek:
// przeciętny wynalazek tej ery, swoje klocki, statystyki, które okazały się pełne, i to,
// jakich naukowców wysłali tu inni
const veil = (board, eraInventions, playerId) =>
  board.map((invention) => {
    if (!invention?.secret) return invention;
    const filled = [];
    const requirements = knownBlocks(invention, playerId).map(({ own, full }, i) => {
      const average = Math.round(sum(eraInventions.map((entry) => entry.requirements[i])) / eraInventions.length);
      const others = Object.entries(invention.tried ?? {})
        .filter(([id]) => Number(id) !== playerId)
        .flatMap(([id, tried]) => Array(tried[i]).fill(Number(id)))
        .slice(0, Math.max(0, average - own));
      filled.push([...Array(own).fill(playerId), ...others]);
      // dopóki nic nie przepadło, może się tu zmieścić jeszcze co najmniej jeden klocek
      return full ? filled[i].length : Math.max(filled[i].length + 1, average);
    });
    return {
      ...invention,
      secret: false,
      requirements,
      filled,
      rewardItems: invention.rewardItems.map(() => ({})),
    };
  });

const canPut = (invention, inventor) =>
  contributionSize(getContribution(invention, inventor.stats)) > 0;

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

  // Trudny: ukończenie z prowadzeniem to pewna pierwsza nagroda. Gdy prowadzi ktoś inny,
  // zostają tylko dalsze nagrody, a włożone wcześniej klocki przestają pracować
  if (complete) return score + (leads ? 45 : -25) + Math.random();

  let plan = score;
  // prowadzenia nie da się już odebrać
  if (own - rival > sum(emptySlots(after))) plan += 20;
  // odebrane prowadzenie
  if (leads && before.rival > 0 && before.own <= before.rival) plan += 10;
  const threatsBefore = rivals.filter((other) => canWinNow(invention, other)).length;
  const threatsAfter = rivals.filter((other) => canWinNow(after, other)).length;
  // ktoś zaraz by to zgarnął, a po tym ruchu nie może i prowadzi bot. Bez prowadzenia
  // bot nic by z tego nie miał, więc samo blokowanie się nie liczy
  if (leads && threatsBefore > 0 && threatsAfter === 0) plan += 25;
  // po tym ruchu komuś wystarczy jeden wynalazca, żeby zgarnąć nagrodę: szkoda klocków
  if (threatsAfter > 0) plan -= 30;
  return plan + Math.random();
}

// Wszystkie możliwe ruchy: [{ invention, inventor }]
const placements = (player, board) =>
  player.inventors
    .filter((inventor) => !inventor.asleep)
    .flatMap((inventor) =>
      board
        .filter((invention) => invention && canPut(invention, inventor))
        .map((invention) => ({ invention, inventor }))
    );

const greedyPlacement = (player, board, bonus = noBonus) =>
  best(
    placements(player, board),
    (option) =>
      scorePlacement({ ...option, player, rivals: [], level: "easy" }) + bonus(option.invention)
  );

/* ---------- Przewidywanie (trudny) ---------- */

const CANDIDATES = 8; // tyle najlepiej ocenionych ruchów bot sprawdza dokładniej
const PLAYOUTS = 14; // ile razy rozgrywa "w głowie" ciąg dalszy każdego z nich
const ROUNDS_AHEAD = 3; // na ile kolejek do przodu

const TOKEN_WORTH = 0.8; // przeciętna wartość żetonu bez punktów, w punktach zwycięstwa

// Ile warte są nagrody za wynalazek, od najlepszej
const rewardValues = (invention) =>
  [
    inventionPoints(invention) + 1, // karta: punkty i krok do sekwencji
    ...(invention.rewardItems ?? []).map((item) => item.points ?? TOKEN_WORTH),
  ].sort((a, b) => b - a);

// Ile z nagród za ukończony wynalazek przypadnie graczowi: wybiera w swojej kolejności,
// a jedyny uczestnik bierze wszystko
function rewardShare(invention, pickOrder, playerId) {
  const values = rewardValues(invention);
  const place = pickOrder.indexOf(playerId);
  if (place === -1) return 0;
  return pickOrder.length === 1 ? sum(values) : (values[place] ?? 0);
}

// Rozgrywa kilka następnych tur (wszyscy grają zachłannie, bez żetonów) i zwraca wartość
// nagród, które zdobędzie bot. Co zdobędą inni, nie ma dla niego znaczenia
function playout(players, board, playerId, first) {
  let gained = 0;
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
      if (complete) {
        gained += rewardShare(after, getPickOrder(after, player.id, players), playerId);
      }
      board = board.map((entry) => (entry !== invention ? entry : complete ? null : after));
      // został jeden wynalazek: era się kończy
      if (board.filter(Boolean).length <= 1) break;
    } else players = wakeAll(players, player.id);
    turn = (turn + 1) % players.length;
  }

  // niedokończone wynalazki, w których bot prowadzi, liczą się częściowo
  for (const invention of board) {
    if (!invention) continue;
    const [leader, second] = getShares(invention);
    if (leader?.playerId === playerId && leader.count > (second?.count ?? 0)) {
      gained += (leader.share / 2) * rewardValues(invention)[0];
    }
  }
  return gained;
}

function bestPlacement({ player, players, board, level }) {
  if (errs(level, "placement")) return randomOf(placements(player, board));
  const bonus = thinksOfSequence(level) ? sequenceBonus(player) : noBonus;
  if (level !== "hard") return greedyPlacement(player, board, bonus);

  const rivals = players.filter((other) => other.id !== player.id && !isMate(player, other));
  const candidates = placements(player, board)
    .map((option) => ({
      option,
      score: scorePlacement({ ...option, player, rivals, level }) + bonus(option.invention),
    }))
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

// Wagi ulepszeń, w przybliżeniu w punktach zwycięstwa
const WEIGHTS = {
  era: 0.1, // za każdy wynalazek, przy którym ulepszenie się przyda
  quest: { easy: 0.3, hard: 1 }, // za krok do Oświecenia
};

// Ile punktów z zadania wynalazcy przypada na to ulepszenie: im mniej brakuje do końca,
// tym więcej (ostatni brakujący krok = cała nagroda). 0 = zadanie tego nie wymaga
function questGain(inventor, statIndex, value) {
  const quest = getQuest(inventor);
  if (quest[statIndex] < value) return 0;
  const missing = sum(quest.map((goal, i) => Math.max(0, goal - inventor.stats[i])));
  return inventor.questReward / missing;
}

// Ocena ulepszenia: przydatność w tej erze i zadanie naukowca. 0 = strata żetonu.
// (statystyki zbędnej w tej erze bot nie rusza, chyba że wymaga jej zadanie)
const upgradeWorth = (inventor, statIndex, value, state) =>
  usefulness(statIndex, value, state) * WEIGHTS.era +
  questGain(inventor, statIndex, value) * WEIGHTS.quest[state.level];

// Najlepsze miejsce na ulepszenie do `value`: { inventor, statIndex, worth } albo null
function bestUpgrade(player, value, state) {
  const options = player.inventors.flatMap((inventor) =>
    upgradableStats(inventor, value).map((statIndex) => ({
      inventor,
      statIndex,
      worth: upgradeWorth(inventor, statIndex, value, state),
    }))
  );
  // przy tej samej ocenie: lepszy wynalazca staje się jeszcze lepszy
  return best(
    options.filter(({ worth }) => worth > 0),
    ({ inventor, worth }) => worth + sum(inventor.stats) * 0.03 + Math.random() * 0.01
  );
}

// Czy warto zatrzymać żeton: któryś wynalazca jest o krok od tego, żeby go użyć
const worthKeeping = (player, value, state) =>
  player.inventors.some((inventor) =>
    STAT_KEYS.some(
      (_, i) =>
        inventor.stats[i] === value - 2 && upgradeWorth(inventor, i, value, state) > 0
    )
  );

// Ulepszenie to dopiero krok do punktów z zadania, a łańcuch daje je od razu i może jeszcze
// zyskać. Bot odwraca go więc tylko wtedy, gdy ulepszenie jest warte wyraźnie więcej.
const CHAIN_RESERVE = 2;

function upgradeMove(player, state) {
  // najpierw żeton, który da najwięcej
  const move = best(
    player.equipment
      .filter((item) => getItemAction(item) === "upgrade")
      .map((item) => ({ item, target: bestUpgrade(player, getUpgradeValue(item), state) }))
      .filter(({ target }) => target),
    ({ target }) => target.worth
  );
  if (move) {
    return {
      type: "upgrade",
      item: move.item,
      inventorId: move.target.inventor.id,
      statIndex: move.target.statIndex,
    };
  }

  // Przodem nieprzydatny (za wysokie ulepszenie albo jego duplikat): odwraca na +1
  if (!bestUpgrade(player, FLIPPED_UPGRADE, state)) return null;
  // żeton punktów poświęca tylko wtedy, gdy ulepszenie da mu więcej niż te punkty
  const gain = bestUpgrade(player, FLIPPED_UPGRADE, state).worth;
  const spare = player.equipment.find((item) => {
    if (item.flipped) return false;
    if (item.points) return gain > item.points;
    if (item.type === "chain") return gain > pointsHeld(player, item) + CHAIN_RESERVE;
    const action = getItemAction(item);
    if (action !== "upgrade") return action === null;
    const duplicate = player.equipment.some(
      (other) => other.id !== item.id && !other.flipped && other.type === item.type
    );
    return duplicate || !worthKeeping(player, item.value, state);
  });
  return spare ? { type: "flip", item: spare } : null;
}

/* ---------- Kuźnia ---------- */

const FORGE_COST = 0.3; // żeton jeszcze nic nie da, ale zaraz może się przydać sam

// Wykuwa, jeśli punkty za wykucie i nowe ulepszenie dadzą mu więcej niż oba żetony osobno.
// Czasem trzeba najpierw odwrócić któryś z nich na 1.
//   { type: "flip", item } albo { type: "forge", item, other } albo null
function forgeMove(player, state) {
  // ile żeton o tej wartości dałby sam
  const alone = (value) =>
    bestUpgrade(player, value, state)?.worth ?? (worthKeeping(player, value, state) ? FORGE_COST : 0);
  const sides = player.equipment
    // kawa i dwa klocki więcej dają same
    .filter((item) => !item.forged && ["upgrade", null].includes(getItemAction(item)))
    .flatMap((item) => {
      const value = getUpgradeValue(item);
      const cost = value === null ? 0 : alone(value);
      const front = value === null ? [] : [{ item, side: item, cost }];
      // odwrócony przestaje dawać punkty (żeton punktów, łańcuch)
      const back = item.flipped
        ? []
        : [{
            item,
            side: { ...item, flipped: true },
            cost: pointsHeld(player, item) + Math.max(cost, alone(FLIPPED_UPGRADE)),
          }];
      return [...front, ...back];
    });
  const plan = best(
    sides.flatMap((first, i) =>
      sides.slice(i + 1).flatMap((second) => {
        const value = getForgedValue(first.side, second.side);
        if (value === null) return [];
        const worth = bestUpgrade(player, value, state)?.worth ?? 0;
        return [{ first, second, gain: value + worth - first.cost - second.cost }];
      })
    ),
    ({ gain }) => gain
  );
  if (!plan || plan.gain <= 0) return null;
  const { first, second } = plan;
  const turned = [first, second].find(({ item, side }) => item !== side);
  return turned
    ? { type: "flip", item: turned.item }
    : { type: "forge", item: first.item, other: second.item };
}

/* ---------- Tryb drużynowy: poczta gołębia ---------- */

// Po tylu swoich turach bez użycia żetonu bot może go oddać komuś z drużyny
export const GIFT_AFTER = 3;

// Ile ten żeton da od razu komuś innemu (0 = też go nie użyje)
function giftWorth(mate, item, state) {
  const action = getItemAction(item);
  if (action === "upgrade") return bestUpgrade(mate, getUpgradeValue(item), state)?.worth ?? 0;
  if (action === "coffee") return mate.inventors.filter(({ asleep }) => asleep).length >= 2 ? 0.5 : 0;
  if (action === "bonus") return 0.3;
  return item.type === "chain" ? sequenceGain(mate, { item }) : 0;
}

// idle: id żetonów, których bot od dawna nie używa. Tych, które dają mu punkty, nie oddaje
function giftMove({ player, players, era, idle }, state) {
  if (player.group === null || giftsLeft(player, era) === 0) return null;
  const options = player.equipment
    .filter((item) => idle.includes(item.id) && pointsHeld(player, item) <= 0)
    .flatMap((item) =>
      players
        .filter((other) => isMate(player, other))
        .map((mate) => ({ type: "gift", item, toId: mate.id, worth: giftWorth(mate, item, state) }))
    )
    .filter(({ worth }) => worth > 0);
  return best(options, ({ worth }) => worth);
}

/* ---------- Szybka gra: ulepszenia po erze ---------- */

// Najlepsze ulepszenia na następną erę: [[numer wynalazcy, numer statystyki]].
// eraInventions: wynalazki następnej ery (po ostatniej liczą się już tylko zadania)
export function decideGrowth(player, eraInventions, level) {
  const state = { board: [], eraInventions, level };
  const noise = level === "easy" ? 1.5 : 0.01;
  return player.inventors
    .flatMap((inventor, index) =>
      STAT_KEYS.flatMap((_, statIndex) =>
        canGrow(inventor, statIndex)
          ? [{
              pick: [index, statIndex],
              worth: upgradeWorth(inventor, statIndex, inventor.stats[statIndex] + 1, state) + Math.random() * noise,
            }]
          : []
      )
    )
    .sort((a, b) => b.worth - a.worth)
    .slice(0, growthLimit(player))
    .map(({ pick }) => pick);
}

/* ---------- Dogrywka po ostatniej erze ---------- */

// Żetony, które już się nie przydadzą, bot przekuwa na punkty: para o najwyższej wartości
// po odjęciu tego, co straci na odwróceniu
function lastForge(player, level) {
  const sides = player.equipment
    .filter((item) => !item.forged)
    .flatMap((item) => [
      ...(getUpgradeValue(item) === null ? [] : [{ item, side: item, cost: 0 }]),
      ...(item.flipped || level !== "hard"
        ? []
        : [{ item, side: { ...item, flipped: true }, cost: pointsHeld(player, item) }]),
    ]);
  const plan = best(
    sides.flatMap((first, i) =>
      sides.slice(i + 1).flatMap((second) => {
        const value = getForgedValue(first.side, second.side);
        return value === null ? [] : [{ first, second, gain: value - first.cost - second.cost }];
      })
    ),
    ({ gain }) => gain
  );
  if (!plan || plan.gain <= 0) return null;
  const { first, second } = plan;
  const turned = [first, second].find(({ item, side }) => item !== side);
  return turned
    ? { type: "flip", item: turned.item }
    : { type: "forge", item: first.item, other: second.item };
}

// Przed podliczeniem liczą się już tylko punkty: bot ulepsza wynalazcę, którego zdąży oświecić,
// jeśli zyska na tym więcej, niż straci na odwróconych żetonach (punktów i łańcucha).
// Łatwy bot sam nie wpada na odwracanie żetonów.
// Zwraca kolejny ruch ("flip", "upgrade", a z kuźnią (crafting) też "forge") albo null,
// gdy nic już nie zyska.
export function decideLastUpgrade(player, level, crafting = false) {
  const plans = player.inventors.flatMap((inventor) => {
    // brakujące ulepszenia po kolei: { statIndex, value }
    const missing = getQuest(inventor).flatMap((goal, statIndex) =>
      Array.from({ length: Math.max(0, goal - inventor.stats[statIndex]) }, (_, i) => ({
        statIndex,
        value: inventor.stats[statIndex] + 1 + i,
      }))
    );
    if (missing.length === 0 || !inventor.questReward) return [];

    // najpierw żetony, które pasują tak, jak leżą; +1 daje też każdy odwrócony
    let left = player.equipment;
    const take = (matches) => {
      const item = left.find(matches);
      left = left.filter((entry) => entry !== item);
      return item;
    };
    const steps = missing.map((step) => ({
      ...step,
      item: take((item) => getUpgradeValue(item) === step.value),
    }));
    const flipped = [];
    for (const step of steps) {
      if (step.item || step.value !== FLIPPED_UPGRADE || level !== "hard") continue;
      left = [...left].sort((a, b) => pointsHeld(player, a) - pointsHeld(player, b));
      step.item = take((item) => !item.flipped);
      if (step.item) flipped.push(step.item);
    }
    if (steps.some(({ item }) => !item)) return [];

    const after = {
      ...player,
      equipment: player.equipment.map((item) =>
        flipped.includes(item) ? { ...item, flipped: true } : item
      ),
    };
    const lost = getPoints(player).total - getPoints(after).total;
    return [{ inventor, step: steps[0], gain: inventor.questReward - lost }];
  });

  const plan = best(
    plans.filter(({ gain }) => gain > 0),
    ({ gain }) => gain
  );
  if (!plan) return crafting ? lastForge(player, level) : null;
  const { item, statIndex, value } = plan.step;
  return getUpgradeValue(item) === value
    ? { type: "upgrade", item, inventorId: plan.inventor.id, statIndex }
    : { type: "flip", item };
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
    // trudny: nie dokłada, jeśli ktoś mógłby to zaraz skończyć i zgarnąć
    const gift =
      level === "hard" &&
      !complete &&
      players.some((other) => other.id !== player.id && !isMate(player, other) && canWinNow(after, other));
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
//   { type: "forge", item, other } | { type: "gift", item, toId }
// eraInventions: wszystkie wynalazki tej ery (z nich bot wie, jakie statystyki się przydadzą)
// hurry: kończy się czas tury, więc bez żetonów od razu ruch, który ją zamyka
// crafting: działa kuźnia; era i idle (id dawno nieużywanych żetonów): do poczty gołębiej
export function decideBotMove({
  player, players, board: table, eraInventions, level, hurry = false, crafting = false, era, idle = [],
}) {
  const board = veil(table, eraInventions, player.id);
  const state = { board, eraInventions, level };
  const tokenMove = hurry || errs(level, "tokens")
    ? null
    : ((crafting ? forgeMove(player, state) : null) ??
      upgradeMove(player, state) ??
      bonusMove({ player, players, board, level }) ??
      giftMove({ player, players, era, idle }, state));
  const early = tokenMove ?? wakeMove(player, board);
  if (early) return early;

  const placement = bestPlacement({ player, players, board, level });
  return placement
    ? { type: "place", inventor: placement.inventor, inventionId: placement.invention.id }
    : { type: "end" };
}

/* ---------- Nagrody ---------- */

// Którą z wolnych nagród bierze bot. Karta daje punkty od razu; trudny weźmie zamiast niej
// ulepszenie tylko wtedy, gdy da mu więcej (np. dopełni zadanie warte 9)
export function chooseBotReward({ player, round, board, eraInventions, level, crafting = false }) {
  const free = round.rewards.filter((reward) => round.picks[reward.id] === undefined);
  if (errs(level, "reward")) return randomOf(free).id;
  const state = { board: veil(board, eraInventions, player.id), eraInventions, level };
  // czasem dolicza też to, ile nagroda wniesie do sekwencji
  const extra = thinksOfSequence(level) ? (gain) => sequenceGain(player, gain) : noBonus;

  const score = (reward) => {
    if (reward.type === "invention") {
      return (level === "hard" ? inventionPoints(reward.invention) + 1 : 100) + extra(reward);
    }
    return tokenWorth(player, reward.item, state, crafting, extra(reward));
  };
  return best(free, score).id;
}

// Ile wart jest dla bota nowy żeton. forSequence: ile punktów doda do sekwencji
function tokenWorth(player, item, state, crafting, forSequence) {
  if (state.level !== "hard") return Math.random() + forSequence;
  const action = getItemAction(item);
  // żeton punktów: tyle, ile jest wart
  if (item.points) return item.points;
  // w kuźni z każdego żetonu jest co najmniej punkt
  if (crafting && (action === "bonus" || action === "coffee")) return 1;
  if (action === "bonus") return 0.9;
  if (action === "coffee") return 0.6;
  // ulepszenie: przodem albo odwrócone na +1
  const flipped = bestUpgrade(player, FLIPPED_UPGRADE, state)?.worth ?? 0;
  if (action !== "upgrade") return Math.max(flipped, forSequence);
  const front = bestUpgrade(player, getUpgradeValue(item), state)?.worth ?? 0;
  return Math.max(front, flipped, crafting ? 1 : 0.1);
}

// Pomoc za ostatnie miejsce: numery dwóch najlepszych żetonów z listy items (HELP_TYPES).
// eraInventions: wynalazki następnej ery
export function chooseHelp({ player, items, eraInventions, level, crafting = false }) {
  const state = { board: [], eraInventions, level };
  return items
    .map((item, index) => ({ index, worth: tokenWorth(player, item, state, crafting, sequenceGain(player, { item })) }))
    .sort((a, b) => b.worth - a.worth)
    .slice(0, HELP_CHOICE)
    .map(({ index }) => index);
}
