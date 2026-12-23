/* Sekwencje numerów kategorii (0–9) z zebranych kart wynalazków.
   Sekwencja zaczyna się od 0 i rośnie co 1; daje tyle punktów, ile wynosi jej
   ostatni numer (0,1,2,3 to 3 punkty), więc samo 0 nic nie daje i nie jest sekwencją.
   Każda karta liczy się raz: pierwszą sekwencję tworzą pierwsze egzemplarze numerów,
   a kolejną wyłącznie powtórzone karty (0,0,1,1,2 to 0,1,2 oraz 0,1).
   Łańcuch zastępuje numer, którego brakuje (także 0), ale tylko gdy dalej leży prawdziwa
   karta: sekwencji nie da się nim przedłużyć na końcu. */

export const SEQUENCE_NUMBERS = 10;

// Możliwe przebiegi jednej sekwencji: przed każdą luką może się skończyć
// albo (jeśli starczy łańcuchów na całą lukę) iść dalej. has: czy jest karta z numerem i
function possibleRuns(has, chains) {
  const runs = [];
  let steps = [];
  let used = 0;
  let number = 0;
  while (number < SEQUENCE_NUMBERS) {
    if (has[number]) {
      steps = [...steps, { number, chain: false }];
      number += 1;
      continue;
    }
    if (steps.length > 0) runs.push({ steps, used });
    const nextCard = has.findIndex((owned, i) => owned && i > number);
    const gap = nextCard - number;
    if (nextCard === -1 || used + gap > chains) return runs;
    for (; number < nextCard; number++) steps = [...steps, { number, chain: true }];
    used += gap;
  }
  return [...runs, { steps, used }];
}

// Punkty za sekwencję: jej ostatni numer
export const sequencePoints = (steps) => steps.at(-1).number;

const pointsOf = (sequences) => sequences.reduce((sum, steps) => sum + sequencePoints(steps), 0);

// cards: numery kart, np. [0, 1, 3]; chains: ile jest łańcuchów.
// Zwraca układ dający najwięcej punktów: [[{ number, chain }], ...]
export function findSequences(cards, chains = 0) {
  const counts = Array(SEQUENCE_NUMBERS).fill(0);
  for (const number of cards) if (number in counts) counts[number] += 1;

  const layers = Array.from({ length: Math.max(...counts) }, (_, copy) =>
    counts.map((count) => count > copy)
  );

  // Rozdziela łańcuchy między sekwencje
  const solve = (index, freeChains) => {
    if (index === layers.length) return [];
    let best = solve(index + 1, freeChains);
    // od przebiegu z najmniejszą liczbą łańcuchów: przy remisie nie zużywa ich na darmo
    for (const { steps, used } of possibleRuns(layers[index], freeChains)) {
      const sequences = [steps, ...solve(index + 1, freeChains - used)];
      if (pointsOf(sequences) > pointsOf(best)) best = sequences;
    }
    return best;
  };
  return solve(0, chains);
}
