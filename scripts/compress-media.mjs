/* Robi lekkie wersje nagrań i obrazków: z originals/ do tych samych folderów w src/assets/.
   Dźwięk zapisuje jako AAC (.m4a, gra w każdej przeglądarce), obrazy jako WebP.
   Uruchomienie: node scripts/compress-media.mjs            robi tylko to, czego jeszcze nie ma
                 node scripts/compress-media.mjs roulette   robi od nowa pliki z "roulette" w ścieżce
   Potrzebny jest ffmpeg: w PATH (winget install ffmpeg) albo ścieżka do niego w zmiennej FFMPEG. */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
const FROM = fileURLToPath(new URL("../originals/", import.meta.url));
const TO = fileURLToPath(new URL("../src/assets/", import.meta.url));
const WORKERS = 4;

// Muzyka: koder AAC z Windowsa brzmi przy tej wadze lepiej niż wbudowany w ffmpeg.
// Gubi jednak pierwsze 12 ms, czyli uderzenie, od którego zaczyna się wiele efektów. Efekty robi więc
// ten drugi, z zapasem jakości: są krótkie i prawie nic nie ważą
const MUSIC = ["-c:a", process.platform === "win32" ? "aac_mf" : "aac", "-b:a", "96k"];
const EFFECT = ["-c:a", "aac", "-b:a", "160k"];

// Nagrania, z których gra puszcza tylko początek (start i maxDuration w src/sounds.js): ile sekund zostaje
const LENGTH = {
  "waking-up": 2.3,
  "discard-token": 2.4,
  "era-start": 4.5,
  scream1: 2.8,
  scream2: 2.8,
  scream3: 2.8,
};

// Największy bok w pikselach. Na ekranie obraz wynalazku i portret mają najwyżej ok. 350 px
const MAX_SIDE = 800;

function soundArgs(name, folder) {
  const length = LENGTH[name];
  const cut = length ? ["-t", String(length)] : [];
  const filters = [length && `afade=t=out:st=${length - 0.1}:d=0.1`, "aformat=sample_rates=44100|48000"];
  const codec = folder === "sounds" ? EFFECT : MUSIC;
  return ["-vn", ...cut, "-af", filters.filter(Boolean).join(","), ...codec, "-movflags", "+faststart"];
}

function pictureArgs(folder) {
  const fit = `scale='min(${MAX_SIDE},iw)':'min(${MAX_SIDE},ih)':force_original_aspect_ratio=decrease:flags=lanczos`;
  // tła menu są na cały ekran, więc zostają w swoim rozmiarze
  const size = folder === "menu" ? [] : ["-vf", fit];
  return [...size, "-pix_fmt", "yuv420p", "-c:v", "libwebp", "-quality", "80", "-compression_level", "6", "-preset", "photo"];
}

const isSound = (type) => type === ".mp3" || type === ".wav";
const only = process.argv[2];
const jobs = readdirSync(FROM, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => {
    const source = join(entry.parentPath, entry.name);
    const path = source.slice(FROM.length);
    const type = extname(path);
    const target = join(TO, path.slice(0, -type.length) + (isSound(type) ? ".m4a" : ".webp"));
    return { source, path, type, target, folder: path.split(sep)[0], name: entry.name.slice(0, -type.length) };
  })
  .filter(({ path, target }) => (only ? path.includes(only) : !existsSync(target)));

let before = 0;
let after = 0;
async function work() {
  for (let job = jobs.pop(); job; job = jobs.pop()) {
    const { source, path, type, target, folder, name } = job;
    mkdirSync(dirname(target), { recursive: true });
    const args = isSound(type) ? soundArgs(name, folder) : pictureArgs(folder);
    await run(FFMPEG, ["-v", "error", "-y", "-i", source, "-map_metadata", "-1", ...args, target]);
    const sizes = [source, target].map((file) => statSync(file).size);
    before += sizes[0];
    after += sizes[1];
    console.log(`${path}: ${sizes.map((size) => `${Math.round(size / 1000)} kB`).join(" -> ")}`);
  }
}
await Promise.all(Array.from({ length: WORKERS }, work));
console.log(`Razem: ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`);
