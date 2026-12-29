/* Robi dźwięki finału gry (originals/sounds/finale/*.wav): fanfary, fajerwerki, werbel i licznik.
   Uruchomienie: node scripts/make-finale-sounds.mjs, a potem node scripts/compress-media.mjs finale
   Wszystko jest syntezowane, więc zamiast każdego pliku można wstawić własne nagranie. */
import { mkdirSync, writeFileSync } from "node:fs";

const RATE = 32000;
const OUT = new URL("../originals/sounds/finale/", import.meta.url);
const TAU = Math.PI * 2;

// Stałe ziarno: za każdym razem powstają te same pliki
let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const noise = () => random() * 2 - 1;
const buffer = (seconds) => new Float32Array(Math.ceil(seconds * RATE));
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Dęty blaszany: harmoniczne, których przybywa z głośnością (im głośniej, tym jaśniej)
function brass(out, at, length, midi, gain) {
  for (let voice = 0; voice < 2; voice++) {
    const base = hz(midi) * (1 + (voice ? 0.0022 : -0.0018));
    const start = at + voice * 0.009;
    const count = Math.min(22, Math.floor(RATE / 2.3 / base));
    const phases = Array.from({ length: count }, () => random() * TAU);
    const total = Math.floor((length + 0.16) * RATE);
    let phase = 0;
    for (let i = 0; i < total; i++) {
      const t = i / RATE;
      const attack = Math.min(1, t / 0.035);
      const release = t > length ? Math.exp(-(t - length) / 0.045) : 1;
      // akcent na początku, potem lekkie przygaszenie i narastanie długich nut
      const swell = 0.78 + 0.35 * Math.exp(-t / 0.09) + 0.2 * Math.min(1, t / 1.4);
      const level = attack * release * swell;
      const scoop = 1 - 0.018 * Math.exp(-t / 0.022);
      const vibrato = 1 + 0.0035 * Math.min(1, Math.max(0, t - 0.3) / 0.4) * Math.sin(TAU * 5.4 * t);
      phase += (TAU * base * scoop * vibrato) / RATE;
      const cutoff = 700 + 3000 * level;
      let sample = 0;
      for (let n = 1; n <= count; n++) {
        const f = base * n;
        const body = 1 / (1 + (f / cutoff) ** 3);
        const formant = 1 + 1.1 * Math.exp(-(((f - 1350) / 700) ** 2));
        sample += Math.sin(phase * n + phases[n - 1]) * body * formant * n ** -0.45;
      }
      const index = Math.floor(start * RATE) + i;
      if (index < out.length) out[index] += sample * level * gain * 0.5;
    }
  }
}

function timpani(out, at, midi, gain, decay = 0.55) {
  const base = hz(midi);
  for (let i = 0; i < decay * 5 * RATE; i++) {
    const index = Math.floor(at * RATE) + i;
    if (index >= out.length) break;
    const t = i / RATE;
    const glide = 1 + 0.06 * Math.exp(-t / 0.03);
    const tone =
      Math.sin(TAU * base * glide * t) +
      0.5 * Math.sin(TAU * base * 1.5 * t) * Math.exp(-t / 0.2) +
      0.3 * Math.sin(TAU * base * 1.99 * t) * Math.exp(-t / 0.12);
    out[index] += gain * (tone * Math.exp(-t / decay) + noise() * 0.5 * Math.exp(-t / 0.008));
  }
}

function cymbal(out, at, gain, decay) {
  let last = 0;
  let previous = 0;
  for (let i = 0; i < decay * 4 * RATE; i++) {
    const index = Math.floor(at * RATE) + i;
    if (index >= out.length) break;
    const x = noise();
    // górnoprzepustowo: sam syk blachy
    last = 0.72 * (last + x - previous);
    previous = x;
    const t = i / RATE;
    out[index] += last * gain * Math.min(1, t / 0.004) * Math.exp(-t / decay);
  }
}

// Pogłos sali: grzebienie i wszechprzepustowe (Schroeder)
function reverb(dry, wet) {
  const sum = new Float32Array(dry.length);
  for (const [seconds, feedback] of [[0.0297, 0.8], [0.0371, 0.78], [0.0411, 0.77], [0.0437, 0.75]]) {
    const size = Math.floor(seconds * RATE);
    const line = new Float32Array(size);
    let damp = 0;
    for (let i = 0; i < dry.length; i++) {
      const delayed = line[i % size];
      damp += 0.55 * (delayed - damp);
      line[i % size] = dry[i] + damp * feedback;
      sum[i] += delayed * 0.25;
    }
  }
  for (const seconds of [0.005, 0.0017]) {
    const size = Math.floor(seconds * RATE);
    const line = new Float32Array(size);
    for (let i = 0; i < sum.length; i++) {
      const delayed = line[i % size];
      const value = sum[i] + delayed * -0.7;
      line[i % size] = value;
      sum[i] = delayed + value * 0.7;
    }
  }
  return dry.map((value, i) => value + sum[i] * wet);
}

function save(name, samples, peak = 0.9) {
  const top = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  const fade = Math.floor(0.05 * RATE);
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write("RIFF", 0);
  data.writeUInt32LE(36 + samples.length * 2, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((value, i) => {
    const end = Math.min(1, (samples.length - i) / fade);
    data.writeInt16LE(Math.round((value / top) * peak * end * 32767), 44 + i * 2);
  });
  writeFileSync(new URL(name, OUT), data);
  console.log(name, `${(samples.length / RATE).toFixed(1)} s`, `${Math.round(data.length / 1024)} kB`);
}

mkdirSync(OUT, { recursive: true });

/* Fanfara w B-dur na trzy trąbki, puzon, kotły i talerze */
{
  const out = buffer(8.2);
  const beat = 0.46;
  const third = beat / 3;
  // [początek w uderzeniach, długość, głosy trąbek, bas]
  const score = [
    [0, third * 0.8, [70, 65, 62]],
    [1 / 3, third * 0.8, [70, 65, 62]],
    [2 / 3, third * 0.8, [70, 65, 62]],
    [1, beat * 1.35, [74, 70, 65], 46],
    [2.5, beat * 0.4, [70, 65, 62]],
    [3, beat * 1.35, [77, 74, 70], 46],
    [4.67, third * 0.8, [75, 72, 67]],
    [5, beat * 0.85, [77, 74, 70], 46],
    [6, beat * 0.85, [79, 75, 70], 51],
    [7, beat * 0.28, [77, 72, 69], 53],
    [7.33, third * 0.8, [77, 72, 69], 53],
    [7.67, third * 0.8, [79, 75, 72], 53],
    [8, beat * 5.6, [82, 77, 74, 70], 46],
  ];
  for (const [at, length, voices, low] of score) {
    voices.forEach((midi, i) => brass(out, at * beat, length, midi, i === 0 ? 0.11 : 0.075));
    if (low) {
      brass(out, at * beat, length, low, 0.075);
      brass(out, at * beat, length, low + 12, 0.055);
    }
  }
  for (const at of [1, 3, 5, 6, 7]) timpani(out, at * beat, at === 6 ? 39 : 41, 0.4);
  for (let i = 0; i < 14; i++) timpani(out, (7 + i / 14) * beat, 41, 0.1 + i * 0.02, 0.3);
  timpani(out, 8 * beat, 34, 0.7, 0.9);
  cymbal(out, beat, 0.12, 0.5);
  cymbal(out, 8 * beat, 0.34, 1.1);
  save("fanfare.wav", reverb(out, 0.5));
}

/* Fajerwerki: głuchy huk, szum i trzaskanie iskier; trzy odmiany */
[
  { pitch: 58, crackles: 60, bright: 0.3 },
  { pitch: 46, crackles: 25, bright: 0.18 },
  { pitch: 70, crackles: 110, bright: 0.42 },
].forEach(({ pitch, crackles, bright }, n) => {
  const out = buffer(2);
  let low = 0;
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    low += bright * Math.exp(-t / 0.5) * (noise() - low);
    phase += (TAU * pitch * (0.6 + 0.9 * Math.exp(-t / 0.06))) / RATE;
    out[i] =
      Math.sin(phase) * 0.9 * Math.exp(-t / 0.22) +
      low * 1.3 * Math.exp(-t / 0.28) +
      noise() * 0.5 * Math.exp(-t / 0.006);
  }
  for (let c = 0; c < crackles; c++) {
    const from = Math.floor((0.25 + random() * 1.3) * RATE);
    const level = 0.1 + random() * 0.16;
    for (let i = 0; i < 0.012 * RATE; i++) out[from + i] += noise() * level * Math.exp(-i / (0.0025 * RATE));
  }
  save(`firework-${n + 1}.wav`, reverb(out, 0.45), 0.85);
});

/* Werbel przed ogłoszeniem zwycięzcy: narasta i urywa się uderzeniem w talerz */
{
  const out = buffer(3.2);
  const end = 2.2;
  let side = 0;
  for (let t = 0; t < end; t += 0.034 + noise() * 0.003) {
    const gain = 0.12 + 0.6 * (t / end) ** 1.6;
    const from = Math.floor(Math.max(0, t) * RATE);
    side = 1 - side;
    let band = 0;
    for (let i = 0; i < 0.075 * RATE; i++) {
      const s = i / RATE;
      band += 0.62 * (noise() - band);
      out[from + i] +=
        gain * (band * Math.exp(-s / 0.022) + 0.45 * Math.sin(TAU * (185 + side * 12) * s) * Math.exp(-s / 0.018));
    }
  }
  timpani(out, end, 38, 0.8, 0.3);
  cymbal(out, end, 0.4, 0.25);
  save("drum-roll.wav", reverb(out, 0.22), 0.8);
}

/* Licznik punktów: przyspieszające kliknięcia zapadki i dzwonek na końcu */
{
  const out = buffer(1.7);
  for (let i = 0; i < 16; i++) {
    const at = Math.floor(0.9 * (1 - (1 - i / 16) ** 1.5) * RATE);
    for (let k = 0; k < 0.03 * RATE; k++) {
      const s = k / RATE;
      out[at + k] += 0.35 * (Math.sin(TAU * (1500 + i * 45) * s) + noise() * 0.6) * Math.exp(-s / 0.005);
    }
  }
  const bell = Math.floor(0.92 * RATE);
  for (let k = 0; bell + k < out.length; k++) {
    const s = k / RATE;
    for (const [ratio, level, decay] of [[1, 0.5, 0.35], [2.76, 0.3, 0.16], [5.4, 0.16, 0.07]]) {
      out[bell + k] += level * Math.sin(TAU * 1175 * ratio * s) * Math.exp(-s / decay);
    }
  }
  save("score-count.wav", reverb(out, 0.2), 0.7);
}
