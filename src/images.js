import { getSettings } from "./settings";

/* Obrazki zależne od jakości grafiki. Na niskich ustawieniach zamiast oryginału
   wczytuje się pomniejszona kopia z assets/low (robi je scripts/make-low-images.ps1),
   o tej samej ścieżce, ale często z innym rozszerzeniem (.jpg zamiast .webp).
   Gdy kopii brak, zostaje oryginał. Obrazy .webp robi scripts/compress-media.mjs z plików w originals/. */

const full = import.meta.glob(["./assets/**/*.{png,jpg,webp}", "!./assets/low/**"], {
  eager: true,
  import: "default",
});
const low = import.meta.glob("./assets/low/**/*.{png,jpg}", { eager: true, import: "default" });

const withoutExtension = (path) => path.replace(/\.[^./]+$/, "");
const lowByName = new Map(
  Object.entries(low).map(([path, url]) => [withoutExtension(path.replace("./assets/low/", "./assets/")), url])
);

// adres oryginału -> adres pomniejszonej kopii
const lowByUrl = new Map();
for (const [path, url] of Object.entries(full)) {
  const lowUrl = lowByName.get(withoutExtension(path));
  if (lowUrl) lowByUrl.set(url, lowUrl);
}

// Adres obrazka do wyświetlenia przy obecnej jakości grafiki
export function quality(url) {
  if (getSettings().graphics !== "low") return url;
  return lowByUrl.get(url) ?? url;
}

const portraits = new Map();
const pictures = new Map();
for (const [path, url] of Object.entries(full)) {
  const [, , folder, era, name] = withoutExtension(path).split("/");
  if (folder === "inventors") portraits.set(name, url);
  if (folder === "inventions") pictures.set(`${era}/${name}`, url);
}

// Adresy oryginałów. Plik portretu w assets/inventors/ nazywa się jak wynalazca, małymi literami
export const portraitOf = (name) => portraits.get(name.toLowerCase());
export const pictureOf = ({ era, name }) => pictures.get(`${era}/${name}`);
