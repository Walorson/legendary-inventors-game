/* Pula żetonów na całą grę: na każdej z 6 er leży 9 kart po 2 żetony, czyli 18 na erę
   i 108 razem. Każda era ma swoją część puli, więc nagrody są zawsze urozmaicone
   i nigdy nie trafi się np. pół stołu kaw. */

// W każdej erze tyle samo (razem 9)
const COMMON = {
  coffee: 2,
  "any-points": 2,
  chain: 2,
  "points-1": 1,
  "points-2": 1,
  "points-3": 1,
};

// Ulepszenia (też 9): na początku gry więcej +2, później więcej +3 i +4, gdy ma je już kto użyć
const UPGRADES = {
  1: { "upgrade-2": 6, "upgrade-3": 2, "upgrade-4": 1 },
  2: { "upgrade-2": 5, "upgrade-3": 3, "upgrade-4": 1 },
  3: { "upgrade-2": 4, "upgrade-3": 3, "upgrade-4": 2 },
  4: { "upgrade-2": 3, "upgrade-3": 4, "upgrade-4": 2 },
  5: { "upgrade-2": 3, "upgrade-3": 3, "upgrade-4": 3 },
  6: { "upgrade-2": 2, "upgrade-3": 3, "upgrade-4": 4 },
};

// Rodzaje (type) wszystkich 18 żetonów danej ery
export const eraTokens = (era) =>
  Object.entries({ ...COMMON, ...UPGRADES[era] }).flatMap(([type, count]) =>
    Array(count).fill(type)
  );
