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

// Ikona i polska nazwa każdej kategorii, po jej numerze
export const CATEGORY_INFO = {
  [Category.WEAPON]: { icon: weapon, label: "Broń" },
  [Category.TRANSPORT]: { icon: transport, label: "Transport" },
  [Category.COMMUNICATION]: { icon: communication, label: "Komunikacja" },
  [Category.ENTERTAINMENT]: { icon: entertainment, label: "Rozrywka" },
  [Category.TIME]: { icon: time, label: "Czas" },
  [Category.ENERGY]: { icon: energy, label: "Energia" },
  [Category.INDUSTRY]: { icon: industry, label: "Przemysł" },
  [Category.MATERIAL]: { icon: material, label: "Materiał" },
  [Category.SCIENCE]: { icon: science, label: "Nauka" },
  [Category.AGRICULTURE]: { icon: agriculture, label: "Rolnictwo" },
};
