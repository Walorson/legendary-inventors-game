import { useLayoutEffect, useRef, useState } from "react";
import InventorCard from "./InventorCard";
// import InventionCard from "./InventionCard"; // TODO: odkomentuj, gdy komponent powstanie
import "./Game.css";

import electricity from "../assets/icons/electricity.png";
import mechanics from "../assets/icons/mechanics.png";
import chemistry from "../assets/icons/chemistry.png";
import math from "../assets/icons/math.png";

/* ---------- Dane tymczasowe (docelowo z backendu / stanu gry) ---------- */

// Bez pól `name` i `image` InventorCard pokaże swoje wartości domyślne (Tesla).
// Docelowo: { id: "1-1", name: "Maria Skłodowska-Curie", image: "https://..." }
const makeInventors = (playerId) =>
  Array.from({ length: 4 }, (_, i) => ({ id: `${playerId}-${i + 1}` }));

// teamClass trafia do propa `team` w InventorCard (klasa CSS karty)
const TEAMS = {
  red: { name: "Czerwoni", teamClass: "red-team" },
  blue: { name: "Niebiescy", teamClass: "blue-team" },
};

// Przykładowe żetony, na razie z ikonami statystyk
const ITEMS = [
  { name: "Cewka", icon: electricity },
  { name: "Przekładnia", icon: mechanics },
  { name: "Odczynnik", icon: chemistry },
  { name: "Przyrząd kreślarski", icon: math },
];

const makeEquipment = (playerId) =>
  Array.from({ length: 2 + (playerId % 4) }, (_, i) => ({
    id: `${playerId}-item-${i + 1}`,
    ...ITEMS[(playerId + i) % ITEMS.length],
  }));

// Zmień tę liczbę, żeby zobaczyć układ dla innej liczby graczy
const PLAYER_COUNT = 6;

// Kolejność w tablicy = kolejność tur
const PLAYERS = Array.from({ length: PLAYER_COUNT }, (_, i) => ({
  id: i + 1,
  name: `Gracz ${i + 1}`,
  team: i % 2 === 0 ? TEAMS.red : TEAMS.blue,
  inventors: makeInventors(i + 1),
  equipment: makeEquipment(i + 1),
}));

// Gracz siedzący przy tym ekranie (duży panel po prawej)
const MY_PLAYER_ID = 1;

const INVENTIONS = Array.from({ length: 9 }, (_, i) => ({
  id: i + 1,
  name: `Wynalazek ${i + 1}`,
}));

const DISCARD_SLOTS = 5;

/* ---------- Komponenty pomocnicze ---------- */

// Skaluje zawartość tak, żeby w całości mieściła się w polu,
// niezależnie od tego, jaki rozmiar ma sama karta.
function FitBox({ children }) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;

    const update = () => {
      if (!inner.offsetWidth || !inner.offsetHeight) return;
      setScale(
        Math.min(
          outer.clientWidth / inner.offsetWidth,
          outer.clientHeight / inner.offsetHeight
        )
      );
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="game-fit" ref={outerRef}>
      <div
        className="game-fit__inner"
        ref={innerRef}
        style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}

function PlayerHeader({ player }) {
  return (
    <header className="game-player__header">
      <span className="game-player__name">{player.name}</span>
      <span className="game-player__team" data-team={player.team.teamClass}>
        {player.team.name}
      </span>
    </header>
  );
}

function Inventors({ player }) {
  return (
    <div className="game-inventors">
      {player.inventors.map((inventor) => (
        <div className="game-inventors__slot" key={inventor.id}>
          <FitBox>
            <InventorCard
              inventorName={inventor.name}
              inventorImage={inventor.image}
              team={player.team.teamClass}
            />
          </FitBox>
        </div>
      ))}
    </div>
  );
}

function Equipment({ items }) {
  if (items.length === 0) {
    return <p className="game-equipment__empty">Brak ekwipunku</p>;
  }

  return (
    <ul className="game-equipment" aria-label="Ekwipunek">
      {items.map((item) => (
        <li className="game-token" key={item.id} title={item.name}>
          <img className="game-token__icon" src={item.icon} alt={item.name} />
        </li>
      ))}
    </ul>
  );
}

// Duży panel po prawej: mój gracz
function MyPanel({ player, isActive }) {
  return (
    <section
      className={`game-panel game-me ${isActive ? "game-player--active" : ""}`}
    >
      <PlayerHeader player={player} />
      <Inventors player={player} />
      <div className="game-me__equipment">
        <h2 className="game-me__label">Ekwipunek</h2>
        <Equipment items={player.equipment} />
      </div>
    </section>
  );
}

// Karta innego gracza po lewej, z rozwijanymi szczegółami
function OpponentCard({ player, isActive, isOpen, onToggle }) {
  const detailsId = `player-${player.id}-details`;

  return (
    <section
      className={[
        "game-panel",
        "game-opponent",
        isActive && "game-player--active",
        isOpen && "game-opponent--open",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <PlayerHeader player={player} />
      {isOpen && (
        <div className="game-opponent__details" id={detailsId}>
          <Inventors player={player} />
          <Equipment items={player.equipment} />
        </div>
      )}
      <button
        type="button"
        className="game-opponent__toggle"
        aria-expanded={isOpen}
        aria-controls={isOpen ? detailsId : undefined}
        aria-label={`${isOpen ? "Zwiń" : "Rozwiń"}: ${player.name}`}
        onClick={onToggle}
      >
        <span className="game-opponent__toggle-text">
          {isOpen ? "Zwiń" : "Rozwiń"}
        </span>
      </button>
    </section>
  );
}

function Opponents({ players, activePlayerId }) {
  // Naraz rozwinięty jest najwyżej jeden gracz
  const [openId, setOpenId] = useState(null);

  // Im więcej graczy, tym ciaśniejszy układ
  let density = "normal";
  if (players.length <= 3 && openId === null) density = "roomy";
  if (players.length > 5) density = "tight";

  // Przy wielu graczach pozostałe karty zwijają się do jednego wiersza
  const isSqueezed = openId !== null && players.length > 3;

  return (
    <aside
      className={`game__side game-opponents game-opponents--${density} ${
        isSqueezed ? "game-opponents--squeezed" : ""
      }`}
      aria-label="Pozostali gracze"
    >
      {players.map((player) => (
        <OpponentCard
          key={player.id}
          player={player}
          isActive={player.id === activePlayerId}
          isOpen={player.id === openId}
          onToggle={() =>
            setOpenId((id) => (id === player.id ? null : player.id))
          }
        />
      ))}
    </aside>
  );
}

function TurnQueue({ players, onEndTurn }) {
  return (
    <nav
      className="game-panel game-queue"
      aria-label="Kolejność graczy"
      style={{ "--players": players.length }}
    >
      <ol className="game-queue__list">
        {players.map((player, index) => (
          <li
            key={player.id}
            className={`game-queue__item ${index === 0 ? "game-queue__item--active" : ""}`}
            aria-current={index === 0 ? "step" : undefined}
          >
            <div className="game-queue__player" title={player.name}>
              <span className="game-queue__position">{index + 1}</span>
              <span className="game-queue__name">{player.name}</span>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="game-queue__button" onClick={onEndTurn}>
        Zakończ turę
      </button>
    </nav>
  );
}

/* ---------- Strona gry ---------- */

export default function Game() {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Aktywny gracz jest pierwszy z lewej, a po swojej turze trafia na koniec
  const queue = [
    ...PLAYERS.slice(currentIndex),
    ...PLAYERS.slice(0, currentIndex),
  ];
  const activePlayerId = queue[0].id;

  const endTurn = () => setCurrentIndex((i) => (i + 1) % PLAYERS.length);

  // Pozostali gracze w kolejności tur, zaczynając od następnego po mnie
  const myIndex = PLAYERS.findIndex((player) => player.id === MY_PLAYER_ID);
  const me = PLAYERS[myIndex];
  const opponents = [
    ...PLAYERS.slice(myIndex + 1),
    ...PLAYERS.slice(0, myIndex),
  ];

  return (
    <div className="game">
      <Opponents players={opponents} activePlayerId={activePlayerId} />

      <main className="game__center">
        <TurnQueue players={queue} onEndTurn={endTurn} />

        <section className="game-panel game-board" aria-label="Wynalazki">
          {INVENTIONS.map((invention) => (
            <div className="game-board__slot" key={invention.id}>
              {/* TODO: zamień na <InventionCard invention={invention} /> */}
              <span className="game-board__placeholder">{invention.name}</span>
            </div>
          ))}
        </section>

        <section className="game-panel game-discard">
          <h2 className="game-discard__title">Ostatnie odrzucone elementy</h2>
          <div className="game-discard__slots">
            {Array.from({ length: DISCARD_SLOTS }, (_, i) => (
              <div className="game-discard__slot" key={i} />
            ))}
          </div>
        </section>
      </main>

      <aside className="game__side" aria-label="Twój gracz">
        <MyPanel player={me} isActive={me.id === activePlayerId} />
      </aside>
    </div>
  );
}
