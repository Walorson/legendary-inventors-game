import { getSettings } from "./settings";

/* Obrazki zależne od jakości grafiki. Na niskich ustawieniach zamiast oryginału
   wczytuje się pomniejszona kopia z assets/low (robi je scripts/make-low-images.ps1),
   o tej samej ścieżce, ale czasem z innym rozszerzeniem (.jpg zamiast .png).
   Gdy kopii brak, zostaje oryginał. */

const full = import.meta.glob(["./assets/**/*.{png,jpg}", "!./assets/low/**"], {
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

// Portret wynalazcy (adres oryginału): plik w assets/inventors/ nazywa się jak on, małymi literami
export function portraitOf(name) {
  const file = `/${name.toLowerCase()}.jpg`;
  return full[
    Object.keys(full).find((path) => path.startsWith("./assets/inventors/") && path.endsWith(file))
  ];
}
