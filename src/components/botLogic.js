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
  FLIPPED_UPGRADE,
  SLIP_CHANCE,
  STAT_KEYS,
  allAsleep,
  bonusBlocks,
  buyPatent,
  canAnyoneContribute,
  canWinNobel,
  contributionSize,
  countContributions,
  emptySlots,
  getContribution,
  getForgedValue,
  getItemAction,
  getPoints,
  getUpgradeValue,
  giftsLeft,
  growthLimit,
  canGrow,
  canUseMore,
  hasProfession,
  inventionPoints,
  isEnlightened,
  isInventionComplete,
  isMate,
  lossesOf,
  needsWaking,
  nextQuest,
  patentPrice,
  placeBlocks,
  powerOf,
  questEarned,
  questPart,
  questPoints,
  upgradableStats,
  wake,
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
const ARCHIVIST_FOCUS = 0.85; // Mistrz dokumentacji ma z niej dużo więcej
const thinksOfSequence = (level, player) =>
  Math.random() < (hasProfession(player, "archivist") ? ARCHIVIST_FOCUS : SEQUENCE_FOCUS[level]);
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
    const after = afterPlacing(invention, player.id, powerOf(inventor));
    if (!isInventionComplete(after)) return false;
    const { own, rival } = standing(after, player.id);
    return own >= rival;
  });

/* ---------- Eureka: ukryte wymagania ---------- */

// Stół oczami bota. Żetonów i wymagań nie zna, więc zgaduje tyle, co człowiek: przeciętny wynalazek
// tej ery, odkryte pola i to, co w komunikatach weszło (klocki) albo nie weszło (pełne statystyki)
const veil = (board, eraInventions) =>
  board.map((invention) => {
    if (!invention?.secret) return invention;
    const requirements = invention.filled.map(({ length }, i) => {
      if (invention.full[i]) return length;
      const average = Math.round(sum(eraInventions.map((entry) => entry.requirements[i])) / eraInventions.length);
      // dopóki nic nie przepadło, może się tu zmieścić jeszcze co najmniej jeden klocek
      return Math.max(length + 1, invention.known[i], average);
    });
    return {
      ...invention,
      secret: false,
      requirements,
      rewardItems: invention.rewardItems.map(() => ({})),
    };
  });

const canPut = (invention, inventor) =>
  contributionSize(getContribution(invention, powerOf(inventor))) > 0;

/* ---------- Wkładanie klocków ---------- */

// prized: Nobel bez Leonarda, więc za samo dokończenie dostanie punkty
function scorePlacement({ invention, inventor, player, rivals, level, prized }) {
  const power = powerOf(inventor);
  const size = contributionSize(getContribution(invention, power));
  const wasted = sum(power) - size;
  const total = sum(invention.requirements);
  const after = afterPlacing(invention, player.id, power);
  const before = standing(invention, player.id);
  const { own, rival } = standing(after, player.id);
  const complete = isInventionComplete(after);
  const leads = own > rival || (complete && own === rival);

  // najwięcej klocków, bez marnowania punktów, i jak największy procent
  // (ospałemu część klocków wypadnie, a Nobel ma punkty za samego Leonarda)
  const score =
    size * (1 - SLIP_CHANCE[inventor.tired]) * 10 - wasted * 4 + (own / total) * 20 + (leads ? 10 : 0) +
    (complete && prized ? 15 : 0);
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
// placed: wynalazki, na których w tej turze już pracował jego wynalazca (Udziałowiec)
const placements = (player, board, placed) =>
  player.inventors
    .filter((inventor) => !inventor.asleep)
    .flatMap((inventor) =>
      board
        .filter((invention) => invention && !placed.includes(invention.id) && canPut(invention, inventor))
        .map((invention) => ({ invention, inventor }))
    );

const greedyPlacement = (player, board, placed, bonus, prized) =>
  best(
    placements(player, board, placed),
    (option) =>
      scorePlacement({ ...option, player, rivals: [], level: "easy", prized }) + bonus(option.invention)
  );

/* ---------- Przewidywanie (trudny) ---------- */

const CANDIDATES = 8; // tyle najlepiej ocenionych ruchów bot sprawdza dokładniej
const PLAYOUTS = 14; // ile razy rozgrywa "w głowie" ciąg dalszy każdego z nich
const ROUNDS_AHEAD = 3; // na ile kolejek do przodu

const TOKEN_WORTH = 0.8; // przeciętna wartość żetonu bez punktów, w punktach zwycięstwa
// Nobel: tyle punktów średnio daje zdobycie Leonarda (w szybkiej grze mniej)
const NOBEL_WORTH = 4;
const QUICK_NOBEL_WORTH = 2;

// Ile warte są nagrody za wynalazek, od najlepszej
const rewardValues = (invention) =>
  [
    inventionPoints(invention) + 1, // karta: punkty i krok do sekwencji
    ...(invention.rewardItems ?? []).map((item) => item.points ?? TOKEN_WORTH),
  ].sort((a, b) => b - a);

/* Bot rozgrywa "w głowie" setki tur na jeden ruch, więc stół zamienia najpierw na same liczby
   (bez pustych miejsc). Gracze i wynalazki mają tu numery kolejne:
     stats[g][w] statystyki, sizes[g][w] ich suma, awake[g][w] czy nie śpi, nobel[g] czy jako Nobel dostanie jeszcze w tej erze punkty, leonardo: kto go ma
     empty[4 * k + s] wolne pola statystyki s, left[k] razem, counts[k * gracze + g] klocki gracza */
function simulationOf(players, board, leonardoId, era) {
  const cards = board.filter(Boolean);
  const free = cards.map(emptySlots);
  return {
    cards,
    count: players.length,
    stats: players.map(({ inventors }) => inventors.map(powerOf)),
    sizes: players.map(({ inventors }) => inventors.map((inventor) => sum(powerOf(inventor)))),
    nobel: players.map((player) => canWinNobel(player, null, era)),
    nobelWorth: players[0].flexSequences ? QUICK_NOBEL_WORTH : NOBEL_WORTH, // flexSequences: szybka gra
    leonardo: players.findIndex(({ id }) => id === leonardoId),
    awake: players.map(({ inventors }) => inventors.map(({ asleep }) => !asleep)),
    empty: free.flat(),
    left: free.map(sum),
    counts: cards.flatMap((card) => {
      const counts = countContributions(card);
      return players.map(({ id }) => counts[id] ?? 0);
    }),
    totals: cards.map(({ requirements }) => sum(requirements)),
    values: cards.map(rewardValues),
  };
}

// Rozgrywa kilka następnych tur (wszyscy grają zachłannie, bez żetonów) i zwraca wartość
// nagród, które zdobędzie bot. Co zdobędą inni, nie ma dla niego znaczenia.
// me: numer bota, card i inventor: jego pierwszy ruch
function playout({ cards, count, stats, sizes, nobel, nobelWorth, awake: awakeNow, totals, values, ...start }, me, card, inventor) {
  const awake = awakeNow.map((list) => [...list]);
  const empty = [...start.empty];
  const left = [...start.left]; // -1: ukończony
  const counts = [...start.counts];
  let { leonardo } = start;
  let prize = nobel[me];
  let cardsLeft = cards.length;
  let gained = 0;
  let turn = me;

  for (let i = 0; i <= count * ROUNDS_AHEAD; i++) {
    if (i > 0) {
      // ruch jak w greedyPlacement: ocena jak w scorePlacement na poziomie "easy"
      card = -1;
      let top = -Infinity;
      for (let w = 0; w < awake[turn].length; w++) {
        if (!awake[turn][w]) continue;
        const has = stats[turn][w];
        for (let k = 0; k < cards.length; k++) {
          if (left[k] <= 0) continue;
          const at = 4 * k;
          const size =
            Math.min(empty[at], has[0]) + Math.min(empty[at + 1], has[1]) +
            Math.min(empty[at + 2], has[2]) + Math.min(empty[at + 3], has[3]);
          if (size === 0) continue;
          const own = counts[k * count + turn] + size;
          let rival = 0;
          for (let g = 0; g < count; g++) {
            if (g !== turn && counts[k * count + g] > rival) rival = counts[k * count + g];
          }
          const leads = own > rival || (size === left[k] && own === rival);
          const score =
            size * 10 - (sizes[turn][w] - size) * 4 + (own / totals[k]) * 20 + (leads ? 10 : 0) +
            Math.random() * 6;
          if (score > top) [top, card, inventor] = [score, k, w];
        }
      }
    }

    if (card >= 0) {
      awake[turn][inventor] = false;
      for (let s = 0; s < 4; s++) {
        const put = Math.min(empty[4 * card + s], stats[turn][inventor][s]);
        empty[4 * card + s] -= put;
        left[card] -= put;
        counts[card * count + turn] += put;
      }
      if (left[card] === 0) {
        gained += rewardShare(values[card], counts.slice(card * count, (card + 1) * count), me, turn);
        if (turn === me && prize && leonardo !== me) {
          gained += nobelWorth;
          prize = false; // tylko raz na erę
        }
        leonardo = turn;
        left[card] = -1;
        cardsLeft--;
      }
      // został jeden wynalazek: era się kończy
      if (cardsLeft <= 1) break;
    } else awake[turn].fill(true);
    turn = (turn + 1) % count;
  }

  // niedokończone wynalazki, w których bot prowadzi, liczą się częściowo
  for (let k = 0; k < cards.length; k++) {
    if (left[k] < 0) continue;
    const own = counts[k * count + me];
    let leads = own > 0;
    for (let g = 0; g < count; g++) if (g !== me && counts[k * count + g] >= own) leads = false;
    if (leads) gained += (own / totals[k] / 2) * values[k][0];
  }
  return gained;
}

// Ile z nagród za ukończony wynalazek przypadnie graczowi `me`: wybiera w swojej kolejności
// (jak w getPickOrder, last położył ostatni klocek), a jedyny uczestnik bierze wszystko.
// counts: klocki kolejnych graczy
function rewardShare(values, counts, me, last) {
  const own = counts[me];
  if (own === 0) return 0;
  const distance = (g) => (g - last + counts.length) % counts.length;
  let place = 0;
  let helpers = 0;
  counts.forEach((blocks, g) => {
    if (blocks > 0) helpers++;
    if (blocks > own || (blocks === own && distance(g) < distance(me))) place++;
  });
  return helpers === 1 ? sum(values) : (values[place] ?? 0);
}

function bestPlacement({ player, players, board, level, placed, leonardoId, era }) {
  const prized = canWinNobel(player, leonardoId, era);
  if (errs(level, "placement")) return randomOf(placements(player, board, placed));
  const bonus = thinksOfSequence(level, player) ? sequenceBonus(player) : noBonus;
  if (level !== "hard") return greedyPlacement(player, board, placed, bonus, prized);

  const rivals = players.filter((other) => other.id !== player.id && !isMate(player, other));
  const candidates = placements(player, board, placed)
    .map((option) => ({
      option,
      score: scorePlacement({ ...option, player, rivals, level, prized }) + bonus(option.invention),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, CANDIDATES);
  const simulation = simulationOf(players, board, leonardoId, era);
  const me = players.findIndex(({ id }) => id === player.id);
  return (
    best(candidates, ({ option, score }) => {
      const card = simulation.cards.indexOf(option.invention);
      const inventor = player.inventors.indexOf(option.inventor);
      let total = 0;
      for (let i = 0; i < PLAYOUTS; i++) total += playout(simulation, me, card, inventor);
      return total / PLAYOUTS + score / 100;
    })?.option ?? null
  );
}

/* ---------- Ospałość (Kredyt senny i Naukowiec) ---------- */

// Ile klocków taki wynalazca średnio dołoży tam, gdzie zmieści się ich najwięcej
const reach = (inventor, board) =>
  Math.max(0, ...board.map((invention) => invention ? contributionSize(getContribution(invention, powerOf(inventor))) : 0)) *
  (1 - SLIP_CHANCE[inventor.tired]);

// Kredyt senny: którą statystykę oddać za użycie. Tę, bez której w następnej turze zrobi najwięcej
function chooseLoss(player, inventor, invention, board) {
  const after = board.map((entry) =>
    entry === invention ? afterPlacing(invention, player.id, powerOf(inventor)) : entry
  );
  const power = powerOf(inventor);
  const without = (loss) => ({ stats: power.map((value, i) => value - (i === loss ? 1 : 0)), tired: 0 });
  return best(lossesOf(player, inventor), (loss) => reach(without(loss), after)) ?? undefined;
}

// Czy lepiej oddać turę i wyspać ospałych: po pobudce jeden ruch da co najmniej tyle, co teraz dwa
function shouldRest(player, board) {
  if (!player.inventors.some((inventor) => !inventor.asleep && needsWaking(inventor))) return false;
  const now = Math.max(...player.inventors.map((inventor) => (inventor.asleep ? 0 : reach(inventor, board))));
  return 2 * now <= Math.max(...player.inventors.map((inventor) => reach(wake(inventor), board)));
}

/* ---------- Ulepszenia ---------- */

// Ile da podniesienie statystyki do `value` w tej erze: ile wynalazków ma dla niej tyle pól.
// To, co leży na stole i jest jeszcze wolne, liczy się podwójnie. 0 = w tej erze zbędne.
const usefulness = (statIndex, value, { board, eraInventions }) =>
  eraInventions.filter((invention) => invention.requirements[statIndex] >= value).length +
  2 *
    board.filter(
      (invention) => invention && invention.requirements[statIndex] - invention.filled[statIndex].length >= value
    ).length;

// Wagi ulepszeń, w przybliżeniu w punktach zwycięstwa
const WEIGHTS = {
  era: 0.1, // za każdy wynalazek, przy którym ulepszenie się przyda
  quest: { easy: 0.3, hard: 1 }, // za krok do Oświecenia
};

// Ile punktów z zadania wynalazcy przypada na to ulepszenie: im mniej brakuje do końca,
// tym więcej (ostatni brakujący krok = cała reszta nagrody), a w częściowych zadaniach też punkty
// za tę statystykę. 0 = zadanie tego nie wymaga
function questGain(inventor, statIndex, value) {
  const { quest, reward } = nextQuest(inventor);
  if (quest[statIndex] < value) return 0;
  const missing = sum(quest.map((goal, i) => Math.max(0, goal - inventor.stats[i])));
  const rest = (reward - questEarned(inventor)) / missing;
  const hasParts = missing > 1 && quest[statIndex] === value && !isEnlightened(inventor);
  return hasParts ? rest + questPart(inventor) : rest;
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

// Czy warto zatrzymać żeton: któryś wynalazca jest o krok od tego, żeby go użyć.
// Gdy żetony znikają z końcem tury (expiring), nie ma na co czekać
const worthKeeping = (player, value, state) =>
  !state.expiring &&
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
  const flipped = bestUpgrade(player, FLIPPED_UPGRADE, state);
  if (!flipped) return null;
  // żeton punktów poświęca tylko wtedy, gdy ulepszenie da mu więcej niż te punkty
  const gain = flipped.worth;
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

// Najlepsza para żetonów z listy items. Czasem trzeba najpierw odwrócić któryś z nich na 1.
//   alone: ile żeton o tej wartości dałby sam, worth: ile (poza punktami) da wykuty
//   canFlip: czy bot bierze pod uwagę odwracanie
//   { type: "flip", item, gain } albo { type: "forge", item, other, gain } albo null, gdy nic na tym nie zyska
function bestForge(player, items, { alone, worth, canFlip = true }) {
  const sides = items.flatMap((item) => {
    const value = getUpgradeValue(item);
    const cost = value === null ? 0 : alone(value);
    const front = value === null ? [] : [{ item, side: item, cost }];
    if (item.flipped || !canFlip) return front;
    // odwrócony przestaje dawać punkty (żeton punktów, łańcuch)
    const lost = pointsHeld(player, item) + Math.max(cost, alone(FLIPPED_UPGRADE));
    return [...front, { item, side: { ...item, flipped: true }, cost: lost }];
  });
  const plan = best(
    sides.flatMap((first, i) =>
      sides.slice(i + 1).flatMap((second) => {
        const value = getForgedValue(first.side, second.side);
        return value === null ? [] : [{ first, second, gain: value + worth(value) - first.cost - second.cost }];
      })
    ),
    ({ gain }) => gain
  );
  if (!plan || plan.gain <= 0) return null;
  const { first, second, gain } = plan;
  const turned = [first, second].find(({ item, side }) => item !== side);
  return turned
    ? { type: "flip", item: turned.item, gain }
    : { type: "forge", item: first.item, other: second.item, gain };
}

// Wykuwa, jeśli punkty za wykucie i nowe ulepszenie dadzą mu więcej niż oba żetony osobno
const forgeMove = (player, state) =>
  bestForge(
    player,
    // kawa i dwa klocki więcej dają same
    player.equipment.filter((item) => !item.forged && ["upgrade", null].includes(getItemAction(item))),
    {
      alone: (value) =>
        bestUpgrade(player, value, state)?.worth ?? (worthKeeping(player, value, state) ? FORGE_COST : 0),
      worth: (value) => bestUpgrade(player, value, state)?.worth ?? 0,
    }
  );

/* ---------- Rynek przegranych patentów ---------- */

// Najlepszy zakup: { type: "buy", inventionId, patent, items, gain } albo null, gdy bot nic nie zyska.
// Płaci żetonami, których najmniej mu szkoda. worth(żeton): ile dałby mu jeszcze poza punktami,
// które ma za niego teraz
function buyMove(player, market, worth) {
  if (market.length === 0) return null;
  const cost = new Map(player.equipment.map((item) => [item, pointsHeld(player, item) + worth(item)]));
  const spare = [...player.equipment].sort((a, b) => cost.get(a) - cost.get(b));
  const points = getPoints(player).total;
  const offers = market
    .filter((patent) => patentPrice(patent) <= spare.length)
    .map((patent) => {
      const items = spare.slice(0, patentPrice(patent));
      const [after] = buyPatent([player], player.id, patent, items.map(({ id }) => id));
      const gain = getPoints(after).total - points - sum(items.map(worth));
      return { type: "buy", inventionId: patent.id, patent, items, gain };
    });
  const offer = best(offers, ({ gain }) => gain);
  return offer?.gain > 0 ? offer : null;
}

// Ile żeton może jeszcze dać w trakcie gry
const futureWorth = (player, state) => (item) => {
  if (state.expiring) return 0;
  const value = getUpgradeValue(item);
  if (value !== null) return Math.max(bestUpgrade(player, value, state)?.worth ?? 0, FORGE_COST);
  return item.points ? 0 : TOKEN_WORTH;
};

/* ---------- Tryb drużynowy: poczta gołębia ---------- */

// Po tylu swoich turach bez użycia żetonu bot może go oddać komuś z drużyny
export const GIFT_AFTER = 3;

// Ile ten żeton da od razu komuś innemu (0 = też go nie użyje)
function giftWorth(mate, item, state) {
  const action = getItemAction(item);
  if (action === "upgrade") return bestUpgrade(mate, getUpgradeValue(item), state)?.worth ?? 0;
  if (action === "coffee") return mate.inventors.filter(needsWaking).length >= 2 ? 0.5 : 0;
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
const lastForge = (player, level) =>
  bestForge(player, player.equipment.filter((item) => !item.forged), {
    alone: () => 0,
    worth: () => 0,
    canFlip: level === "hard",
  });

// Przed podliczeniem liczą się już tylko punkty: bot ulepsza wynalazcę, którego zdąży oświecić,
// jeśli zyska na tym więcej, niż straci na odwróconych żetonach (punktów i łańcucha).
// Łatwy bot sam nie wpada na odwracanie żetonów.
// Zwraca kolejny ruch ("flip", "upgrade", a z kuźnią (crafting) też "forge" i z patentami na rynku
// (market) "buy") albo null, gdy nic już nie zyska.
// W częściowych zadaniach opłaca się też dokończyć samą jedną statystykę.
export function decideLastUpgrade(player, level, crafting = false, market = []) {
  const goals = player.inventors.flatMap((inventor) => {
    // brakujące ulepszenia po kolei: { statIndex, value }
    const byStat = nextQuest(inventor).quest
      .map((goal, statIndex) =>
        Array.from({ length: Math.max(0, goal - inventor.stats[statIndex]) }, (_, i) => ({
          statIndex,
          value: inventor.stats[statIndex] + 1 + i,
        }))
      )
      .filter((steps) => steps.length > 0);
    if (byStat.length === 0 || !inventor.questReward) return [];
    const parts = questPart(inventor) > 0 && byStat.length > 1 && !isEnlightened(inventor) ? byStat : [];
    return [byStat.flat(), ...parts].map((missing) => ({ inventor, missing }));
  });
  const plans = goals.flatMap(({ inventor, missing }) => {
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
    const raised = { ...inventor, stats: inventor.stats.map((value, i) => value + steps.filter(({ statIndex }) => statIndex === i).length) };
    return [{ inventor, step: steps[0], gain: questPoints(raised) - questPoints(inventor) - lost }];
  });

  const plan = best(
    plans.filter(({ gain }) => gain > 0),
    ({ gain }) => gain
  );
  const offer = buyMove(player, market, () => 0);
  if (!plan) {
    const forged = crafting ? lastForge(player, level) : null;
    return best([offer, forged].filter(Boolean), ({ gain }) => gain);
  }
  if (offer?.gain > plan.gain) return offer;
  const { item, statIndex, value } = plan.step;
  return getUpgradeValue(item) === value
    ? { type: "upgrade", item, inventorId: plan.inventor.id, statIndex }
    : { type: "flip", item };
}

/* ---------- Dwa dowolne klocki ---------- */

// Wkłada klocki od razu, gdy będzie miał po nich największy udział w wynalazku.
// Najchętniej kończy wynalazek, potem odbiera komuś prowadzenie, a potem je powiększa.
// expiring: żeton i tak zaraz zniknie, więc lepszy każdy udział niż żaden
function bonusMove({ player, players, board, level, expiring }) {
  const item = player.equipment.find((entry) => getItemAction(entry) === "bonus");
  if (!item) return null;

  const options = board.flatMap((invention) => {
    if (!invention) return [];
    const before = standing(invention, player.id);

    let blocks = bonusBlocks(player);
    const contribution = emptySlots(invention).map((free) => {
      const count = Math.min(free, blocks);
      blocks -= count;
      return count;
    });
    const after = afterPlacing(invention, player.id, contribution);
    const complete = isInventionComplete(after);
    const { own, rival } = standing(after, player.id);
    if (!expiring && (own < rival || (own === rival && !complete))) return [];
    // trudny: nie dokłada, jeśli ktoś mógłby to zaraz skończyć i zgarnąć
    const gift =
      level === "hard" &&
      !expiring &&
      !complete &&
      players.some((other) => other.id !== player.id && !isMate(player, other) && canWinNow(after, other));
    if (gift) return [];
    const overtakes = before.rival > 0 && before.own <= before.rival;
    const share = own / sum(invention.requirements);
    if (contributionSize(contribution) === 0) return [];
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

function wakeMove(player, board, expiring, placed) {
  const sleeping = player.inventors.filter(needsWaking);
  if (sleeping.length === 0) return null;

  const coffee = player.equipment.find((item) => getItemAction(item) === "coffee");
  const mustWake = allAsleep(player) || !canAnyoneContribute(player, board, placed);
  // po pobudce też nikt nic nie dołoży: szkoda kawy i tury
  const helps = canAnyoneContribute({ ...player, inventors: sleeping.map(wake) }, board, placed);
  // Udziałowiec, który użył już kogoś w tej turze: odpocząć nie może, ale kawa da mu następnych
  if (placed.length > 0) return mustWake && coffee && helps ? { type: "coffee", item: coffee } : null;

  // Bez pobudki nic nie zrobi: kawą albo kosztem tury, losowo
  if (mustWake) {
    if (coffee && helps && Math.random() < 0.5) return { type: "coffee", item: coffee };
    return { type: "rest" };
  }
  const worthCoffee =
    expiring || sleeping.length >= 2 || sleeping.some((inventor) => sum(inventor.stats) >= GREAT_INVENTOR);
  if (coffee && helps && worthCoffee) return { type: "coffee", item: coffee };
  return shouldRest(player, board) ? { type: "rest" } : null;
}

/* ---------- Ruch bota ---------- */

// Ruletka: na dłuższą metę się na niej traci, więc trudny bot omija kasyno, a łatwy czasem próbuje
// szczęścia patentem, którego najmniej mu szkoda
const GAMBLE_CHANCE = 0.12;

function spinMove(player, level) {
  if (level !== "easy" || player.inventions.length === 0 || Math.random() >= GAMBLE_CHANCE) return null;
  const without = (id) => ({ ...player, inventions: player.inventions.filter((invention) => invention.id !== id) });
  const patent = best(player.inventions, ({ id }) => getPoints(without(id)).total);
  return { type: "spin", inventionId: patent.id, patent };
}

// Następny ruch bota:
//   { type: "upgrade", item, inventorId, statIndex } | { type: "flip", item }
//   { type: "bonus", item, inventionId, contribution } | { type: "coffee", item }
//   { type: "place", inventor, inventionId, statIndex } | { type: "rest" } | { type: "end" }
//   { type: "forge", item, other } | { type: "gift", item, toId } | { type: "spin", inventionId, patent }
//   { type: "buy", inventionId, patent, items }
// eraInventions: wszystkie wynalazki tej ery (z nich bot wie, jakie statystyki się przydadzą)
// hurry: kończy się czas tury, więc bez żetonów od razu ruch, który ją zamyka
// crafting: działa kuźnia; era i idle (id dawno nieużywanych żetonów): do poczty gołębiej
// expiring: „Brak zmian”, nieużyte żetony znikają z końcem tury; gamble: Hazard, działa kasyno
// market: przegrane patenty do wykupienia
// placed: wynalazki, na których w tej turze już kogoś użył (Udziałowiec); statIndex przy "place": co straci
// ospały wynalazca (Kredyt senny)
export function decideBotMove({
  player, players, board: table, eraInventions, level, hurry = false, crafting = false, gamble = false, era, idle = [],
  expiring = false, market = [], placed = [], leonardoId = null,
}) {
  if (hurry && placed.length > 0) return { type: "end" };
  const board = veil(table, eraInventions);
  const state = { board, eraInventions, level, expiring };
  // kuźnia albo zakup z rynku, zależnie od tego, co da więcej
  const trade = () => {
    const forged = crafting ? forgeMove(player, state) : null;
    const offer = buyMove(player, market, futureWorth(player, state));
    return best([forged, offer].filter(Boolean), ({ gain }) => gain);
  };
  const tokenMove = hurry || errs(level, "tokens")
    ? null
    : (trade() ??
      upgradeMove(player, state) ??
      bonusMove({ player, players, board, level, expiring }) ??
      giftMove({ player, players, era, idle }, state));
  const early = tokenMove ?? (canUseMore(player, placed, era) ? wakeMove(player, board, expiring, placed) : null);
  if (early) return early;
  const bet = gamble && !hurry ? spinMove(player, level) : null;
  if (bet) return bet;

  const placement = canUseMore(player, placed, era)
    ? bestPlacement({ player, players, board, level, placed, leonardoId, era })
    : null;
  if (!placement) return { type: "end" };
  const { inventor, invention } = placement;
  return { type: "place", inventor, inventionId: invention.id, statIndex: chooseLoss(player, inventor, invention, board) };
}

/* ---------- Nagrody ---------- */

// Którą z wolnych nagród bierze bot. Karta daje punkty od razu; trudny weźmie zamiast niej
// ulepszenie tylko wtedy, gdy da mu więcej (np. dopełni zadanie warte 9)
export function chooseBotReward({ player, round, board, eraInventions, level, crafting = false }) {
  const free = round.rewards.filter((reward) => round.picks[reward.id] === undefined);
  if (errs(level, "reward")) return randomOf(free).id;
  const state = { board: veil(board, eraInventions), eraInventions, level };
  // czasem dolicza też to, ile nagroda wniesie do sekwencji
  const extra = thinksOfSequence(level, player) ? (gain) => sequenceGain(player, gain) : noBonus;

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
