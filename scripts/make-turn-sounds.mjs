/* Robi dźwięki tury (originals/sounds/turn/*.wav): tyknięcie zegara, sygnał „Twoja tura”,
   kucie ulepszenia, ruletkę i misę dźwiękową Nirwany.
   Uruchomienie: node scripts/make-turn-sounds.mjs, a potem node scripts/compress-media.mjs turn
   Wszystkie są syntezowane, więc zamiast każdego pliku można wstawić własne nagranie. */
import { mkdirSync, writeFileSync } from "node:fs";

const RATE = 32000;
const OUT = new URL("../originals/sounds/turn/", import.meta.url);
const TAU = Math.PI * 2;

let seed = 11;
const noise = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};

// render(t): próbka w chwili t (s); głośność wyrównana do peak, końcówka wyciszona
function save(name, seconds, peak, render) {
  const samples = Float32Array.from({ length: Math.ceil(seconds * RATE) }, (_, i) => render(i / RATE));
  const loudest = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write("RIFF", 0);
  data.writeUInt32LE(data.length - 8, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20); // PCM
  data.writeUInt16LE(1, 22); // mono
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((value, i) => {
    const tail = Math.min(1, (samples.length - i) / (0.02 * RATE));
    data.writeInt16LE(Math.round((value / loudest) * peak * tail * 32767), 44 + i * 2);
  });
  writeFileSync(new URL(name, OUT), data);
  console.log(name, `${Math.round(data.length / 1024)} kB`);
}

mkdirSync(OUT, { recursive: true });

// Tyknięcie: krótki trzask mechanizmu i drewniana skrzynka zegara
save("tick.wav", 0.16, 0.9, (t) =>
  noise() * Math.exp(-t / 0.0018) +
  0.9 * Math.sin(TAU * 2350 * t) * Math.exp(-t / 0.007) +
  0.7 * Math.sin(TAU * 890 * t) * Math.exp(-t / 0.02) +
  0.35 * Math.sin(TAU * 310 * t) * Math.exp(-t / 0.035)
);

// Twoja tura: dwa uderzenia dzwonka, drugie wyżej (kwarta)
const bell = (t, pitch) =>
  t < 0
    ? 0
    : Math.min(1, t / 0.003) *
      [[1, 1, 0.55], [2, 0.5, 0.35], [2.76, 0.35, 0.2], [5.4, 0.16, 0.08]].reduce(
        (sum, [ratio, gain, decay]) => sum + gain * Math.sin(TAU * pitch * ratio * t) * Math.exp(-t / decay),
        0
      );
// Kucie: pięć coraz mocniejszych uderzeń młota w kowadło w tych samych chwilach co w animacji
// (FORGE_HITS i FORGE_TIME w forge.js), do tego szum paleniska i syk hartowania na końcu
const FORGE_TIME = 2.6;
const FORGE_HITS = [0.22, 0.36, 0.5, 0.62, 0.74];
const clang = (t) =>
  t < 0
    ? 0
    : noise() * Math.exp(-t / 0.004) +
      [[1, 1, 0.16], [1.52, 0.8, 0.12], [2.63, 0.6, 0.09], [4.1, 0.35, 0.05]].reduce(
        (sum, [ratio, gain, decay]) => sum + gain * Math.sin(TAU * 1180 * ratio * t) * Math.exp(-t / decay),
        0
      ) +
      0.8 * Math.sin(TAU * 160 * t) * Math.exp(-t / 0.05);
let roar = 0;
save("forge.wav", FORGE_TIME, 0.85, (t) => {
  const part = t / FORGE_TIME;
  // szum przepuszczony przez prosty filtr: zostaje niski pomruk ognia
  roar += (noise() - roar) * 0.03;
  const fire = roar * 1.6 * Math.min(1, part / 0.12) * Math.min(1, (1 - part) / 0.2);
  const after = t - 0.77 * FORGE_TIME;
  const hiss = after < 0 ? 0 : 0.3 * noise() * Math.min(1, after / 0.03) * Math.exp(-after / 0.16);
  const hits = FORGE_HITS.reduce((sum, at, i) => sum + (0.6 + i * 0.12) * clang(t - at * FORGE_TIME), 0);
  return hits + fire + hiss;
});

// Ruletka: piłka toczy się po torze coraz wolniej, a potem stuka o ścianki przegródek i wpada do jednej.
// Chwile jak w locie piłki (casino.js): schodzi z toru po FALL, leży po LAND, a między nimi podskakuje
const SPIN_TIME = 6.2;
const LAND = 0.8 * SPIN_TIME;
const FALL = 0.68 * LAND;
const BOUNCES = [0.3, 0.55, 0.78, 0.93, 1].map((part) => FALL + (LAND - FALL) * part);
const clack = (t) =>
  t < 0
    ? 0
    : noise() * Math.exp(-t / 0.002) +
      0.9 * Math.sin(TAU * 1750 * t) * Math.exp(-t / 0.012) +
      0.6 * Math.sin(TAU * 620 * t) * Math.exp(-t / 0.03);
let rolling = 0;
save("roulette.wav", SPIN_TIME, 0.8, (t) => {
  // prędkość piłki maleje do zera przy lądowaniu; szum i jego falowanie zwalniają razem z nią
  const speed = Math.max(0, 1 - t / LAND) ** 0.75;
  rolling += (noise() - rolling) * (0.08 + 0.25 * speed);
  const lap = 1 + 0.35 * Math.sin(TAU * 6 * (1 - (1 - Math.min(1, t / LAND)) ** 1.75));
  const roll = rolling * lap * speed * Math.min(1, t / 0.15) * (t < LAND ? 1 : 0);
  const hits = BOUNCES.reduce((sum, at, i) => sum + (0.9 - i * 0.13) * clack(t - at), 0);
  return roll + 0.8 * hits;
});

// Nirwana: uderzenie w misę dźwiękową, która długo wybrzmiewa i lekko faluje, a nad nią trzy jasne tony
const BOWL = [[1, 1, 1.5], [2.71, 0.55, 0.9], [5.18, 0.22, 0.45]];
const bowl = (t) =>
  Math.min(1, t / 0.02) *
  BOWL.reduce(
    (sum, [ratio, gain, decay]) =>
      sum +
      gain * Math.exp(-t / decay) *
        // dwa prawie równe tony razem falują
        (Math.sin(TAU * 196 * ratio * t) + Math.sin(TAU * (196 * ratio + 2.4) * t)),
    0
  );
save("nirvana.wav", 3.6, 0.8, (t) =>
  bowl(t) + [[0.35, 784], [0.6, 987.8], [0.85, 1174.7]].reduce((sum, [at, pitch]) => sum + 0.4 * bell(t - at, pitch), 0)
);

save("your-turn.wav", 1.5, 0.75, (t) => bell(t, 587.3) + 1.1 * bell(t - 0.17, 784));
