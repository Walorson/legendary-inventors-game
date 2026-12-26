// Sprawdza tłumaczenia: node scripts/check-translations.mjs
// Wypisuje teksty z kodu, których brakuje w src/i18n/locales, tłumaczenia już nieużywane
// oraz takie, w których nie zgadzają się {wartości} albo <znaczniki>. Kończy błędem, gdy coś znajdzie.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
// parser z eslinta, żeby nie dokładać zależności
const espree = createRequire(createRequire(import.meta.url).resolve("eslint/package.json"))("espree");

const literals = (node) => {
  if (node?.type === "Literal") return [node.value];
  if (node?.type === "ConditionalExpression") return [node.consequent, node.alternate].flatMap(literals);
  return [];
};

// Teksty z t(), tx(), tn() i <T text>; w scenariuszu tutorialu także pola kroków
const STEP_FIELDS = ["chapter", "title", "text", "hint", "name"];
const used = new Set();
function collect(node, isScript) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    node.forEach((child) => collect(child, isScript));
    return;
  }
  let found = [];
  if (node.type === "CallExpression" && ["t", "tx", "tn"].includes(node.callee.name)) {
    found = literals(node.arguments[0]);
  } else if (node.type === "JSXOpeningElement" && node.name.name === "T") {
    found = node.attributes.flatMap((attribute) => literals(attribute.value));
  } else if (isScript && node.type === "Property" && STEP_FIELDS.includes(node.key.name)) {
    found = literals(node.value);
  }
  found.forEach((text) => used.add(text));
  Object.values(node).forEach((child) => collect(child, isScript));
}
for (const file of fs.readdirSync(path.join(root, "src"), { recursive: true })) {
  if (!/\.jsx?$/.test(file) || file.startsWith("i18n")) continue;
  const code = fs.readFileSync(path.join(root, "src", file), "utf8");
  const options = { ecmaVersion: "latest", sourceType: "module", ecmaFeatures: { jsx: true } };
  collect(espree.parse(code, options), file.includes("tutorialSteps"));
}

const server = await createServer({ root, logLevel: "silent", server: { middlewareMode: true }, appType: "custom" });
const load = async (file) => server.ssrLoadModule(file);
const placeholders = (text) => (text.match(/\{\w+\}|<\/?\w+>/g) ?? []).sort().join(" ");
const problems = [];

for (const language of ["en", "de", "es", "uk", "zh", "ko"]) {
  const { default: locale } = await load(`/src/i18n/locales/${language}.js`);
  for (const text of used) {
    if (!(text in locale)) problems.push(`${language}: brak „${text}”`);
    else if (placeholders(text) !== placeholders(locale[text])) problems.push(`${language}: inne wartości w „${text}”`);
  }
  for (const text of Object.keys(locale)) if (!used.has(text)) problems.push(`${language}: nieużywane „${text}”`);
}

const { INVENTIONS, INVENTORS } = await load("/src/i18n/names.js");
const { INVENTIONS: cards } = await load("/src/data/inventions.js");
const { TEAMS } = await load("/src/data/teams.js");
const check = (names, table) => {
  for (const name of names) if (table[name]?.length !== 7) problems.push(`names.js: niepełny wiersz „${name}”`);
};
check(cards.map(({ name }) => name), INVENTIONS);
check(TEAMS.flatMap(({ inventors }) => inventors.map(({ name }) => name)), INVENTORS);
await server.close();

console.log(problems.join("\n") || `Komplet: ${used.size} tekstów, ${cards.length} wynalazków.`);
process.exitCode = problems.length > 0 ? 1 : 0;
