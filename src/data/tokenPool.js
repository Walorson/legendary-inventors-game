/* Pula żetonów: w każdej erze dokładnie tyle, ile mieści się na kartach na stole (po 2 na
   kartę; ile jest kart: boardSize w gameLogic.js). Skład jest stały, losowe jest tylko to, na której
   karcie żeton leży, więc w każdej grze jest tyle samo ulepszeń, kaw i punktów.
   Najwięcej jest ulepszeń; reszta to dodatki. */

const TOKENS_PER_CARD = 2;

// Dodatki przy danej liczbie kart; pozostałe żetony to ulepszenia (8, 9, 9 i 10).
// 3–5 kart jest tylko w szybkiej grze (ulepszeń: 3, 4 i 6)
const EXTRAS = {
  3: { coffee: 1, "any-points": 1, points: 1 },
  4: { coffee: 1, "any-points": 1, chain: 1, points: 1 },
  5: { coffee: 1, "any-points": 1, chain: 1, points: 1 },
  6: { coffee: 1, "any-points": 1, chain: 1, points: 1 },
  7: { coffee: 1, "any-points": 1, chain: 2, points: 1 },
  8: { coffee: 2, "any-points": 1, chain: 2, points: 2 },
  9: { coffee: 2, "any-points": 2, chain: 2, points: 2 },
};

// Ile są warte żetony punktów w danej erze (pierwszy i drugi)
const POINTS = { 1: [1, 3], 2: [3, 5], 3: [5, 1], 4: [1, 3], 5: [3, 5], 6: [5, 1] };

// Proporcje ulepszeń: na początku gry więcej 2, później więcej 3 i 4, gdy ma je już kto użyć
const UPGRADES = {
  1: { 2: 6, 3: 2, 4: 1 },
  2: { 2: 5, 3: 3, 4: 1 },
  3: { 2: 4, 3: 3, 4: 2 },
  4: { 2: 3, 3: 4, 4: 2 },
  5: { 2: 3, 3: 3, 4: 3 },
  6: { 2: 2, 3: 3, 4: 4 },
};

// Dzieli `count` ulepszeń według proporcji ery; każde kolejne dostaje poziom,
// któremu najwięcej brakuje do swojego udziału
function upgradeTokens(era, count) {
  const shares = Object.entries(UPGRADES[era]);
  const total = shares.reduce((sum, [, share]) => sum + share, 0);
  const given = shares.map(() => 0);
  return Array.from({ length: count }, (_, i) => {
    const lacks = shares.map(([, share], k) => (share / total) * (i + 1) - given[k]);
    const next = lacks.indexOf(Math.max(...lacks));
    given[next]++;
    return `upgrade-${shares[next][0]}`;
  });
}

// Rodzaje (type) wszystkich żetonów danej ery przy tylu kartach na stole
export function eraTokens(era, cards) {
  const { points, ...others } = EXTRAS[cards];
  const extras = [
    ...Object.entries(others).flatMap(([type, count]) => Array(count).fill(type)),
    ...POINTS[era].slice(0, points).map((value) => `points-${value}`),
  ];
  return [...extras, ...upgradeTokens(era, cards * TOKENS_PER_CARD - extras.length)];
}
