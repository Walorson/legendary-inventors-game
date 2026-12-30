/* Sekwencja numerów kategorii (0–9) z zebranych kart wynalazków.
   Zaczyna się od 0 i rośnie co 1; daje dwa razy tyle punktów, ile wynosi jej
   ostatni numer (0,1,2,3 to 6 punktów), więc samo 0 nic nie daje i nie jest sekwencją.
   Gracz ma tylko jedną sekwencję, najwyżej za 18 punktów: powtórzone karty nic nie dodają.
   Łańcuch zastępuje numer, którego brakuje (także 0), ale tylko gdy dalej leży prawdziwa
   karta: sekwencji nie da się nim przedłużyć na końcu. */

/* W szybkiej grze (flex) sekwencji może być kilka i każda zaczyna się od dowolnego numeru.
   Każdy numer po pierwszym daje 2 punkty (3,4,5 to 4 punkty), a w sekwencji połączonej
   łańcuchem liczy się też pierwszy (3–5 i 7–9 z łańcuchem za 6 to 7 numerów, 14 punktów). */

export const SEQUENCE_NUMBERS = 10;

// Ile punktów daje każdy krok sekwencji
const SEQUENCE_STEP_POINTS = 2;

// Mistrz dokumentacji: każdy łańcuch podwaja punkty sekwencji, ale razem najwyżej tyle razy
const MAX_CHAIN_BOOST = 4;
const chainBoost = (steps) =>
  Math.min(MAX_CHAIN_BOOST, 2 ** steps.filter(({ chain }) => chain).length);

// Punkty za sekwencję: jej ostatni numer razy SEQUENCE_STEP_POINTS (pusta: 0),
// a przy flex: ile ma numerów, bez pierwszego, chyba że jest w niej łańcuch
// archivist: gracz jest Mistrzem dokumentacji
export function sequencePoints(steps, flex = false, archivist = false) {
  const boost = archivist ? chainBoost(steps) : 1;
  if (!flex) return (steps.at(-1)?.number ?? 0) * SEQUENCE_STEP_POINTS * boost;
  const scored = steps.some(({ chain }) => chain) ? steps.length : steps.length - 1;
  return Math.max(0, scored) * SEQUENCE_STEP_POINTS * boost;
}

// cards: numery kart, np. [0, 1, 3]; chains: ile jest łańcuchów.
// Zwraca najdłuższą sekwencję: [{ number, chain }, ...] albo [], gdy jej nie ma
export function findSequence(cards, chains = 0) {
  const steps = [];
  let length = 0; // do ostatniej karty; dalej są już tylko łańcuchy
  for (let number = 0, free = chains; number < SEQUENCE_NUMBERS; number++) {
    const chain = !cards.includes(number);
    if (chain && free-- <= 0) break;
    steps.push({ number, chain });
    if (!chain) length = steps.length;
  }
  return length > 1 ? steps.slice(0, length) : [];
}

/* ---------- Szybka gra ---------- */

// Ciągi kolejnych numerów z kart i z łańcuchów położonych w podanych lukach,
// albo null, gdy któryś łańcuch leży na końcu ciągu, a nie między kartami
function splitRuns(owned, chained) {
  const runs = [];
  for (let number = 0; number < SEQUENCE_NUMBERS; number++) {
    const chain = chained.includes(number);
    if (!chain && !owned.has(number)) continue;
    const last = runs.at(-1);
    if (last?.at(-1).number === number - 1) last.push({ number, chain });
    else runs.push([{ number, chain }]);
  }
  return runs.some((run) => run[0].chain || run.at(-1).chain) ? null : runs;
}

const flexCache = new Map(); // boty pytają o to samo setki razy na ruch

// Najlepsze sekwencje: łańcuchy wskakują w te luki, które dają razem najwięcej punktów.
// Zwraca listę sekwencji (co najmniej dwa numery każda), od najniższej
export function findFlexSequences(cards, chains = 0, archivist = false) {
  const owned = new Set(cards);
  const key = `${[...owned].sort().join("")}/${Math.min(chains, SEQUENCE_NUMBERS)}/${archivist}`;
  if (flexCache.has(key)) return flexCache.get(key);

  const gaps = Array.from({ length: SEQUENCE_NUMBERS }, (_, number) => number).filter((number) => !owned.has(number));
  let found = [];
  let top = -1;
  // wszystkie zestawy luk, od najmniejszych: przy remisie wygrywa ten, który zużywa mniej łańcuchów
  let sets = [[]];
  for (let size = 0; size <= Math.min(chains, gaps.length); size++) {
    for (const chained of sets) {
      const runs = splitRuns(owned, chained)?.filter((run) => run.length > 1);
      if (!runs) continue;
      const points = runs.reduce((sum, run) => sum + sequencePoints(run, true, archivist), 0);
      if (points > top) [found, top] = [runs, points];
    }
    sets = sets.flatMap((set) => gaps.filter((gap) => gap > (set.at(-1) ?? -1)).map((gap) => [...set, gap]));
  }
  flexCache.set(key, found);
  return found;
}
