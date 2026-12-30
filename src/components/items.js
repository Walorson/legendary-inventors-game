import { getItemAction, hasProfession, upgradeLabel } from "./gameLogic";
import { t } from "../i18n";
import upgradeIcon from "../assets/items/upgrade.svg";
import coffeeIcon from "../assets/items/coffee.svg";
import anyPointsIcon from "../assets/items/any-points.svg";
import chainIcon from "../assets/items/chain.svg";
import pointsIcon from "../assets/items/points.svg";

// Rodzaje przedmiotów. Każdy wynalazek dostaje 2 żetony; ile których leży w danej erze: tokenPool.js
// type: do rozpoznawania przedmiotu w logice gry (np. przy użyciu)
// badge: krótki napis na żetonie
// points: żeton punktów zwycięstwa (liczy się, dopóki gracz go ma i nie odwróci)
const ITEMS = new Map([
  { type: "upgrade-2", get name() { return upgradeLabel(2); }, icon: upgradeIcon, value: 2 },
  { type: "upgrade-3", get name() { return upgradeLabel(3); }, icon: upgradeIcon, value: 3 },
  { type: "upgrade-4", get name() { return upgradeLabel(4); }, icon: upgradeIcon, value: 4 },
  // tylko z kuźni
  { type: "upgrade-5", get name() { return upgradeLabel(5); }, icon: upgradeIcon, value: 5 },
  { type: "coffee", get name() { return t("Kawa"); }, icon: coffeeIcon },
  {
    type: "any-points",
    get name() { return t("Dwa dowolne punkty wynalazku"); },
    icon: anyPointsIcon,
    badge: "×2",
  },
  { type: "chain", get name() { return t("Łańcuch sekwencji"); }, icon: chainIcon },
  { type: "points-1", get name() { return t("Żeton: 1 punkt zwycięstwa"); }, icon: pointsIcon, points: 1 },
  { type: "points-3", get name() { return t("Żeton: 3 punkty zwycięstwa"); }, icon: pointsIcon, points: 3 },
  { type: "points-5", get name() { return t("Żeton: 5 punktów zwycięstwa"); }, icon: pointsIcon, points: 5 },
].map((item) => [item.type, item]));

export const itemOf = (type) => ITEMS.get(type);

// Żeton taki, jak działa u tego gracza: klocki Udziałowca liczą się podwójnie (bonusBlocks w gameLogic)
export const itemFor = (player, item) =>
  hasProfession(player, "shareholder") && getItemAction(item) === "bonus"
    ? { ...item, name: t("Cztery dowolne punkty wynalazku"), badge: "×4" }
    : item;

// Żeton wykuty z dwóch innych. Bez losowania: id z obu zużytych, więc w sieci u wszystkich takie samo
export const forgedItem = (value, first, second) => ({
  ...itemOf(`upgrade-${value}`),
  id: `forged-${first?.id}-${second?.id}`,
  flipped: false,
  forged: true,
});

// Kawa gotowa do wypicia (nieodwrócona) albo undefined
export const coffeeOf = (player) => player.equipment.find((item) => getItemAction(item) === "coffee");
