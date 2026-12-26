/* Losowanie rozdania. Zwykle Math.random(), a w grze sieciowej z ziarna, żeby wszyscy gracze
   dostali te same karty, żetony i ich id: seeded("ziarno", () => dealBoard(...)). */

let source = null;

// Skrót tekstu (xmur3) jako stan początkowy generatora mulberry32
function generator(seed) {
  let hash = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    hash = Math.imul(hash ^ seed.charCodeAt(i), 3432918353);
    hash = (hash << 13) | (hash >>> 19);
  }
  return () => {
    hash = (hash + 0x6d2b79f5) | 0;
    let x = Math.imul(hash ^ (hash >>> 15), 1 | hash);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

// Wszystko, co run wylosuje (synchronicznie), zależy tylko od ziarna
export function seeded(seed, run) {
  const outer = source;
  source = generator(seed);
  try {
    return run();
  } finally {
    source = outer;
  }
}

export const random = () => (source ?? Math.random)();

let nextId = 1;
// Id w obrębie gry: kolejny numer, a przy ziarnie liczba z niego, taka sama u wszystkich
export const uniqueId = (prefix) =>
  source ? `${prefix}-s${Math.floor(source() * 2 ** 32).toString(36)}` : `${prefix}-${nextId++}`;
