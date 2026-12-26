import electricity from "../assets/icons/electricity.png";
import chemistry from "../assets/icons/chemistry.png";
import mechanics from "../assets/icons/mechanics.png";
import math from "../assets/icons/math.png";
import { t } from "../i18n";

// Nazwy i ikony statystyk, w kolejności STAT_KEYS
export const STATS = [
  { get name() { return t("Elektryczność"); }, icon: electricity },
  { get name() { return t("Chemia"); }, icon: chemistry },
  { get name() { return t("Mechanika"); }, icon: mechanics },
  { get name() { return t("Matematyka"); }, icon: math },
];
