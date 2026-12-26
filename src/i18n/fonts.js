/* Kroje gry (Barlow, Poltawski Nowy, Cinzel…) nie mają cyrylicy ani znaków chińskich i koreańskich.
   Dla tych języków dochodzą kroje zapasowe: litery łacińskie dalej są w kroju gry.
   Zmienne --lang-* stoją w stylach zaraz po kroju głównym (index.css ma wartości domyślne). */

const FONTS = {
  uk: { display: "Lora", body: "Sofia Sans Semi Condensed", mono: "PT Mono" },
  zh: { display: "Noto Serif SC", body: "Noto Sans SC", mono: "Noto Sans SC" },
  ko: { display: "Noto Serif KR", body: "Noto Sans KR", mono: "Noto Sans KR" },
};
// PT Mono ma tylko jedną grubość
const WEIGHTS = { "PT Mono": "" };

export function loadFonts(language) {
  const fonts = FONTS[language];
  const root = document.documentElement;
  for (const role of ["display", "body", "mono"]) {
    if (fonts) root.style.setProperty(`--lang-${role}`, `"${fonts[role]}"`);
    else root.style.removeProperty(`--lang-${role}`);
  }
  const id = `fonts-${language}`;
  if (!fonts || document.getElementById(id)) return;
  const families = [...new Set(Object.values(fonts))].map(
    (name) => `family=${name.replaceAll(" ", "+")}${WEIGHTS[name] ?? ":wght@400;500;600;700"}`
  );
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
  document.head.append(link);
}
