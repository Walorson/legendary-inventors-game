import { t } from "../i18n";

import "./PointsToken.css";

// Kolor żetonu według wartości: 1–6 to wynalazki z kolejnych er, 6, 12 i 18 to nagrody za zadania wynalazców
const METALS = [
  { from: 18, name: "ruby" },
  { from: 12, name: "turquoise" },
  { from: 6, name: "emerald" },
  { from: 5, name: "amethyst" },
  { from: 4, name: "sapphire" },
  { from: 3, name: "gold" },
  { from: 2, name: "silver" },
  { from: 1, name: "bronze" },
];

// Żeton punktów zwycięstwa z wartością na środku.
// Zębaty brzeg odróżnia go od okrągłych żetonów, których się używa.
// Wielkość: zmienna CSS --points-size.
// label: za co są te punkty (podpowiedź po najechaniu)
export default function PointsToken({ points, label = t("Punkty zwycięstwa") }) {
  const metal = METALS.find(({ from }) => points >= from)?.name ?? "bronze";
  return (
    <span
      className={`points-token points-token--${metal}`}
      role="img"
      title={`${label}: ${points}`}
      aria-label={`${label}: ${points}`}
    >
      <span className="points-token__face" aria-hidden="true">
        {points}
      </span>
    </span>
  );
}
