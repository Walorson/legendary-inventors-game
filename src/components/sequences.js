/* Sekwencja numerów kategorii (0–9) z zebranych kart wynalazków.
   Zaczyna się od 0 i rośnie co 1; daje tyle punktów, ile wynosi jej ostatni numer
   (0,1,2,3 to 3 punkty), więc samo 0 nic nie daje i nie jest sekwencją.
   Gracz ma tylko jedną sekwencję, najwyżej za 9 punktów: powtórzone karty nic nie dodają.
   Łańcuch zastępuje numer, którego brakuje (także 0), ale tylko gdy dalej leży prawdziwa
   karta: sekwencji nie da się nim przedłużyć na końcu. */

export const SEQUENCE_NUMBERS = 10;

// Punkty za sekwencję: jej ostatni numer (pusta: 0)
export const sequencePoints = (steps) => steps.at(-1)?.number ?? 0;

// cards: numery kart, np. [0, 1, 3]; chains: ile jest łańcuchów.
// Zwraca najdłuższą sekwencję: [{ number, chain }, ...] albo [], gdy jej nie ma
export function findSequence(cards, chains = 0) {
  let steps = [];
  let freeChains = chains;
  while (steps.length < SEQUENCE_NUMBERS) {
    const start = steps.length;
    // najbliższa karta, licząc od pierwszego numeru, którego jeszcze nie ma w sekwencji
    const next = Math.min(...cards.filter((number) => number >= start));
    // łańcuchy muszą starczyć na całą lukę przed nią
    if (next >= SEQUENCE_NUMBERS || next - start > freeChains) break;
    freeChains -= next - start;
    for (let number = start; number < next; number++) steps = [...steps, { number, chain: true }];
    steps = [...steps, { number: next, chain: false }];
  }
  return sequencePoints(steps) > 0 ? steps : [];
}
