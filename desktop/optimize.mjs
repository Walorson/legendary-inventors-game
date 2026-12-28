import { execFileSync } from "node:child_process";
import { readFile, readdir, stat, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import ffmpeg from "@ffmpeg-installer/ffmpeg";

// Vite nadaje plikom nazwy z hashem. Pracujemy wyłącznie na wynikach kompilacji.
export async function optimize(dir) {
  const names = await readdir(dir);
  const replacements = new Map();
  let saved = 0;
  for (const name of names) {
    const source = join(dir, name);
    const image = /\.(jpg|jpeg|png)$/i.test(name);
    if (!image && !name.endsWith(".mp3")) continue;
    const size = (await stat(source)).size;
    if (size < (image ? 12000 : 1000000)) continue;

    const next = name + (image ? ".webp" : ".ogg");
    const target = join(dir, next);
    if (image) {
      await sharp(source).rotate().webp({ quality: 84, effort: 5 }).toFile(target);
    } else {
      execFileSync(ffmpeg.path, [
        "-loglevel", "error", "-y", "-i", source, "-vn", "-map_metadata", "-1",
        "-c:a", "libopus", "-b:a", "96k", target,
      ], { windowsHide: true });
    }
    const gain = size - (await stat(target)).size;
    if (gain > 0) {
      replacements.set(name, next);
      saved += gain;
      await unlink(source);
    } else {
      await unlink(target);
    }
  }
  const missing = new Set(replacements.keys());
  for (const name of names.filter(n => /\.(js|css)$/.test(n))) {
    const file = join(dir, name);
    let code = await readFile(file, "utf8");
    for (const [from, to] of replacements) {
      if (code.includes(from)) missing.delete(from);
      code = code.replaceAll(from, to);
    }
    await writeFile(file, code);
  }
  if (missing.size) throw new Error("Unresolved asset URLs: " + [...missing].join(", "));
  console.log(`Optimized ${replacements.size} assets, saved ${(saved / 1e6).toFixed(1)} MB`);
}
