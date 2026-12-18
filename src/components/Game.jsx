import { useCallback, useEffect, useRef, useState } from "react";
import InventorCard from "./InventorCard";
import InventionCard from "./InventionCard";
import InventionRewards from "./InventionRewards";
import FitBox from "./FitBox";
import ItemToken from "./ItemToken";
import ItemMenu from "./ItemMenu";
import PatentCard from "./PatentCard";
import PatentPreview from "./PatentPreview";
import {
  dealBoard,
  startRewardRound,
  getCurrentPicker,
  pickReward,
  takeAllRewards,
  isRoundFinished,
  giveRewards,
  removeFromBoard,
  flipItem,
  spendItem,
} from "./gameLogic";
import "./Game.css";

import upgradeIcon from "../assets/items/upgrade.svg";
import coffeeIcon from "../assets/items/coffee.svg";
import anyPointsIcon from "../assets/items/any-points.svg";
import chainIcon from "../assets/items/chain.svg";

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

// Pula przedmiotów. Przy rozkładaniu planszy każdy wynalazek dostaje z niej 2 losowe żetony.
// type: do rozpoznawania przedmiotu w logice gry (np. przy użyciu)
// badge: krótki napis na żetonie
// TODO: działanie przedmiotów (na razie tylko trafiają do ekwipunku)
const ITEMS = [
  { type: "upgrade-2", name: "Punkt ulepszania +2", icon: upgradeIcon, badge: "+2", value: 2 },
  { type: "upgrade-3", name: "Punkt ulepszania +3", icon: upgradeIcon, badge: "+3", value: 3 },
  { type: "upgrade-4", name: "Punkt ulepszania +4", icon: upgradeIcon, badge: "+4", value: 4 },
  { type: "coffee", name: "Kawa", icon: coffeeIcon },
  {
    type: "any-points",
    name: "Dwa dowolne punkty wynalazku",
    icon: anyPointsIcon,
    badge: "×2",
  },
  { type: "chain", name: "Przedłużenie ciągu wynalazków", icon: chainIcon },
];

// Zmień tę liczbę, żeby zobaczyć układ dla innej liczby graczy
const PLAYER_COUNT = 6;

// Kolejność w tablicy = kolejność tur
const PLAYERS = Array.from({ length: PLAYER_COUNT }, (_, i) => ({
  id: i + 1,
  name: `Gracz ${i + 1}`,
  team: i % 2 === 0 ? TEAMS.red : TEAMS.blue,
  inventors: makeInventors(i + 1),
  equipment: [], // przedmioty: na start pusto
  inventions: [], // ukończone wynalazki (karty)
}));

// Gracz siedzący przy tym ekranie (duży panel po prawej)
const MY_PLAYER_ID = 1;

// Pula wynalazków do losowania.
// requirements: [elektryczność, mechanika, chemia, matematyka]
// Grafika: src/assets/inventions/<era>/<name>.png
// np. src/assets/inventions/II/Teleskop.png (wielkość liter i polskie znaki muszą się zgadzać)
const INVENTIONS = [
  { id: "fire", name: "Ogień", era: "I", requirements: [0, 1, 2, 0] },
  { id: "wheel", name: "Koło", era: "I", requirements: [0, 2, 0, 1] },
  { id: "lever", name: "Dźwignia", era: "I", requirements: [0, 2, 0, 2] },
  { id: "abacus", name: "Liczydło", era: "I", requirements: [0, 1, 0, 3] },
  { id: "sundial", name: "Zegar słoneczny", era: "I", requirements: [0, 1, 0, 2] },
  { id: "compass", name: "Kompas", era: "II", requirements: [1, 2, 0, 1] },
  { id: "gunpowder", name: "Proch", era: "II", requirements: [0, 1, 4, 0] },
  { id: "printing-press", name: "Prasa drukarska", era: "II", requirements: [0, 4, 1, 1] },
  { id: "telescope", name: "Teleskop", era: "II", requirements: [0, 2, 1, 3] },
  { id: "pendulum-clock", name: "Zegar wahadłowy", era: "II", requirements: [0, 3, 0, 3] },
  { id: "steam-engine", name: "Maszyna parowa", era: "III", requirements: [0, 4, 2, 2] },
  { id: "battery", name: "Bateria", era: "III", requirements: [3, 0, 3, 1] },
  { id: "telegraph", name: "Telegraf", era: "III", requirements: [3, 2, 0, 2] },
  { id: "dynamite", name: "Dynamit", era: "III", requirements: [0, 1, 4, 2] },
  { id: "telephone", name: "Telefon", era: "III", requirements: [4, 2, 0, 2] },
  { id: "light-bulb", name: "Żarówka", era: "III", requirements: [4, 1, 2, 1] },
  { id: "radio", name: "Radio", era: "III", requirements: [4, 1, 0, 3] },
  { id: "airplane", name: "Samolot", era: "III", requirements: [1, 4, 1, 4] },
];

const BOARD_SIZE = 9;

const DISCARD_SLOTS = 5;

// Ile następnych tur widać w kolejce u góry
const VISIBLE_TURNS = 4;

/* ---------- Komponenty pomocnicze ---------- */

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

function Equipment({ items, onItemClick, openItemId }) {
  if (items.length === 0) {
    return <p className="game-equipment__empty">Brak przedmiotów</p>;
  }

  return (
    <ul className="game-equipment" aria-label="Przedmioty">
      {items.map((item) => (
        <ItemToken
          item={item}
          key={item.id}
          isOpen={item.id === openItemId}
          onClick={onItemClick && ((element) => onItemClick(item, element))}
        />
      ))}
    </ul>
  );
}

// Zebrane patenty; kliknięcie otwiera podgląd
function PatentCollection({ inventions, onOpen }) {
  if (inventions.length === 0) {
    return <p className="game-equipment__empty">Brak patentów</p>;
  }

  return (
    <ul className="game-collection" aria-label="Patenty">
      {inventions.map((invention) => (
        <li key={invention.id}>
          <button
            type="button"
            className="game-collection__card"
            aria-label={`Pokaż patent: ${invention.name}`}
            onClick={() => onOpen(invention)}
          >
            <PatentCard invention={invention} />
          </button>
        </li>
      ))}
    </ul>
  );
}

// Przełącznik Przedmioty / Patenty: w moim panelu i u pozostałych graczy
function EquipmentTabs({ player, compact = false, onOpenPatent, onItemClick, openItemId }) {
  const [tab, setTab] = useState("items"); // "items" | "patents"

  const tabs = [
    { id: "items", label: "Przedmioty", count: player.equipment.length },
    { id: "patents", label: "Patenty", count: player.inventions.length },
  ];

  return (
    <div className={`game-stash ${compact ? "game-stash--compact" : ""}`}>
      <div className="game-tabs" role="group" aria-label={`Ekwipunek: ${player.name}`}>
        {tabs.map(({ id, label, count }) => (
          <button
            type="button"
            key={id}
            className="game-tabs__tab"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
            <span className="game-tabs__count">{count}</span>
          </button>
        ))}
      </div>
      {tab === "items" ? (
        <Equipment
          items={player.equipment}
          onItemClick={onItemClick}
          openItemId={openItemId}
        />
      ) : (
        <PatentCollection inventions={player.inventions} onOpen={onOpenPatent} />
      )}
    </div>
  );
}

// Duży panel po prawej: mój gracz
function MyPanel({ player, isActive, onOpenPatent, onUseItem, onFlipItem }) {
  // Żeton z otwartym okienkiem: { id, element, rect }
  const [menu, setMenu] = useState(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const menuItem = menu && player.equipment.find((item) => item.id === menu.id);

  const toggleMenu = (item, element) =>
    setMenu((current) =>
      current?.id === item.id
        ? null
        : { id: item.id, element, rect: element.getBoundingClientRect() }
    );

  return (
    <section
      className={`game-panel game-me ${isActive ? "game-player--active" : ""}`}
    >
      <PlayerHeader player={player} />
      <Inventors player={player} />
      <div className="game-me__equipment">
        <EquipmentTabs
          player={player}
          onOpenPatent={onOpenPatent}
          onItemClick={toggleMenu}
          openItemId={menu?.id}
        />
      </div>

      {menuItem && (
        <ItemMenu
          item={menuItem}
          anchor={menu}
          onClose={closeMenu}
          onFlip={() => onFlipItem(menuItem.id)}
          onUse={() => {
            onUseItem(menuItem);
            setMenu(null);
          }}
        />
      )}
    </section>
  );
}

// Polska odmiana: 1 patent, 2 patenty, 5 patentów
function plural(count, one, few, many) {
  if (count === 1) return one;
  const lastDigit = count % 10;
  const lastTwo = count % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return few;
  return many;
}

// Skrót widoczny przed rozwinięciem gracza: ile ma patentów i przedmiotów
function PlayerSummary({ player }) {
  const stats = [
    {
      id: "patents",
      count: player.inventions.length,
      label: plural(player.inventions.length, "patent", "patenty", "patentów"),
    },
    {
      id: "items",
      count: player.equipment.length,
      label: plural(player.equipment.length, "przedmiot", "przedmioty", "przedmiotów"),
    },
  ];

  return (
    <ul className="game-summary">
      {stats.map(({ id, count, label }) => (
        <li
          key={id}
          className={`game-summary__stat game-summary__stat--${id}`}
          title={`${count} ${label}`}
        >
          <span className="game-summary__icon" aria-hidden="true" />
          <span className="game-summary__count">{count}</span>
          <span className="game-summary__label">{label}</span>
        </li>
      ))}
    </ul>
  );
}

// Karta innego gracza po lewej, z rozwijanymi szczegółami
function OpponentCard({ player, isActive, isOpen, onToggle, onOpenPatent }) {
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
          <EquipmentTabs player={player} compact onOpenPatent={onOpenPatent} />
        </div>
      )}
      <div className="game-opponent__footer">
        {!isOpen && <PlayerSummary player={player} />}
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
      </div>
    </section>
  );
}

function Opponents({ players, activePlayerId, onOpenPatent }) {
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
          onOpenPatent={onOpenPatent}
          onToggle={() =>
            setOpenId((id) => (id === player.id ? null : player.id))
          }
        />
      ))}
    </aside>
  );
}

// Pokazuje tylko kilka najbliższych tur: 1,2,3,4 → po turze 2,3,4,5 itd.
function TurnQueue({ players, currentIndex, onEndTurn, disabled }) {
  const turns = Array.from(
    { length: VISIBLE_TURNS },
    (_, i) => players[(currentIndex + i) % players.length]
  );

  return (
    <nav
      className="game-panel game-queue"
      aria-label="Najbliższe tury"
      style={{ "--players": turns.length }}
    >
      <ol className="game-queue__list">
        {turns.map((player, index) => (
          <li
            // przy mniej niż 4 graczach ktoś może pojawić się dwa razy
            key={`${currentIndex}-${index}`}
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
      <button
        type="button"
        className="game-queue__button"
        onClick={onEndTurn}
        disabled={disabled}
      >
        Zakończ turę
      </button>
    </nav>
  );
}

/* ---------- Strona gry ---------- */

export default function Game() {
  const [players, setPlayers] = useState(PLAYERS);
  const [currentIndex, setCurrentIndex] = useState(0);
  // Losowanie raz, przy wejściu do gry. Ukończony wynalazek zostawia puste pole (null).
  const [board, setBoard] = useState(() => dealBoard(INVENTIONS, BOARD_SIZE, ITEMS));
  // Trwające rozdawanie nagród; dopóki nie jest null, gra stoi
  const [rewardRound, setRewardRound] = useState(null);
  // Patent oglądany w powiększeniu
  const [preview, setPreview] = useState(null);
  // Ostatnio zużyte żetony, najnowszy pierwszy
  const [discard, setDiscard] = useState([]);
  const gameRef = useRef(null);
  const closePreview = useCallback(() => setPreview(null), []);

  const activePlayerId = players[currentIndex].id;

  const endTurn = () => setCurrentIndex((i) => (i + 1) % players.length);

  // Pozostali gracze w kolejności tur, zaczynając od następnego po mnie
  const myIndex = players.findIndex((player) => player.id === MY_PLAYER_ID);
  const me = players[myIndex];
  const opponents = [
    ...players.slice(myIndex + 1),
    ...players.slice(0, myIndex),
  ];

  // Tymczasowo: kliknięcie wynalazku = ukończenie go przez aktywnego gracza.
  // TODO: wywoływać, gdy wszystkie pola wymagań zostaną zapełnione,
  // a uczestników brać z tego, kto dokładał elementy.
  const completeInvention = (invention) => {
    if (rewardRound) return;
    const participantIds = [activePlayerId];
    setRewardRound(
      startRewardRound(invention, participantIds, activePlayerId, players)
    );
  };

  // Gdy wszyscy wybrali: nagrody do graczy, wynalazek znika z planszy,
  // a tura gracza, który go ukończył, od razu się kończy
  const finishRound = (round) => {
    setPlayers((current) => giveRewards(current, round));
    setBoard((current) => removeFromBoard(current, round.invention.id));
    setRewardRound(null);
    endTurn();
  };

  const updateRound = (round) => {
    if (isRoundFinished(round)) finishRound(round);
    else setRewardRound(round);
  };

  const spendMyItem = (item) => {
    setPlayers((current) => spendItem(current, MY_PLAYER_ID, item.id));
    setDiscard((current) => [item, ...current].slice(0, DISCARD_SLOTS));
  };

  // Okno nagród lub podgląd patentu: reszta gry jest nieaktywna
  const isBlocked = Boolean(rewardRound || preview);
  useEffect(() => {
    for (const element of gameRef.current.children) {
      element.inert = isBlocked && !element.hasAttribute("data-overlay");
    }
  }, [isBlocked]);

  const currentPickerId = rewardRound && getCurrentPicker(rewardRound);

  return (
    <div className="game" ref={gameRef}>
      <Opponents
        players={opponents}
        activePlayerId={activePlayerId}
        onOpenPatent={setPreview}
      />

      <main className="game__center">
        <TurnQueue
          players={players}
          currentIndex={currentIndex}
          onEndTurn={endTurn}
          disabled={Boolean(rewardRound)}
        />

        <section className="game-panel game-board" aria-label="Wynalazki">
          {board.map((invention, i) =>
            invention ? (
              <button
                type="button"
                className="game-board__slot"
                key={invention.id}
                aria-label={`Ukończ wynalazek: ${invention.name}. Nagrody: ${invention.rewardItems
                  .map((item) => item.name)
                  .join(", ")}`}
                onClick={() => completeInvention(invention)}
              >
                <FitBox>
                  <span className="game-board__card">
                    {/* żetony, które dostanie ten, kto ukończy wynalazek */}
                    <span className="game-board__rewards">
                      {invention.rewardItems.map((item) => (
                        <ItemToken item={item} as="span" key={item.id} />
                      ))}
                    </span>
                    <InventionCard invention={invention} />
                  </span>
                </FitBox>
              </button>
            ) : (
              <div
                className="game-board__slot game-board__slot--empty"
                key={`empty-${i}`}
              />
            )
          )}
        </section>

        <section className="game-panel game-discard">
          <h2 className="game-discard__title">Ostatnie odrzucone elementy</h2>
          <div className="game-discard__slots">
            {Array.from({ length: DISCARD_SLOTS }, (_, i) => (
              <div className="game-discard__slot" key={discard[i]?.id ?? i}>
                {discard[i] && <ItemToken item={discard[i]} as="span" />}
              </div>
            ))}
          </div>
        </section>
      </main>

      <aside className="game__side" aria-label="Twój gracz">
        <MyPanel
          player={me}
          isActive={me.id === activePlayerId}
          onOpenPatent={setPreview}
          onUseItem={spendMyItem}
          onFlipItem={(itemId) =>
            setPlayers((current) => flipItem(current, MY_PLAYER_ID, itemId))
          }
        />
      </aside>

      {rewardRound && (
        <InventionRewards
          invention={rewardRound.invention}
          rewards={rewardRound.rewards}
          picks={rewardRound.picks}
          players={players}
          currentPickerId={currentPickerId}
          isSolo={rewardRound.pickOrder.length === 1}
          onPick={(rewardId) =>
            updateRound(pickReward(rewardRound, currentPickerId, rewardId))
          }
          onTakeAll={() =>
            updateRound(takeAllRewards(rewardRound, currentPickerId))
          }
        />
      )}

      {preview && <PatentPreview invention={preview} onClose={closePreview} />}
    </div>
  );
}