import FitBox from "./FitBox";
import InventorCard from "./InventorCard";
import EnlightenedAura, { EnlightenedGlow, NirvanaAura } from "./EnlightenedAura";
import { STAT_KEYS, isEnlightened, isNirvana, powerOf, toStatObject } from "./gameLogic";
import { inventorName, t } from "../i18n";
import "./InventorTile.css";

// Gwiazdki nad śpiącym wynalazcą: pozycja (%), rozmiar (px), opóźnienie migotania (s)
const STARS = [
  { x: 12, y: 18, size: 5, delay: 0 },
  { x: 30, y: 8, size: 3, delay: 0.9 },
  { x: 78, y: 14, size: 4, delay: 1.6 },
  { x: 88, y: 40, size: 3, delay: 0.4 },
  { x: 8, y: 62, size: 3, delay: 2.1 },
  { x: 62, y: 6, size: 2, delay: 1.2 },
];

// Znacznik ospałości: jeden albo dwa sierpy (Kredyt senny: stopień, Naukowiec: czeka na drugą pobudkę)
function DrowsyMark({ inventor }) {
  const label = inventor.drowsy
    ? t("Ospałość: ulepszenia wrócą po drugiej pobudce")
    : t("Ospałość: stopień {level} z 2", { level: inventor.tired });
  return (
    <span className="inventor-tile__drowsy" role="img" aria-label={label} title={label}>
      {Array.from({ length: inventor.drowsy ? 1 : inventor.tired }, (_, i) => (
        <span className="inventor-tile__drowsy-moon" key={i} />
      ))}
      z
    </span>
  );
}

// Płytka wynalazcy na planszy. Użyty wynalazca śpi:
// karta obraca się na bok, nad nią zapada noc, unoszą się Zzz.
// droppable: na płytkę można upuszczać żetony (tylko moi wynalazcy)
// drop: przeciągany żeton nad płytką:
//   { kind: "upgrade", eligible: [indeksy], target: indeks | null } – nad tą płytką
//   { kind: "coffee", hovered, ready } – kawa nad którymkolwiek moim wynalazcą
// waking: wynalazca właśnie się budzi (kawa albo tura odpoczynku)
// onOpen (opcjonalnie): kliknięcie płytki otwiera podgląd wynalazcy
export default function InventorTile({
  inventor,
  droppable = false,
  drop,
  waking = false,
  onOpen,
}) {
  const { model, team, asleep } = inventor;
  const enlightened = isEnlightened(inventor);
  const nirvana = isNirvana(inventor);
  const drowsy = inventor.drowsy || inventor.tired > 0;
  const name = inventorName(model.name);

  // Karta pokazuje aktualne statystyki (z ulepszeniami, ospałością i Nirwaną), a nie te z modelu
  const power = powerOf(inventor);
  const shown = { ...model, name: model.name, stats: toStatObject(power) };
  const upgrades = toStatObject(inventor.upgrades ?? []);
  const change = toStatObject(power.map((value, i) => value - inventor.stats[i]));
  const isUpgrade = drop?.kind === "upgrade";
  const isCoffee = drop?.kind === "coffee";
  const dropState = {};
  if (isUpgrade) {
    drop.eligible.forEach((i) => {
      dropState[STAT_KEYS[i]] = i === drop.target ? "target" : "eligible";
    });
  }

  const className = [
    "inventor-tile",
    enlightened && "inventor-tile--enlightened",
    nirvana && "inventor-tile--nirvana",
    drowsy && "inventor-tile--drowsy",
    asleep && "inventor-tile--asleep",
    (isUpgrade || (isCoffee && drop.hovered)) && "inventor-tile--hovered",
    isUpgrade && drop.eligible.length === 0 && "inventor-tile--no-upgrade",
    // śpiący czują zapach kawy i zaczynają się wiercić
    isCoffee && drop.ready && asleep && "inventor-tile--smells-coffee",
    waking && "inventor-tile--waking",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className} data-drop-inventor={droppable ? inventor.id : undefined}>
      {enlightened && <EnlightenedGlow />}
      <div className="inventor-tile__card">
        <FitBox>
          <InventorCard inventor={shown} team={team} upgrades={upgrades} change={change} drop={dropState}>
            {drowsy && <DrowsyMark inventor={inventor} />}
          </InventorCard>
        </FitBox>
      </div>

      {enlightened && (nirvana ? <NirvanaAura /> : <EnlightenedAura />)}

      <div className="inventor-tile__dream" aria-hidden="true">
        <span className="inventor-tile__moon" />
        {STARS.map((star, i) => (
          <span
            key={i}
            className="inventor-tile__star"
            style={{
              "--x": `${star.x}%`,
              "--y": `${star.y}%`,
              "--size": `${star.size}px`,
              "--delay": `${star.delay}s`,
            }}
          />
        ))}
        <span className="inventor-tile__z inventor-tile__z--1">Z</span>
        <span className="inventor-tile__z inventor-tile__z--2">z</span>
        <span className="inventor-tile__z inventor-tile__z--3">z</span>
      </div>

      {/* pobudka: wykrzyknik, promienie i rozbłysk */}
      {waking && (
        <div className="inventor-tile__wake" aria-hidden="true">
          <span className="inventor-tile__rays" />
          <span className="inventor-tile__bang">!</span>
        </div>
      )}

      {asleep && <span className="inventor-tile__sr">{t("{name} śpi", { name })}</span>}
      {enlightened && (
        <span className="inventor-tile__sr">{name}: {nirvana ? t("Nirwana") : t("Oświecenie")}</span>
      )}

      {onOpen && (
        <button
          type="button"
          className="inventor-tile__open"
          aria-label={t("Podgląd: {name}", { name })}
          onClick={onOpen}
        />
      )}
    </div>
  );
}
