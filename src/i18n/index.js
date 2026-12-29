import { Fragment, createElement } from "react";
import { INVENTIONS, INVENTORS } from "./names";
import { loadFonts } from "./fonts";

/* Języki gry. Polski tekst w kodzie jest jednocześnie kluczem tłumaczenia:
     t("Zamknij")                        → "Close"
     t("Śpi {count} z {total}:", { count: 1, total: 4 })
     tx("Tura: <strong>{name}</strong>", { name })  → JSX ze znacznikami
     tn(count, "patent|patenty|patentów")           → odmiana przez liczby
   Tłumaczenia: locales/<język>.js. Czego tam nie ma, zostaje po polsku;
   braki wypisuje `node scripts/check-translations.mjs`.
   Nazwy wynalazków i wynalazców we wszystkich językach są w names.js.
   Nie tłumaczymy nazwy gry ani rewersu patentu.

   Teksty trzeba czytać w czasie rysowania, a nie przy ładowaniu modułu, bo język zmienia się
   w opcjach. Dlatego stałe z napisami mają gettery: { get label() { return t("Karty"); } }. */

// label: nazwa języka w nim samym, żeby każdy znalazł swój
export const LANGUAGES = [
  { value: "pl", label: "Polski" },
  { value: "en", label: "English" },
  { value: "de", label: "Deutsch" },
  { value: "es", label: "Español" },
  { value: "uk", label: "Українська" },
  { value: "zh", label: "中文" },
  { value: "ko", label: "한국어" },
];

// Tłumaczenia pobierają się dopiero, gdy ktoś wybierze dany język; polski jest w kodzie
const files = import.meta.glob("./locales/*.js", { import: "default" });
const locales = { pl: {} };
export async function loadLanguage(value) {
  locales[value] ??= await files[`./locales/${value}.js`]();
}

let language = "pl";
let plurals = new Intl.PluralRules(language);

// Woła to tylko settings.js, gdy wczyta albo zmieni ustawienie
export function setLanguage(value) {
  language = value;
  plurals = new Intl.PluralRules(value);
  document.documentElement.lang = value === "zh" ? "zh-CN" : value;
  loadFonts(value);
}

const lookup = (text) => locales[language]?.[text] ?? text;

export const t = (text, values) =>
  values
    ? lookup(text).replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match)
    : lookup(text);

// Tekst ze znacznikami bez atrybutów (<strong>, <b>); wartościami mogą być też elementy JSX
export function tx(text, values = {}) {
  const root = [];
  const stack = [{ tag: Fragment, children: root }];
  for (const part of lookup(text).split(/(<\/?\w+>|\{\w+\})/)) {
    if (!part) continue;
    if (/^<\w/.test(part)) stack.push({ tag: part.slice(1, -1), children: [] });
    else if (part.startsWith("</")) {
      const { tag, children } = stack.pop();
      stack.at(-1).children.push(createElement(tag, null, ...children));
    } else {
      const key = /^\{(\w+)\}$/.exec(part)?.[1];
      stack.at(-1).children.push(key ? (values[key] ?? part) : part);
    }
  }
  return createElement(Fragment, null, ...root);
}

// Komponent dla tekstów zapisanych w stałych (scenariusz tutorialu)
export const T = ({ text }) => tx(text);

// Odmiana: formy w kolejności kategorii Intl danego języka (polski i ukraiński: 1, 2–4, 5+;
// angielski, niemiecki i hiszpański: 1, reszta; chiński i koreański: jedna)
const FORMS = {
  pl: ["one", "few", "many"],
  uk: ["one", "few", "many"],
  zh: ["other"],
  ko: ["other"],
};
export function tn(count, text) {
  const forms = lookup(text).split("|");
  const index = (FORMS[language] ?? ["one", "other"]).indexOf(plurals.select(count));
  return forms[index] ?? forms.at(-1);
}

const LANGUAGE_ORDER = LANGUAGES.map(({ value }) => value);
const nameIn = (row, fallback) => row?.[LANGUAGE_ORDER.indexOf(language)] ?? row?.[0] ?? fallback;

// Nazwa wynalazku z pliku (np. "smoke-signals") i wynalazcy (np. "Nikola Tesla").
// Nieznana (np. nazwa gracza na patencie) zostaje bez zmian.
export const inventionName = (name) => nameIn(INVENTIONS[name]);
export const inventorName = (name) => nameIn(INVENTORS[name], name);

// Ile miejsca zajmuje tekst w "łacińskich literach": znaki chińskie i koreańskie są szersze
export const textWidth = (text) =>
  [...String(text)].reduce((sum, ch) => sum + (/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(ch) ? 1.7 : 1), 0);
