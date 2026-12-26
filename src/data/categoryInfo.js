import Category from "./categories";

import weapon from "../assets/categories/weapon.svg";
import transport from "../assets/categories/transport.svg";
import communication from "../assets/categories/communication.svg";
import entertainment from "../assets/categories/entertainment.svg";
import time from "../assets/categories/time.svg";
import energy from "../assets/categories/energy.svg";
import industry from "../assets/categories/industry.svg";
import material from "../assets/categories/material.svg";
import science from "../assets/categories/science.svg";
import agriculture from "../assets/categories/agriculture.svg";
import { t } from "../i18n";

// Ikona i polska nazwa każdej kategorii, po jej numerze
export const CATEGORY_INFO = {
  [Category.WEAPON]: { icon: weapon, get label() { return t("Broń"); } },
  [Category.TRANSPORT]: { icon: transport, get label() { return t("Transport"); } },
  [Category.COMMUNICATION]: { icon: communication, get label() { return t("Komunikacja"); } },
  [Category.ENTERTAINMENT]: { icon: entertainment, get label() { return t("Rozrywka"); } },
  [Category.TIME]: { icon: time, get label() { return t("Czas"); } },
  [Category.ENERGY]: { icon: energy, get label() { return t("Energia"); } },
  [Category.INDUSTRY]: { icon: industry, get label() { return t("Przemysł"); } },
  [Category.MATERIAL]: { icon: material, get label() { return t("Materiał"); } },
  [Category.SCIENCE]: { icon: science, get label() { return t("Nauka"); } },
  [Category.AGRICULTURE]: { icon: agriculture, get label() { return t("Rolnictwo"); } },
};
