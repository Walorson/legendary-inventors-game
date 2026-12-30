import { memo } from "react";
import CrumpledBlueprint from "./CrumpledBlueprint";
import FitBox from "./FitBox";
import InventionCard from "./InventionCard";
import ItemToken from "./ItemToken";
import { BoardedToken } from "./Planks";
import PatentCard from "./PatentCard";
import PointsToken from "./PointsToken";
import Workbench from "./Workbench";
import { DISCARD_SLOTS } from "./gameSetup";
import { DEAL_FALL, DEAL_STEP } from "./gameTimings";
import { buildSlots, eraLabel, getContribution, hideNeeds, inventionPoints, inventionTitle, powerOf } from "./gameLogic";
import { noteSlots } from "./notes";
import { inventorName, t } from "../i18n";

/* Środek ekranu gry: stół z wynalazkami, odrzucone elementy i napisy nad nimi */

// Ile kart leży w kolejnych rzędach stołu, żeby układ był równy przy każdej liczbie graczy
// (3–5 kart jest tylko w szybkiej grze)
const BOARD_ROWS = {
  3: [3], 4: [2, 2], 5: [3, 2],
  6: [2, 2, 2], 7: [2, 3, 2], 8: [3, 2, 3], 9: [3, 3, 3],
};

// Miejsce każdej karty na siatce 1–3 rzędów po 6 kolumn (karta zajmuje dwie):
// krótszy rząd stoi na środku. Przy dwóch kartach w rzędzie są one większe (po trzy kolumny).
const placesOf = (size) => {
  const span = size === 4 ? 3 : 2;
  return BOARD_ROWS[size].flatMap((inRow, row) =>
    Array.from({ length: inRow }, (_, i) => ({
      gridRow: row + 1,
      gridColumn: `${(6 - inRow * span) / 2 + 1 + i * span} / span ${span}`,
    }))
  );
};
const PLACES = Object.fromEntries(Object.keys(BOARD_ROWS).map((size) => [size, placesOf(Number(size))]));

// Kłęby kurzu wzbijane przez uderzenie karty: [x %, y %, rozmiar, kierunek x, kierunek y]
const DUST_PUFFS = [
  [8, 62, 1.0, -1, -0.2],
  [22, 78, 0.8, -0.8, 0.4],
  [40, 84, 1.1, -0.3, 0.6],
  [60, 84, 1.0, 0.3, 0.6],
  [78, 78, 0.85, 0.8, 0.4],
  [92, 62, 1.0, 1, -0.2],
  [50, 20, 0.7, 0, -1],
  [14, 26, 0.6, -0.9, -0.7],
  [86, 26, 0.6, 0.9, -0.7],
];

function DustCloud() {
  return (
    <span className="game-dust" aria-hidden="true">
      <span className="game-dust__ring" />
      {DUST_PUFFS.map(([x, y, size, dx, dy], i) => (
        <span
          key={i}
          className="game-dust__puff"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            "--size": size,
            "--dx": dx,
            "--dy": dy,
            "--wait": `${(i % 3) * 0.05}s`,
          }}
        />
      ))}
    </span>
  );
}

// Wynalazek na stole. Przerysowuje się tylko, gdy zmieni się coś na nim samym
// incoming: klocki bota, najpierw jako podgląd, potem w locie (runBotMove w Game.jsx)
// hover: "drop" | "drop-full", gdy trzymam nad nim żeton z klockami; note: moje notatki z Eureki
const BoardSlot = memo(function BoardSlot({
  invention,
  index,
  place,
  color,
  colorOf,
  disabled,
  dealing,
  note,
  incoming,
  hover,
  onOpen,
}) {
  const { secret, rewardItems } = invention;
  const title = inventionTitle(invention);
  const points = inventionPoints(invention);
  const preview = incoming &&
    !secret && {
      contribution: incoming.contribution ?? getContribution(invention, powerOf(incoming.inventor)),
      color,
    };

  return (
    <button
      type="button"
      style={{ ...place, "--deal-i": index, "--player": color }}
      disabled={disabled}
      className={[
        "game-board__slot",
        incoming && "game-board__slot--bot",
        hover && `game-board__slot--${hover}`,
      ]
        .filter(Boolean)
        .join(" ")}
      data-drop-invention={invention.id}
      aria-label={
        secret
          ? t("Wynalazek: {title}. Wymagania i żetony są ukryte", { title })
          : t("Wynalazek: {title}. Nagrody: {items}, punkty za kartę: {points}", {
              title,
              items: rewardItems.map((item) => item.name).join(", "),
              points,
            })
      }
      data-own-sound
      onClick={() => onOpen(invention.id)}
    >
      <FitBox>
        <span className="game-board__card">
          {/* żetony, które dostanie ten, kto ukończy wynalazek */}
          <span className="game-board__rewards">
            {rewardItems.map((item) =>
              secret ? <BoardedToken key={item.id} /> : <ItemToken item={item} as="span" key={item.id} />
            )}
            <PointsToken points={points} label={t("Punkty za kartę")} />
          </span>
          <InventionCard
            invention={secret ? hideNeeds(invention) : invention}
            slots={secret ? noteSlots(invention, note, colorOf) : buildSlots(invention, colorOf, preview)}
          />
        </span>
      </FitBox>
      {dealing && <DustCloud />}
    </button>
  );
});

// dealing: karty właśnie spadają na stół, w czasie `timing` (dealTiming)
// closed: stół tylko się ogląda; watching: nie moja tura, więc nie otworzę zwykłych
// wynalazków ("plain") albo żadnych ("all")
// color: kolor gracza, który ma turę; children: napisy nad kartami
export default function GameBoard({
  board,
  dealing,
  timing,
  color,
  colorOf,
  closed,
  watching,
  notes,
  incoming,
  hover,
  onOpen,
  children,
}) {
  const places = PLACES[board.length];
  const locked = ({ secret }) => closed || watching === "all" || (watching === "plain" && !secret);

  return (
    <section
      className={`game-panel game-board ${dealing ? "game-board--dealing" : ""}`}
      aria-label={t("Wynalazki")}
      aria-busy={dealing}
      style={{
        "--deal-start": `${timing.dealStart}s`,
        "--deal-step": `${DEAL_STEP}s`,
        "--deal-fall": `${DEAL_FALL}s`,
        "--rows": BOARD_ROWS[board.length].length,
      }}
    >
      <Workbench />
      {children}
      {board.map((invention, i) =>
        invention ? (
          <BoardSlot
            key={invention.id}
            invention={invention}
            index={i}
            place={places[i]}
            color={color}
            colorOf={colorOf}
            disabled={locked(invention)}
            dealing={dealing}
            note={notes[invention.id]}
            incoming={incoming?.inventionId === invention.id ? incoming : null}
            hover={hover?.inventionId === invention.id ? (hover.ready ? "drop" : "drop-full") : null}
            onOpen={onOpen}
          />
        ) : (
          <div className="game-board__slot game-board__slot--empty" style={places[i]} key={`empty-${i}`} />
        )
      )}
    </section>
  );
}

// Napis z nazwą ery przed rozłożeniem kart
// passed: w Przeplatance lista [{ from, to }], do kogo przeszły zestawy naukowców
export function EraSign({ era, timing, passed }) {
  return (
    <div
      className="game-era"
      style={{ "--era-at": `${timing.eraAt}s`, "--era-show": `${timing.eraShow}s` }}
      role="status"
    >
      <span className="game-era__label">{t("ERA")}</span>
      <span className="game-era__rule" />
      <span className="game-era__name">{eraLabel(era)}</span>
      <span className="game-era__rule" />
      {passed && (
        <div className="game-era__passed">
          <p>{t("Zestawy naukowców zmieniają gracza")}</p>
          <ul>
            {passed.map(({ from, to }) => (
              <li key={to.id}>
                <b style={{ color: from.color }}>{from.name}</b> → <b style={{ color: to.color }}>{to.name}</b>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Ostatnio odrzucone elementy, najnowszy pierwszy (patrz discard w Game.jsx)
export const DiscardPile = memo(function DiscardPile({ entries }) {
  return (
    <section className="game-panel game-discard">
      <h2 className="game-discard__title">{t("Ostatnie odrzucone elementy")}</h2>
      <div className="game-discard__slots">
        {Array.from({ length: DISCARD_SLOTS }, (_, i) => {
          const entry = entries[i];
          return (
            <div
              className={`game-discard__slot ${entry?.color ? "game-discard__slot--used" : ""}`}
              key={entry?.id ?? `empty-${i}`}
              style={entry?.color ? { "--player": entry.color } : undefined}
            >
              {entry?.kind === "item" && <ItemToken item={entry.item} as="span" />}
              {entry?.kind === "invention" && <CrumpledBlueprint title={inventionTitle(entry.invention)} />}
            </div>
          );
        })}
      </div>
    </section>
  );
});

// Żeton albo patent w ręce; pozycję i bujanie w trakcie ruchu ustawia useItemDrag
export function DragGhost({ drag: { item, hover, x, y }, color, ghostRef }) {
  return (
    <div
      className={`game-drag-ghost ${hover?.ready ? "game-drag-ghost--ready" : ""}`}
      ref={ghostRef}
      style={{ "--player": color, transform: `translate(${x}px, ${y}px)` }}
      data-overlay
      aria-hidden="true"
    >
      {item.kind === "patent" ? (
        <span className="game-token game-drag-ghost__patent">
          <PatentCard invention={item.invention} />
        </span>
      ) : (
        <ItemToken item={item} as="span" />
      )}
      {hover?.reason && <span className="game-drag-ghost__reason">{hover.reason}</span>}
    </div>
  );
}

// sleeper: wynalazca, który zasnął, bo jego graczowi skończył się czas (null, gdy wszyscy już spali)
export function TimeUpNotice({ name, color, sleeper }) {
  return (
    <p className="turn-timeout" style={{ "--player": color }} role="status" data-overlay>
      <strong>{t("Koniec czasu!")}</strong>
      {t("{name} traci turę", { name })}
      {sleeper && <span>{t("Zasypia: {inventor}", { inventor: inventorName(sleeper) })}</span>}
    </p>
  );
}

// reason: "gone" | "replaced", gdy do gry nie da się już wrócić; inaczej łączy się ponownie
export function ConnectionLost({ reason, onExit }) {
  return (
    <div className="net-lost" role="alert" data-overlay data-pause>
      <span>
        {reason === "gone" && t("Ta gra już się skończyła")}
        {reason === "replaced" && t("Ta gra jest otwarta w innej karcie")}
        {!reason && t("Brak połączenia, łączę ponownie…")}
      </span>
      {reason && (
        <button type="button" onClick={onExit}>
          {t("Wyjdź do menu głównego")}
        </button>
      )}
    </div>
  );
}
