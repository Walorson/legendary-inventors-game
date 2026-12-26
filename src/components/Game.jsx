import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import InventionCard from "./InventionCard";
import InventionRewards from "./InventionRewards";
import InventionDialog from "./InventionDialog";
import InventionBurst from "./InventionBurst";
import FitBox from "./FitBox";
import ItemToken from "./ItemToken";
import ItemMenu from "./ItemMenu";
import PointsToken from "./PointsToken";
import PatentCard from "./PatentCard";
import LeonardoBadge from "./LeonardoBadge";
import PatentPreview from "./PatentPreview";
import InventorPreview from "./InventorPreview";
import PointsDialog from "./PointsDialog";
import {
  boardSize,
  dealBoard,
  layBoard,
  newToken,
  startRewardRound,
  getCurrentPicker,
  pickReward,
  takeAllRewards,
  isRoundFinished,
  giveRewards,
  removeFromBoard,
  flipItem,
  spendItem,
  placeBlocks,
  getContribution,
  contributionSize,
  isInventionComplete,
  buildSlots,
  inventionTitle,
  getShares,
  createInventors,
  putToSleep,
  getUpgradeValue,
  upgradeLabel,
  getItemAction,
  isTurnOnlyAction,
  wakeAll,
  allAsleep,
  canAnyoneContribute,
  emptySlots,
  leftoverRewards,
  upgradableStats,
  getChainFill,
  getPoints,
  inventionPoints,
  isEnlightened,
  upgradeInventor,
  STAT_KEYS,
  eraLabel,
  seatName,
} from "./gameLogic";
import { chooseBotReward, decideBotMove, decideLastUpgrade } from "./botLogic";
import { addToTally, createTally, snapshotEra } from "./gameStats";
import Finale from "./Finale";
import EndScreen from "./EndScreen";
import EraTrack from "./EraTrack";
import Workbench from "./Workbench";
import useItemDrag from "./useItemDrag";
import { eraPool } from "../data/inventions";
import { PLAYER_COLORS } from "../data/playerColors";
import { eraTokens } from "../data/tokenPool";
import { isEmoteKey } from "../data/emotes";
import InventorTile from "./InventorTile";
import BonusBlocksDialog from "./BonusBlocksDialog";
import CrumpledBlueprint from "./CrumpledBlueprint";
import WakeDialog from "./WakeDialog";
import TeamIntro from "./TeamIntro";
import { EMOTE_SOUNDS, SOUNDS, playEffect, playVoices, prepareEffect } from "../sounds";
import { createMusicPlayer } from "../music";
import { createGameClock } from "../gameClock";
import ChainHint from "./ChainHint";
import Gramophone from "./Gramophone";
import PocketWatch, { LastCall, TurnCountdown } from "./PocketWatch";
import GameBackdrop, { EntranceFire } from "./GameBackdrop";
import GameEffects from "./GameEffects";
import TurnNotice from "./TurnNotice";
import { SOUL_FLIGHT, SOUL_STAGGER, centerOf, launchSoul } from "./souls";
import { EmoteButton, EmoteLayer, EmoteWheel } from "./Emotes";
import { chooseBotEmote } from "./botEmotes";
import PauseMenu, { PauseButton } from "./PauseMenu";
import Tutorial from "./Tutorial";
import "./Game.css";

import upgradeIcon from "../assets/items/upgrade.svg";
import coffeeIcon from "../assets/items/coffee.svg";
import anyPointsIcon from "../assets/items/any-points.svg";
import chainIcon from "../assets/items/chain.svg";
import pointsIcon from "../assets/items/points.svg";
import { inventorName, t, textWidth, tn } from "../i18n";
import { getSettings } from "../settings";

/* ---------- Dane tymczasowe (docelowo z backendu / stanu gry) ---------- */

// Rodzaje przedmiotów. Każdy wynalazek dostaje 2 żetony; ile których leży w danej erze: tokenPool.js
// type: do rozpoznawania przedmiotu w logice gry (np. przy użyciu)
// badge: krótki napis na żetonie
// points: żeton punktów zwycięstwa (liczy się, dopóki gracz go ma i nie odwróci)
const ITEMS = [
  { type: "upgrade-2", get name() { return upgradeLabel(2); }, icon: upgradeIcon, value: 2 },
  { type: "upgrade-3", get name() { return upgradeLabel(3); }, icon: upgradeIcon, value: 3 },
  { type: "upgrade-4", get name() { return upgradeLabel(4); }, icon: upgradeIcon, value: 4 },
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
];

// Kolejność w tablicy = kolejność tur.
// Drużyny (po jednej na gracza) są wybrane w menu, w panelu tworzenia gry,
// a statystyki wynalazców pochodzą z modelu Inventor.
// bots: na których miejscach grają boty, enlightened: kto zaczyna z oświeconymi wynalazcami
const createPlayers = (teams, bots, enlightened, questCounts) =>
  teams.map((team, i) => ({
    id: i + 1,
    name: seatName(i, bots, getSettings().nickname),
    isBot: bots[i],
    color: PLAYER_COLORS[i % PLAYER_COLORS.length],
    team: team.name,
    inventors: createInventors(team, i + 1, { enlightened: enlightened[i], questCounts }),
    equipment: [], // przedmioty: na start pusto
    inventions: [], // ukończone wynalazki (patenty)
  }));

// Prezentacja drużyn (TeamIntro) przed grą: na razie wyłączona, true ją przywraca
const SHOW_TEAM_INTRO = false;

// Tempo botów (ms), żeby dało się śledzić ich ruchy
const TURN_GAP = 1200; // zanim bot zacznie swoją turę
const AFTER_BOT = 800; // po klockach bota, zanim ruszy następny gracz
const BOT_THINK = 700; // zanim bot ogłosi kolejny ruch w tej samej turze
const BOT_ACT = 1600; // jak długo widać zapowiedź, zanim go wykona
const BOT_UPGRADE_SHOW = 1800; // jak długo po ulepszeniu widać, kto i co ulepszył
const BOT_PICK = 1300; // zanim wybierze nagrodę

const BOT_EMOTE_DELAY = 1100; // ms po rozdaniu nagród, żeby emotka nie zlała się z ich lotem

const LAST_CALL = 10; // s, dogrywka po ostatniej erze: czas każdego człowieka na ulepszenia
const LAST_CALL_SHOW = 1000; // ms, jak długo widać ulepszenie bota w dogrywce
const LAST_CALL_BOT = 1400; // ms przed każdym ulepszeniem bota w dogrywce
const LAST_CALL_END = 1800; // ms, żeby ostatnie punkty zdążyły dolecieć przed podliczeniem

const TIME_UP_SHOW = 1800; // ms, jak długo widać napis o końcu czasu

// Na stole leżą tylko wynalazki z bieżącej ery, tyle, ile wynika z liczby graczy (boardSize)
const dealEra = (era, playerCount) =>
  dealBoard(
    eraPool(era),
    boardSize(playerCount),
    eraTokens(era, boardSize(playerCount)).map(itemOf)
  );

const itemOf = (type) => ITEMS.find((item) => item.type === type);

// Stół w tutorialu jest zawsze taki sam (tutorialSteps.jsx)
const layTutorialBoard = (rows, era) =>
  layBoard(
    rows.map(([name]) => eraPool(era).find((invention) => invention.name === name)),
    rows.flatMap(([, ...tokens]) => tokens.map(itemOf))
  );

// Ile kart leży w kolejnych rzędach stołu, żeby układ był równy przy każdej liczbie graczy
const BOARD_ROWS = { 6: [2, 2, 2], 7: [2, 3, 2], 8: [3, 2, 3], 9: [3, 3, 3] };

// Miejsce każdej karty na siatce 3 rzędów po 6 kolumn (karta zajmuje dwie):
// krótszy rząd stoi na środku
const boardPlaces = (size) =>
  BOARD_ROWS[size].flatMap((inRow, row) =>
    Array.from({ length: inRow }, (_, i) => ({
      gridRow: row + 1,
      gridColumn: `${4 - inRow + i * 2} / span 2`,
    }))
  );

const DISCARD_SLOTS = 5;

// Id efektów i wpisów w odrzuconych
// Id zdobytej nagrody: przedmiotu albo wynalazku (patentu)
const rewardId = (reward) => (reward.type === "invention" ? reward.invention.id : reward.item.id);

let nextEffectId = 1;
const uniqueEffectId = () => `fx-${nextEffectId++}`;

// Rozkładanie wynalazków na początku gry: karty spadają po kolei jak stempel.
// Czasy muszą się zgadzać z animacjami .game-board--dealing w Game.css.
// najpierw panele graczy wychodzą z ognia (.game--entering), gdy ogień zgaśnie, na środku
// pojawia się ERA i nazwa epoki (.game-era), a dopiero po niej spadają karty
const FIRE_OUT = 2.0; // s, ogień zgasł (backdrop-fire-out w GameBackdrop.css: 0.4s + 1.6s)
const ERA_AT = FIRE_OUT; // s, pojawia się napis z erą
const ERA_SHOW = 2.6; // s, jak długo widać napis
const DEAL_STEP = 0.24; // s między kolejnymi kartami
const DEAL_FALL = 0.6; // s jednego spadania
// Kolejna era: bez ognia, napis ERA zaraz po wyrzuceniu ostatniego wynalazku
const NEXT_ERA_AT = 0.2;
const dealTiming = (entrance, cards) => {
  const eraAt = entrance ? ERA_AT : NEXT_ERA_AT;
  const dealStart = eraAt + ERA_SHOW;
  return {
    eraAt,
    dealStart,
    duration: (dealStart + cards * DEAL_STEP + DEAL_FALL + 1.1) * 1000,
  };
};
// Ile ms po wyrzuceniu ostatniego wynalazku ery zaczyna się następna
const NEXT_ERA_DELAY = 1700;
// Przed finałem dłużej, żeby ostatnie nagrody zdążyły dolecieć do graczy
const FINALE_DELAY = 3400;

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

/* ---------- Komponenty pomocnicze ---------- */

// Pula punktów zwycięstwa obok nazwy gracza; kliknięcie pokazuje, za co są punkty
function PointsPool({ player, onOpen }) {
  const { total } = getPoints(player);
  return (
    <button
      type="button"
      className="game-points"
      data-points-pool={player.id}
      aria-label={`${t("Punkty zwycięstwa: {total}", { total })}. ${t("Pokaż, za co")}`}
      title={t("Punkty zwycięstwa: pokaż, za co")}
      onClick={() => onOpen(player.id)}
    >
      <span className="game-points__icon" aria-hidden="true" />
      {/* key: po zdobyciu punktów liczba podskakuje */}
      <span className="game-points__total" key={total}>
        {total}
      </span>
    </button>
  );
}

// leonardo: gracz ma znacznik Leonarda da Vinci (aniołek lata obok nazwy)
function PlayerHeader({ player, leonardo = false, onOpenPoints }) {
  return (
    <header className="game-player__header" style={{ "--player": player.color }}>
      <span className="game-player__dot" aria-hidden="true" />
      <span
        className={`game-player__name ${textWidth(player.name) > 11 ? "game-player__name--long" : ""}`}
        title={player.name}
      >
        {player.name}
      </span>
      <PointsPool player={player} onOpen={onOpenPoints} />
      {leonardo && (
        <span className="game-player__leonardo">
          <LeonardoBadge size={40} />
        </span>
      )}
    </header>
  );
}

// Co pokazać na płytce, gdy nad wynalazcami jest przeciągany żeton
function dropFor(hover, inventor) {
  if (!hover) return undefined;
  // kawa działa na wszystkich: każda płytka wie, że kawa jest blisko
  if (hover.kind === "coffee") {
    return { kind: "coffee", hovered: hover.inventorId === inventor.id, ready: hover.ready };
  }
  return hover.inventorId === inventor.id ? hover : undefined;
}

// droppable: można tu upuszczać żetony; dropHover: nad którym wynalazcą jest żeton
// waking: id wynalazców, którzy właśnie się budzą
// upgrade: bot ulepsza { inventorId, statIndex, done }; pozostali szarzeją
function Inventors({
  player,
  droppable = false,
  dropHover,
  waking = [],
  onOpen,
  leonardo = false,
  upgrade,
}) {
  const slotClass = (inventor) => {
    if (!upgrade) return "";
    if (upgrade.inventorId !== inventor.id) return "game-inventors__slot--dimmed";
    return `game-inventors__slot--upgrading ${upgrade.done ? "game-inventors__slot--upgraded" : ""}`;
  };

  return (
    <div className="game-inventors" data-drop-inventors={droppable ? "" : undefined}>
      {player.inventors.map((inventor) => (
        <div
          className={`game-inventors__slot ${slotClass(inventor)}`}
          key={inventor.id}
          data-upgrade={upgrade ? STAT_KEYS[upgrade.statIndex] : undefined}
        >
          <InventorTile
            inventor={inventor}
            droppable={droppable}
            drop={dropFor(dropHover, inventor)}
            waking={waking.includes(inventor.id)}
            onOpen={() => onOpen(inventor.id)}
          />
        </div>
      ))}
      {leonardo && (
        <span className="game-inventors__leonardo">
          <LeonardoBadge size={40} />
        </span>
      )}
    </div>
  );
}

// fresh: id dopiero co zdobytych (podświetlone), arriving: id, które jeszcze lecą
function Equipment({
  player,
  onItemClick,
  openItemId,
  canDrag,
  onItemDragStart,
  draggingId,
  fresh = [],
  arriving = [],
  onSeen,
}) {
  // Najechany łańcuch: { id, element }; dymek pokazuje, co uzupełnia
  const [hint, setHint] = useState(null);
  const items = player.equipment;
  if (items.length === 0) {
    return <p className="game-equipment__empty">{t("Brak przedmiotów")}</p>;
  }

  const isChain = (item) => item.type === "chain" && !item.flipped;
  // otwarte okienko żetonu mówi to samo, więc dymek znika
  const hinted = items.find(
    (item) => item.id === hint?.id && isChain(item) && item.id !== openItemId
  );

  return (
    <>
      <ul className="game-equipment" aria-label={t("Przedmioty")}>
        {items.map((item) => (
          <ItemToken
            item={item}
            key={item.id}
            isOpen={item.id === openItemId}
            onClick={onItemClick && ((element) => onItemClick(item, element))}
            onDragStart={
              onItemDragStart && canDrag?.(item)
                ? (event) => onItemDragStart(item, event)
                : undefined
            }
            isDragging={item.id === draggingId}
            isFresh={fresh.includes(item.id)}
            isArriving={arriving.includes(item.id)}
            onSeen={() => onSeen?.(item.id)}
            onHover={
              isChain(item)
                ? (element) => setHint(element && { id: item.id, element })
                : undefined
            }
          />
        ))}
      </ul>
      {hinted && <ChainHint element={hint.element} fill={getChainFill(player, hinted.id)} />}
    </>
  );
}

// Zebrane patenty; kliknięcie otwiera podgląd
function PatentCollection({ inventions, onOpen, fresh = [], arriving = [], onSeen }) {
  if (inventions.length === 0) {
    return <p className="game-equipment__empty">{t("Brak patentów")}</p>;
  }

  return (
    <ul className="game-collection" aria-label={t("Patenty")}>
      {inventions.map((invention) => (
        <li key={invention.id}>
          <button
            type="button"
            className={[
              "game-collection__card",
              fresh.includes(invention.id) && "game-collection__card--fresh",
              arriving.includes(invention.id) && "game-collection__card--arriving",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={t("Pokaż patent: {title}", { title: inventionTitle(invention) })}
            onClick={() => onOpen(invention)}
            onPointerEnter={fresh.includes(invention.id) ? () => onSeen?.(invention.id) : undefined}
          >
            <PatentCard invention={invention} />
          </button>
        </li>
      ))}
    </ul>
  );
}

// Przełącznik Przedmioty / Patenty: w moim panelu i u pozostałych graczy
// loot: { fresh, arriving, onSeen } – świeżo zdobyte nagrody (tylko mój panel);
// zakładki są wtedy celem lotu nagród (data-loot-target)
function EquipmentTabs({
  player,
  compact = false,
  onOpenPatent,
  onItemClick,
  openItemId,
  drag = {},
  loot,
}) {
  const [tab, setTab] = useState("items"); // "items" | "patents"
  const fresh = loot?.fresh ?? [];

  const tabs = [
    { id: "items", label: t("Przedmioty"), list: player.equipment },
    { id: "patents", label: t("Patenty"), list: player.inventions },
  ];

  return (
    <div className={`game-stash ${compact ? "game-stash--compact" : ""}`}>
      <div className="game-tabs" role="group" aria-label={t("Ekwipunek: {name}", { name: player.name })}>
        {tabs.map(({ id, label, list }) => {
          // w zakładce są nowe rzeczy: świeci, dopóki się ich nie obejrzy
          const freshCount = list.filter((entry) => fresh.includes(entry.id)).length;
          return (
            <button
              type="button"
              key={id}
              className={`game-tabs__tab ${freshCount > 0 ? "game-tabs__tab--fresh" : ""}`}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              data-loot-target={loot ? `me-${id}` : undefined}
            >
              {label}
              <span className="game-tabs__count">{list.length}</span>
              {freshCount > 0 && (
                <span className="game-tabs__new" aria-label={t("nowe: {count}", { count: freshCount })}>
                  +{freshCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {tab === "items" ? (
        <Equipment
          player={player}
          onItemClick={onItemClick}
          openItemId={openItemId}
          {...drag}
          {...loot}
        />
      ) : (
        <PatentCollection inventions={player.inventions} onOpen={onOpenPatent} {...loot} />
      )}
    </div>
  );
}

// Duży panel po prawej: człowiek, który ma turę (a w turze bota ten, kto grał ostatni)
// drag: { canDrag, onItemDragStart, draggingId, hover } do przeciągania żetonów na wynalazców
// loot: świeżo zdobyte nagrody; onWake: przycisk pobudki (null, gdy nie teraz)
// onPass: oddanie tury, tylko gdy nikt nie śpi i nikt nie może nic dołożyć (inaczej null)
// onEmote: otwiera koło emotek; tylko w mojej turze (inaczej null)
// slideIn: panel właśnie zmienił gracza, więc wsuwa się z boku
function MyPanel({
  player,
  leonardo,
  isActive,
  onOpenPatent,
  onOpenInventor,
  onOpenPoints,
  onFlipItem,
  drag,
  waking,
  loot,
  onWake,
  onPass,
  onEmote,
  slideIn,
}) {
  // liczy się tylko chwila pojawienia się panelu
  const [slides] = useState(slideIn);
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
      className={[
        "game-panel",
        "game-me",
        isActive && "game-player--active",
        slides && "game-me--slide",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <PlayerHeader player={player} leonardo={leonardo} onOpenPoints={onOpenPoints} />
      <Inventors
        player={player}
        droppable
        dropHover={drag.hover}
        waking={waking}
        onOpen={onOpenInventor}
      />
      {/* stałe miejsce: przycisk pojawia się i znika, a portrety zostają tam, gdzie były */}
      <div className="game-me__action">
        <WakeButton player={player} onWake={onWake} />
        {onPass && (
          <button type="button" className="game-wake" onClick={onPass}>
            {t("Brak ruchu, oddaj turę")}
          </button>
        )}
      </div>
      <div className="game-me__equipment">
        <EquipmentTabs
          player={player}
          loot={loot}
          onOpenPatent={onOpenPatent}
          onItemClick={toggleMenu}
          openItemId={menu?.id}
          drag={{
            canDrag: drag.canDrag,
            onItemDragStart: drag.onItemDragStart,
            draggingId: drag.draggingId,
          }}
        />
      </div>

      {onEmote && <EmoteButton onOpen={onEmote} />}

      {/* w trakcie przeciągania okienko żetonu się chowa */}
      {menuItem && !drag.draggingId && (
        <ItemMenu
          item={menuItem}
          chainFill={getChainFill(player, menuItem.id)}
          anchor={menu}
          onClose={closeMenu}
          onFlip={() => onFlipItem(menuItem.id)}
        />
      )}
    </section>
  );
}

// Przycisk pod wynalazcami: pobudka śpiących (kawą albo kosztem tury).
// Widoczny, gdy ktoś śpi; aktywny tylko w mojej turze.
function WakeButton({ player, onWake }) {
  const sleeping = player.inventors.filter((inventor) => inventor.asleep).length;
  if (sleeping === 0) return null;

  return (
    <button
      type="button"
      className="game-wake"
      disabled={!onWake}
      onClick={onWake ?? undefined}
      title={onWake ? undefined : t("Budzić naukowców można tylko w swojej turze")}
    >
      <span className="game-wake__icon" aria-hidden="true" />
      {t("Obudź śpiących")}
      <span className="game-wake__count">
        {sleeping}/{player.inventors.length}
      </span>
    </button>
  );
}

// Skrót widoczny przed rozwinięciem gracza: ile ma patentów i przedmiotów
function PlayerSummary({ player }) {
  const stats = [
    {
      id: "patents",
      count: player.inventions.length,
      label: tn(player.inventions.length, t("patent|patenty|patentów")),
    },
    {
      id: "items",
      count: player.equipment.length,
      label: tn(player.equipment.length, t("przedmiot|przedmioty|przedmiotów")),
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

// Karta gracza po lewej, z rozwijanymi szczegółami
function OpponentCard({
  player,
  isActive,
  isOpen,
  onToggle,
  onOpenPatent,
  onOpenInventor,
  onOpenPoints,
  waking,
  leonardo,
  upgrade,
}) {
  const detailsId = `player-${player.id}-details`;

  return (
    <section
      data-loot-target={`player-${player.id}`}
      className={[
        "game-panel",
        "game-opponent",
        isActive && "game-player--active",
        isOpen && "game-opponent--open",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* rozwinięta karta: Leonardo przenosi się pod portrety, bo w nagłówku nie ma miejsca */}
      <PlayerHeader
        player={player}
        leonardo={leonardo && !isOpen}
        onOpenPoints={onOpenPoints}
      />
      {isOpen && (
        <div className="game-opponent__details" id={detailsId}>
          <Inventors
            player={player}
            waking={waking}
            upgrade={upgrade}
            onOpen={onOpenInventor}
            leonardo={leonardo}
          />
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
          aria-label={`${isOpen ? t("Zwiń") : t("Rozwiń")}: ${player.name}`}
          onClick={onToggle}
        >
          <span className="game-opponent__toggle-text">
            {isOpen ? t("Zwiń") : t("Rozwiń")}
          </span>
        </button>
      </div>
    </section>
  );
}

// Lista graczy po lewej: pozostali, a gdy przy ekranie gra kilka osób, wszyscy
// upgrade: bot właśnie ulepsza { playerId, inventorId, statIndex, done }; jego karta się rozwija,
// a potem wraca do tego, co wybrał gracz
function Opponents({
  label,
  players,
  activePlayerId,
  onOpenPatent,
  onOpenInventor,
  onOpenPoints,
  waking,
  leonardoId,
  upgrade,
}) {
  // Naraz rozwinięty jest najwyżej jeden gracz
  const [chosenId, setOpenId] = useState(null);
  const openId = upgrade?.playerId ?? chosenId;

  // Im więcej graczy, tym ciaśniejszy układ; rozwijanie go nie zmienia, więc nic nie skacze
  let density = "tight";
  if (players.length <= 3) density = "normal";
  if (players.length <= 2) density = "roomy";

  return (
    <aside
      className={[
        "game__side game-opponents",
        `game-opponents--${density}`,
        openId !== null && "game-opponents--has-open",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={label}
    >
      {players.map((player) => (
        <OpponentCard
          key={player.id}
          player={player}
          isActive={player.id === activePlayerId}
          isOpen={player.id === openId}
          leonardo={player.id === leonardoId}
          onOpenPatent={onOpenPatent}
          onOpenInventor={onOpenInventor}
          onOpenPoints={onOpenPoints}
          waking={waking}
          upgrade={upgrade?.playerId === player.id ? upgrade : undefined}
          onToggle={() =>
            setOpenId((id) => (id === player.id ? null : player.id))
          }
        />
      ))}
    </aside>
  );
}

// Co pokazać o ruchu bota w pasku nad stołem (TurnNotice), z danymi z chwili zapowiedzi
let nextNotice = 1;
function noticeOf(move, player, board, turn) {
  const invention = board.find((entry) => entry?.id === move.inventionId);
  const inventor = move.inventor ?? player.inventors.find((entry) => entry.id === move.inventorId);
  return {
    key: `notice-${nextNotice++}`,
    turn,
    type: move.type,
    item: move.item,
    inventor: inventor && inventorName(inventor.name),
    inventorId: inventor?.id,
    title: invention && inventionTitle(invention),
    contribution:
      move.type === "place" ? getContribution(invention, move.inventor.stats) : move.contribution,
    statIndex: move.statIndex,
    from: inventor?.stats[move.statIndex],
  };
}

// Kawa gotowa do wypicia (nieodwrócona) albo undefined
const coffeeOf = (player) => player.equipment.find((item) => getItemAction(item) === "coffee");

/* ---------- Strona gry ---------- */

// teams: drużyna każdego gracza; bots: czy na danym miejscu gra bot (pierwszy to człowiek);
// eras: numery er w rozgrywce, rosnąco; botLevel: "easy" | "hard", wspólny dla wszystkich botów
// turnTime: ile sekund ma gracz na turę, null = bez limitu
// enlightened: kto zaczyna z oświeconymi wynalazcami, questCounts: czy są za to punkty
// Gdy ludzi jest kilku (hotseat), po lewej są wszyscy, a po prawej ten, kto ma turę.
// onReplay: jeszcze raz z tymi samymi ustawieniami (z ekranu końcowego),
// onExit: do menu głównego (z ekranu końcowego i z menu gry pod Esc)
// tutorial: scenariusz (tutorialSteps.jsx) albo undefined w zwykłej grze
export default function Game({
  teams,
  bots,
  eras,
  botLevel,
  turnTime,
  enlightened,
  questCounts,
  tutorial,
  onReplay,
  onExit,
}) {
  const [players, setPlayers] = useState(() =>
    createPlayers(teams, bots, enlightened, questCounts)
  );
  // punkty na starcie, dla wykresu w podsumowaniu
  const [startPoints] = useState(() =>
    Object.fromEntries(players.map((player) => [player.id, getPoints(player).total]))
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [clock] = useState(createGameClock);
  // Losowanie raz, przy wejściu do gry. Ukończony wynalazek zostawia puste pole (null).
  const [era, setEra] = useState(eras[0]);
  const [board, setBoard] = useState(() =>
    tutorial ? layTutorialBoard(tutorial.board, eras[0]) : dealEra(eras[0], teams.length)
  );
  // Krok tutorialu; lesson: jego zasady (co wolno, czy gra bot, czy płynie czas)
  const [tutorialStep, setTutorialStep] = useState(0);
  const lesson = tutorial?.steps[tutorialStep];
  // Menu gry (Esc): dopóki jest otwarte, czas i boty stoją
  const [paused, setPaused] = useState(false);
  // Trwające rozdawanie nagród; dopóki nie jest null, gra stoi.
  // endsTurn: false, gdy wynalazek ukończyły klocki z żetonu (tura trwa dalej)
  const [rewardRound, setRewardRound] = useState(null);
  // Wynalazek otwarty w oknie wkładania klocków
  const [openInventionId, setOpenInventionId] = useState(null);
  const closeInvention = useCallback(() => setOpenInventionId(null), []);
  // Ukończony wynalazek, który właśnie wybucha (przed oknem nagród)
  // { invention, player, inventor }: inventor = ten, kto położył ostatni klocek (albo null,
  // gdy wynalazek dokończył żeton z klockami, a gracz nie miał tu wcześniej wynalazcy)
  const [burst, setBurst] = useState(null);
  // Kto ma znacznik Leonarda da Vinci: gracz, który ostatni ukończył wynalazek.
  // Rozstrzyga remisy przy nagrodach (patrz getPickOrder)
  const [leonardoId, setLeonardoId] = useState(null);
  const closeBurst = useCallback(() => setBurst(null), []);
  // Patent oglądany w powiększeniu
  const [preview, setPreview] = useState(null);
  // Ostatnio odrzucone elementy, najnowszy pierwszy:
  // { id, kind: "item", item, color } albo { id, kind: "invention", invention }
  const [discard, setDiscard] = useState([]);
  // Efekty na ekranie (nauka, kawa, mięcie), patrz GameEffects
  const [effects, setEffects] = useState([]);
  // Wynalazcy, którzy właśnie się budzą (do animacji pobudki)
  const [waking, setWaking] = useState([]);
  // Gracz, który budzi wynalazców kosztem tury: { id, reason: "all" | "voluntary" }
  //   all – wszyscy spali na początku tury, voluntary – sam tak wybrał
  const [resting, setResting] = useState(null);
  const restingId = resting?.id ?? null;
  // Okno pobudki: { reason: "manual" | "stuck" }
  const [wakeOffer, setWakeOffer] = useState(null);
  const closeWakeOffer = useCallback(() => setWakeOffer(null), []);
  // Numer tury (rośnie z każdą turą), żeby propozycję pobudki pokazać raz na turę
  const [turnNumber, setTurnNumber] = useState(0);
  const [offeredTurn, setOfferedTurn] = useState(-1);
  // Moje świeżo zdobyte nagrody (id): arriving – jeszcze lecą, fresh – podświetlone
  const [arriving, setArriving] = useState([]);
  const [fresh, setFresh] = useState([]);
  // Emotki: czy koło jest otwarte i co właśnie widać przy graczach (patrz EmoteLayer)
  const [emoteWheel, setEmoteWheel] = useState(false);
  const closeEmoteWheel = useCallback(() => setEmoteWheel(false), []);
  const [emotes, setEmotes] = useState([]);
  const finishEmote = useCallback(
    (id) => setEmotes((current) => current.filter((entry) => entry.id !== id)),
    []
  );
  const markSeen = useCallback(
    (id) => setFresh((current) => current.filter((entry) => entry !== id)),
    []
  );
  // Żeton dwóch klocków upuszczony na wynalazek: { inventionId, item }
  const [bonus, setBonus] = useState(null);
  const closeBonus = useCallback(() => setBonus(null), []);
  const gameRef = useRef(null);
  const closePreview = useCallback(() => setPreview(null), []);

  // Podgląd wynalazcy (mojego albo innego gracza): jego id
  const [inventorPreviewId, setInventorPreviewId] = useState(null);
  const closeInventorPreview = useCallback(() => setInventorPreviewId(null), []);

  // Lista punktów zwycięstwa: id gracza, którego dotyczy
  const [pointsOwnerId, setPointsOwnerId] = useState(null);
  const closePoints = useCallback(() => setPointsOwnerId(null), []);
  const pointsOwner = players.find((player) => player.id === pointsOwnerId);

  const previewOwner = players.find((player) =>
    player.inventors.some((inventor) => inventor.id === inventorPreviewId)
  );
  // Przed grą: prezentacja drużyn (TeamIntro); potem plansza
  const [showIntro, setShowIntro] = useState(SHOW_TEAM_INTRO);
  const endIntro = useCallback(() => setShowIntro(false), []);
  // Rozkładanie wynalazków (animacja): { key, entrance } albo null, gdy karty już leżą.
  // entrance: początek gry (panele wychodzą z ognia); inaczej nowa era (sam napis i karty)
  const [deal, setDeal] = useState({ key: 0, entrance: true });
  const dealing = deal !== null;
  // liczba pól na stole (także już pustych) nie zmienia się przez całą erę
  const places = boardPlaces(board.length);
  const timing = dealTiming(deal?.entrance ?? false, board.length);
  useEffect(() => {
    if (showIntro || !deal) return undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setDeal(null), reduced ? 0 : timing.duration);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showIntro, deal?.key]);

  // Dźwięki rozkładania: ogień (tylko na początku gry), wejście ery i uderzenie każdej karty
  const startSounds = useEffectEvent(() => {
    const at = (seconds, play) => setTimeout(play, Math.max(0, seconds * 1000));
    const timers = [at(timing.eraAt, () => playEffect(SOUNDS.eraStart))];
    if (deal.entrance) timers.push(at(0, () => playEffect(SOUNDS.fireIntro)));
    board.forEach((invention, i) => {
      if (!invention) return;
      // chwila uderzenia jak --land w .game-board--dealing (62% spadania)
      const land = timing.dealStart + i * DEAL_STEP + DEAL_FALL * 0.62;
      timers.push(at(land - SOUNDS.cardSlam.peak, () => playEffect(SOUNDS.cardSlam)));
    });
    return timers;
  });
  useEffect(() => {
    if (showIntro || !deal || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }
    const timers = startSounds();
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showIntro, deal?.key]);

  // Era się kończy: ostatni wynalazek leci do śmietnika, zaraz spadną nowe karty.
  // Wtedy (i gdy stół został pusty po ostatniej erze) nikt nie wykonuje ruchów.
  const [eraEnding, setEraEnding] = useState(false);
  const tableClosed = eraEnding || board.every((invention) => invention === null);

  // Statystyki do podsumowania: liczniki od początku gry i stan po każdej skończonej erze
  const [tally, setTally] = useState(() => createTally(players));
  const [rounds, setRounds] = useState([]);
  const count = (playerId, key, amount) =>
    setTally((current) => addToTally(current, playerId, key, amount));
  // Koniec gry: null, "show" (podliczenie i zwycięzca) albo "end" (ekran końcowy)
  const [finale, setFinale] = useState(null);

  // Ile ery już za nami (0–1). Ostatni wynalazek nie powstaje, tylko trafia do śmietnika,
  // więc do pełna wystarczą wszystkie oprócz niego.
  const invented = board.length - board.filter(Boolean).length;
  const eraProgress = Math.min(1, invented / (board.length - 1));

  // Następna z wybranych er: nowe wynalazki z jej puli spadają na stół.
  const startNextEra = (next) => {
    setEraEnding(false);
    setEra(next);
    setBoard(dealEra(next, players.length));
    setDeal({ key: Date.now(), entrance: false });
  };

  // Dogrywka po ostatniej erze, przed podliczeniem: null albo miejsca (indeksy) ludzi,
  // którzy mają jeszcze swój czas na żetony; pierwszy z nich właśnie go wykorzystuje
  const [lastCall, setLastCall] = useState(null);
  const openLastCall = (seats) => {
    clock.turn.reset();
    setLastCall(seats);
    if (seats.length > 0) setCurrentIndex(seats[0]);
  };

  // Era się skończyła: zapisuje jej statystyki i zaczyna kolejną, a po ostatniej jest dogrywka
  const [eraOver, setEraOver] = useState(false);
  const saveRound = () => setRounds([...rounds, snapshotEra(era, players, tally)]);
  const closeEra = useEffectEvent(() => {
    setEraOver(false);
    const next = eras[eras.indexOf(era) + 1];
    if (next !== undefined) {
      saveRound();
      startNextEra(next);
      return;
    }
    // kto nie ma żetonów, nie ma czego ulepszać
    openLastCall(
      players.flatMap(({ isBot, equipment }, seat) => (!isBot && equipment.length > 0 ? [seat] : []))
    );
  });
  useEffect(() => {
    if (!eraOver) return undefined;
    const timer = setTimeout(closeEra, 0);
    return () => clearTimeout(timer);
  }, [eraOver]);

  // Muzyka: ambient, dopóki pierwsze karty nie leżą na stole, potem playlista tej gry.
  // Kolejne ery już jej nie przerywają.
  const [music] = useState(createMusicPlayer);
  useEffect(() => {
    if (showIntro) return undefined;
    music.start();
    return () => music.stop();
  }, [showIntro, music]);
  useEffect(() => {
    if (!showIntro && !dealing) music.openPlaylist();
  }, [showIntro, dealing, music]);

  // Fanfary grają same, a na ekranie końcowym wraca spokojny ambient
  const quietMusic = useCallback(() => music.fadeOut(), [music]);
  const showEndScreen = useCallback(() => {
    setFinale("end");
    music.stop();
    music.start();
  }, [music]);

  // Dźwięk klikania przycisków w trakcie gry (po prezentacji drużyn).
  // Przyciski z własnym dźwiękiem (np. karta wynalazku) mają atrybut data-own-sound.
  useEffect(() => {
    if (showIntro) return undefined;
    const onClick = (event) => {
      const button = event.target.closest?.('button, [role="button"]');
      if (!button || button.disabled || button.closest("[data-own-sound]")) return;
      playEffect(SOUNDS.gameButton);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [showIntro]);

  const activePlayerId = players[currentIndex].id;
  const isHuman = (playerId) => !players.find((player) => player.id === playerId).isBot;
  // Przy ekranie gra kilka osób
  const hotseat = players.filter((player) => !player.isBot).length > 1;
  // Kto jest w dużym panelu po prawej w danej turze: człowiek, który ją ma,
  // a w turze bota ostatni człowiek przed nim
  const panelIdAt = (turnIndex) => {
    let index = turnIndex;
    while (players[index].isBot) index = (index - 1 + players.length) % players.length;
    return players[index].id;
  };
  const myId = panelIdAt(currentIndex);
  const isMyTurn = activePlayerId === myId && restingId === null;

  // Pozostali gracze w kolejności tur, zaczynając od następnego po mnie
  const myIndex = players.findIndex((player) => player.id === myId);
  const me = players[myIndex];
  const opponents = [
    ...players.slice(myIndex + 1),
    ...players.slice(0, myIndex),
  ];

  // Gdy ludzi jest kilku, lista jest stała: wszyscy, w kolejności tur
  const listed = hotseat ? players : opponents;

  const colorOf = (playerId) => players.find((p) => p.id === playerId)?.color;

  /* ---------- Tury ---------- */

  // Następny gracz zaczyna turę. Jeśli śpią wszyscy jego wynalazcy, tura idzie na ich
  // obudzenie (patrz efekt odpoczynku niżej), chyba że ma kawę: wtedy sam decyduje,
  // czy ją wypić (człowiek w oknie pobudki, bot w decideBotMove).
  const advanceTurn = (fromIndex) => {
    const nextIndex = (fromIndex + 1) % players.length;
    setCurrentIndex(nextIndex);
    setTurnNumber((n) => n + 1);
    const next = players[nextIndex];
    if (allAsleep(next) && !coffeeOf(next)) setResting({ id: next.id, reason: "all" });
  };
  const endTurn = () => advanceTurn(currentIndex);

  // Animacja pobudki na płytkach
  const wakeTiles = (ids) => {
    if (ids.length) {
      // budzik, a po nim każdy budzący się wynalazca mruczy swoje "hmm"
      playEffect(SOUNDS.wakingUp);
      const names = players.flatMap((player) => player.inventors)
        .filter((inventor) => ids.includes(inventor.id))
        .map((inventor) => inventor.name);
      playVoices(names, { start: 450 });
    }
    setWaking(ids);
    setTimeout(() => setWaking([]), 1500);
  };

  // Tura odpoczynku: chwila na baner, pobudka wszystkich, potem kolejny gracz
  const wakeResting = useEffectEvent(() => {
    const player = players.find((p) => p.id === restingId);
    wakeTiles(player.inventors.map((inventor) => inventor.id));
    setPlayers((current) => wakeAll(current, restingId));
  });
  const finishRest = useEffectEvent(() => {
    const index = players.findIndex((p) => p.id === restingId);
    setResting(null);
    advanceTurn(index);
  });
  useEffect(() => {
    if (restingId === null) return undefined;
    const wake = setTimeout(wakeResting, 1100);
    const done = setTimeout(finishRest, 3000);
    return () => {
      clearTimeout(wake);
      clearTimeout(done);
    };
  }, [restingId]);

  /* ---------- Emotki ---------- */

  // Emotka przy panelu gracza, nad planszą: moja na lewo od mojego panelu,
  // innych graczy na prawo od ich kart. Nowa zastępuje poprzednią tego samego gracza,
  // razem z jej dźwiękiem.
  const emoteAudio = useRef({});
  // Nagrania przygotowane zawczasu (po jednym na emotkę), żeby dźwięk ruszył równo z obrazkiem
  const readyEmotes = useRef({});
  useEffect(() => {
    for (const [id, sound] of Object.entries(EMOTE_SOUNDS)) {
      readyEmotes.current[id] = prepareEffect(sound);
    }
  }, []);
  const showEmote = (player, emote) => {
    const mine = player.id === myId;
    const panel = document.querySelector(
      mine ? ".game-me" : `[data-loot-target="player-${player.id}"]`
    );
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const shown = {
      id: uniqueEffectId(),
      playerId: player.id,
      name: player.name,
      color: player.color,
      emote,
      side: mine ? "right" : "left",
      x: mine ? rect.left - 76 : rect.right + 72,
      y: Math.max(80, rect.top + (mine ? 90 : Math.min(98, rect.height / 2))),
    };
    setEmotes((current) => [...current.filter((entry) => entry.playerId !== player.id), shown]);
    emoteAudio.current[player.id]?.pause();
    const sound = EMOTE_SOUNDS[emote];
    emoteAudio.current[player.id] = playEffect(sound, { audio: readyEmotes.current[emote] });
    readyEmotes.current[emote] = prepareEffect(sound);
  };

  // W której turze każdy bot ostatnio pokazał emotkę
  const botEmoteTurns = useRef({});
  const botEmotes = (player, reason, delay = 0) => {
    if (tutorial) return;
    const emote = chooseBotEmote({
      reason,
      player,
      players,
      turn: turnNumber,
      lastTurn: botEmoteTurns.current[player.id],
    });
    if (!emote) return;
    botEmoteTurns.current[player.id] = turnNumber;
    setTimeout(() => showEmote(player, emote), delay);
  };

  /* ---------- Efekty i odrzucone ---------- */

  const addEffect = (effect) =>
    setEffects((current) => [...current, { ...effect, id: uniqueEffectId() }]);

  // Efekt skończony: zgnieciony element ląduje w odrzuconych, zapieczętowany żeton też,
  // a zdobyta nagroda pojawia się (podświetlona) w ekwipunku
  const finishEffect = useCallback((effect) => {
    setEffects((current) => current.filter((e) => e.id !== effect.id));
    if (effect.arrivingId) {
      setArriving((current) => current.filter((id) => id !== effect.arrivingId));
      setFresh((current) => [...current, effect.arrivingId]);
    }
    if (effect.entry) {
      setDiscard((current) =>
        [{ ...effect.entry, id: effect.id }, ...current].slice(0, DISCARD_SLOTS)
      );
    }
  }, []);

  // Element zgnieciony na środku ekranu i wyrzucony do odrzuconych
  const crumpleToDiscard = (entry, delay = 0) => {
    // żeton zgnieciony i wyrzucony: dźwięk odrzucania razem ze startem animacji
    if (entry.kind === "item") setTimeout(() => playEffect(SOUNDS.discardToken), delay);
    addEffect({ type: "crumple", entry, delay });
  };

  /* ---------- Wynalazki ---------- */

  // Wynalazek ukończony: najpierw wybuch, okno nagród pokaże się, gdy burst wróci do null
  // Ostatni klocek kładzie finisherId: on dostaje znacznik Leonarda, a na patencie
  // jako wynalazca zapisuje się jego wynalazca, który ostatni tu pracował.
  const completeInvention = (invention, finisherId, endsTurn) => {
    const player = players.find((p) => p.id === finisherId);
    const inventor = invention.lastInventors?.[finisherId] ?? null;
    const done = { ...invention, inventedBy: inventor?.name ?? player.name };
    setLeonardoId(finisherId);
    count(finisherId, "finished");
    setBurst({ invention: done, player, inventor });
    setRewardRound({ ...startRewardRound(done, finisherId, players), endsTurn });
  };

  // Aktywny gracz wkłada klocki wybranego wynalazcy. Jeśli zapełnił ostatnie pola,
  // zaczyna się podział nagród (tura skończy się po nim), a jeśli nie, od razu kolejna tura.
  const placeInventor = (inventionId, inventor) => {
    // wynalazek pamięta, który wynalazca każdego gracza pracował przy nim ostatni
    const nextBoard = placeBlocks(board, inventionId, activePlayerId, inventor.stats).map(
      (entry) =>
        entry?.id === inventionId
          ? { ...entry, lastInventors: { ...entry.lastInventors, [activePlayerId]: inventor } }
          : entry
    );
    const invention = nextBoard.find((item) => item?.id === inventionId);
    const before = board.find((item) => item?.id === inventionId);
    count(activePlayerId, "blocks", contributionSize(getContribution(before, inventor.stats)));
    setBoard(nextBoard);
    setOpenInventionId(null);
    // użyty wynalazca idzie spać (płytka się obraca)
    playEffect(SOUNDS.inventorSleep);
    setPlayers((current) => putToSleep(current, activePlayerId, inventor.id));

    if (isInventionComplete(invention)) completeInvention(invention, activePlayerId, true);
    // po klockach bota chwila przerwy, żeby było widać, co się zmieniło
    else if (!isHuman(activePlayerId)) setTurnGap(true);
    else endTurn();
  };

  // Żeton punktów leci ze środka ekranu do puli gracza
  const flyPoints = (playerId, points, delay) =>
    addEffect({
      type: "loot",
      reward: { type: "points", points },
      color: colorOf(playerId),
      index: 0.5, // na środku
      delay,
      target: `[data-points-pool="${playerId}"]`,
    });

  // Gdy wszyscy wybrali: nagrody do graczy, wynalazek znika z planszy.
  // Niewybrane nagrody są mięte i lecą do odrzuconych.
  // Tura gracza, który ukończył wynalazek, kończy się (chyba że zrobiły to klocki z żetonu).
  const finishRound = (round) => {
    setPlayers((current) => giveRewards(current, round));
    setBoard((current) => removeFromBoard(current, round.invention.id));
    setRewardRound(null);
    // bot, który ukończył wynalazek (ma teraz Leonarda), czasem się cieszy
    const finisher = players.find((player) => player.id === leonardoId);
    if (finisher?.isBot) botEmotes(finisher, "finished", BOT_EMOTE_DELAY);
    // wybrane nagrody lecą do ekwipunków: przedmioty do przedmiotów, wynalazek do patentów
    const won = round.rewards.filter((reward) => round.picks[reward.id] !== undefined);
    // Nagrody każdego człowieka są nowe, dopóki ich nie obejrzy w swojej turze
    const mine = won
      .filter((reward) => isHuman(round.picks[reward.id]))
      .map((reward) => rewardId(reward));
    setArriving((current) => [...current, ...mine]);
    // moja nagroda wyskakuje na środku ekranu: dźwięk zdobycia (raz, przy pierwszej mojej)
    const firstMine = won.findIndex((reward) => isHuman(round.picks[reward.id]));
    if (firstMine >= 0) setTimeout(() => playEffect(SOUNDS.itemGet), firstMine * 220);
    // Czyj panel będzie po prawej, gdy nagrody polecą (tura może zaraz przejść dalej)
    const turnEnds = round.endsTurn !== false;
    const panelId = turnEnds ? panelIdAt((currentIndex + 1) % players.length) : myId;
    won.forEach((reward, i) => {
      const ownerId = round.picks[reward.id];
      const inPanel = ownerId === panelId;
      const tab = reward.type === "invention" ? "patents" : "items";
      addEffect({
        type: "loot",
        reward,
        color: colorOf(ownerId),
        index: i,
        delay: i * 220,
        target: `[data-loot-target="${inPanel ? `me-${tab}` : `player-${ownerId}`}"]`,
        arrivingId: isHuman(ownerId) ? rewardId(reward) : undefined,
      });
    });
    // punkty z karty wynalazku lecą osobno, do puli przy nazwie gracza
    const card = won.find((reward) => reward.type === "invention");
    if (card) {
      flyPoints(round.picks[card.id], inventionPoints(card.invention), won.length * 220);
    }
    leftoverRewards(round).forEach((reward, i) =>
      crumpleToDiscard(
        reward.type === "invention"
          ? { kind: "invention", invention: reward.invention }
          : { kind: "item", item: reward.item },
        won.length * 220 + i * 450
      )
    );
    // Na stole został jeden wynalazek (albo żaden): ostatni idzie do śmietnika,
    // a po chwili zaczyna się następna era
    const left = board.filter((invention) => invention && invention.id !== round.invention.id);
    if (left.length <= 1) {
      setEraEnding(true);
      const discardAt = won.length * 220 + leftoverRewards(round).length * 450 + 300;
      left.forEach((invention) => {
        setTimeout(() => setBoard((current) => removeFromBoard(current, invention.id)), discardAt);
        crumpleToDiscard({ kind: "invention", invention }, discardAt);
      });
      setTimeout(
        () => setEraOver(true),
        discardAt + (era === eras.at(-1) ? FINALE_DELAY : NEXT_ERA_DELAY)
      );
    }
    // po ostatnim wynalazku ostatniej ery nikt już nie zaczyna tury
    const gameEnds = left.length <= 1 && era === eras.at(-1);
    if (turnEnds && !gameEnds) endTurn();
  };

  const updateRound = (round) => {
    if (isRoundFinished(round)) finishRound(round);
    else setRewardRound(round);
  };

  /* ---------- Żetony ---------- */

  // Zużyty żeton znika z ekwipunku i (zgnieciony) leci do odrzuconych z kolorem gracza
  const spendPlayerItem = (player, item, delay = 0) => {
    setPlayers((current) => spendItem(current, player.id, item.id));
    count(player.id, "items");
    crumpleToDiscard({ kind: "item", item, color: player.color }, delay);
  };

  // Kawa: wszyscy śpiący się budzą, tura trwa dalej. point: gdzie filiżanka się przechyla;
  // kawa rozlewa się na płytkę każdego śpiącego
  // (u bota na cały jego panel, bo płytki mogą być zwinięte)
  const drinkCoffee = (player, item, point) => {
    const sleeping = player.inventors.filter((i) => i.asleep).map((i) => i.id);
    const targets =
      player.id === myId ? sleeping.map(tileRect).filter(Boolean) : [panelRect(player)];
    addEffect({ type: "coffee", item, targets, from: point });
    setPlayers((current) => wakeAll(current, player.id));
    wakeTiles(sleeping);
    // pusta filiżanka leci do odrzuconych, kiedy kawa się rozleje
    spendPlayerItem(player, item, 1300);
  };

  // Kawa bez przeciągania (z okna pobudki albo z menu żetonu): rozlewa się nad wynalazcami
  const drinkCoffeeHere = (item) => {
    const area = document.querySelector("[data-drop-inventors]")?.getBoundingClientRect();
    const point = area
      ? { x: area.left + area.width / 2, y: area.top + area.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    drinkCoffee(me, item, point);
  };

  const someAsleep = me.inventors.some((inventor) => inventor.asleep);
  const myCoffee = coffeeOf(me);

  // Pobudka kosztem tury: baner, wszyscy wstają, tura przechodzi dalej
  const restNow = () => {
    setWakeOffer(null);
    setResting({ id: myId, reason: "voluntary" });
  };

  // Dwa dowolne klocki: dokładane bez końca tury
  const placeBonusBlocks = (player, inventionId, item, contribution) => {
    const nextBoard = placeBlocks(board, inventionId, player.id, contribution);
    const invention = nextBoard.find((entry) => entry?.id === inventionId);
    setBoard(nextBoard);
    setBonus(null);
    count(player.id, "blocks", contributionSize(contribution));
    spendPlayerItem(player, item);
    if (isInventionComplete(invention)) completeInvention(invention, player.id, false);
  };

  // Czy żeton można złapać: każdy z działaniem. Kawa i klocki poza moją turą
  // dają się podnieść, ale nigdzie ich nie przyjmie (podpowiedź mówi dlaczego).
  const canDragItem = (item) => getItemAction(item) !== null;

  // Nad czym jest przeciągany żeton i czy go tam przyjmie (ready).
  // reason: krótka podpowiedź pod żetonem, gdy nie przyjmie
  const findDropTarget = (item, x, y) => {
    const element = document.elementFromPoint(x, y);
    const action = getItemAction(item);
    const turnBlocked = isTurnOnlyAction(action) && !isMyTurn;

    if (action === "bonus") {
      const slot = element?.closest("[data-drop-invention]");
      const invention = board.find((entry) => entry?.id === slot?.dataset.dropInvention);
      if (!invention) return null;
      const free = emptySlots(invention).reduce((sum, count) => sum + count, 0);
      if (turnBlocked) {
        return { kind: "bonus", inventionId: invention.id, ready: false, reason: t("Tylko w Twojej turze") };
      }
      return {
        kind: "bonus",
        inventionId: invention.id,
        ready: free > 0,
        reason: free > 0 ? undefined : t("Brak wolnych pól"),
      };
    }

    // kawa: wystarczy trafić w obszar wynalazców, nie trzeba celować w płytkę
    const tile = element?.closest("[data-drop-inventor]");
    let inventor = me.inventors.find((i) => i.id === tile?.dataset.dropInventor);
    if (!inventor && action === "coffee" && element?.closest("[data-drop-inventors]")) {
      inventor = me.inventors.find((i) => i.asleep) ?? me.inventors[0];
    }
    if (!inventor) return null;

    if (action === "coffee") {
      let reason;
      if (turnBlocked) reason = t("Tylko w Twojej turze");
      else if (!someAsleep) reason = t("Nikt nie śpi");
      return { kind: "coffee", inventorId: inventor.id, ready: !reason, reason };
    }

    const value = getUpgradeValue(item);
    const eligible = upgradableStats(inventor, value);
    const statIndex = STAT_KEYS.indexOf(element.closest(".stat")?.dataset.stat);
    // nad konkretną statystyką: ta; gdzie indziej na karcie: jedyna pasująca, jeśli jest jedna
    let target = null;
    if (eligible.includes(statIndex)) target = statIndex;
    else if (eligible.length === 1) target = eligible[0];
    // ulepszenia idą po kolei, więc bez statystyki o jeden niższej żeton tu nie pasuje
    const reason = eligible.length === 0 ? t("Pasuje tylko do statystyki {value}", { value: value - 1 }) : undefined;
    return {
      kind: "upgrade",
      inventorId: inventor.id,
      eligible,
      target,
      ready: target !== null,
      reason,
    };
  };

  const tileRect = (inventorId) =>
    document.querySelector(`[data-drop-inventor="${inventorId}"]`)?.getBoundingClientRect();

  // Panel innego gracza po lewej: tam pokazują się efekty żetonów botów
  const panelRect = (player) =>
    document.querySelector(`[data-loot-target="player-${player.id}"]`).getBoundingClientRect();

  // Podnosi statystykę wynalazcy i zużywa żeton. where: miejsca na ekranie dla efektu
  // where: gdzie na ekranie pokazać efekt; bez tego (bot) widać tylko zmianę na jego karcie
  const applyUpgrade = (player, item, inventorId, statIndex, where) => {
    setPlayers((current) =>
      spendItem(upgradeInventor(current, player.id, inventorId, statIndex), player.id, item.id)
    );
    count(player.id, "items");
    // żeton zostaje zapieczętowany w wynalazcy, a potem pojawia się w odrzuconych
    playEffect(SOUNDS.inventorUpgrade);
    addEffect({
      type: where ? "upgrade" : "spent",
      item,
      color: player.color,
      statKey: STAT_KEYS[statIndex],
      ...where,
      entry: { kind: "item", item, color: player.color },
    });

    // to ulepszenie dopełniło zadanie: punkty za Oświecenie
    const find = (list) => list[0].inventors.find((inventor) => inventor.id === inventorId);
    const upgraded = find(upgradeInventor([player], player.id, inventorId, statIndex));
    if (isEnlightened(upgraded) && !isEnlightened(find([player]))) {
      flyPoints(player.id, upgraded.questReward, 900);
    }
  };

  // Zwraca true, gdy żeton przyjęto; inaczej wraca do ekwipunku
  const dropItem = (item, hover, point) => {
    if (!hover.ready) return false;

    if (hover.kind === "upgrade") {
      const tile = document.querySelector(`[data-drop-inventor="${hover.inventorId}"]`);
      const statKey = STAT_KEYS[hover.target];
      const stat = tile.querySelector(`.stat[data-stat="${statKey}"]`);
      applyUpgrade(me, item, hover.inventorId, hover.target, {
        tileRect: tile.getBoundingClientRect(),
        statRect: stat.getBoundingClientRect(),
        from: point,
      });
      return true;
    }

    if (hover.kind === "coffee") {
      drinkCoffee(me, item, point);
      return true;
    }

    if (hover.kind === "bonus") {
      setBonus({ inventionId: hover.inventionId, item });
      return true;
    }
    return false;
  };

  // w tutorialu żeton trafia tylko tam, gdzie prowadzi krok
  const findAllowedTarget = (item, x, y) => {
    const hover = findDropTarget(item, x, y);
    return hover && lesson && !lesson.drop?.(hover) ? null : hover;
  };

  const { drag: dragging, ghostRef, startDrag, cancelDrag } = useItemDrag({
    canDrag: canDragItem,
    findTarget: findAllowedTarget,
    onDrop: dropItem,
  });

  // Otwarte okno (wynalazek, nagrody, patent, klocki, pobudka, odpoczynek): reszta gry stoi
  const isBlocked = Boolean(
    rewardRound ||
      preview ||
      previewOwner ||
      pointsOwner ||
      openInventionId ||
      burst ||
      dealing ||
      bonus ||
      wakeOffer ||
      emoteWheel ||
      finale ||
      paused ||
      restingId !== null
  );

  // Escape: zamyka otwarte okno (robi to samo okno), a gdy żadnego nie ma, otwiera menu gry.
  // Nasłuch w fazie capture, więc widzi stan sprzed zamknięcia okna.
  const onEscape = useEffectEvent((event) => {
    if (paused) {
      event.stopImmediatePropagation();
      setPaused(false);
      return;
    }
    if (dragging || showIntro || finale || lesson?.end) return;
    const hasWindow =
      preview ||
      previewOwner ||
      pointsOwner ||
      openInventionId ||
      bonus ||
      wakeOffer ||
      emoteWheel ||
      document.querySelector(".game-item-menu, .gramophone__slider");
    // w tutorialu okna zamyka się tak, jak prowadzi krok, a Escape zawsze daje wyjście
    if (hasWindow && !tutorial) return;
    event.stopImmediatePropagation();
    setPaused(true);
  });
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onEscape(event);
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, []);

  // Na początku mojej tury: jeśli żaden obudzony wynalazca nie może nic nigdzie dołożyć,
  // a ktoś śpi, gra sama proponuje pobudkę (raz na turę; można anulować)
  const cannotPlace = isMyTurn && !tableClosed && !canAnyoneContribute(me, board);
  const isStuck = cannotPlace && someAsleep;
  // nikt nie śpi, a i tak nic się nie da dołożyć: jedyny raz, gdy turę oddaje się bez ruchu
  const hasNoMove = cannotPlace && !someAsleep;
  const shouldOffer = !tutorial && isStuck && !isBlocked && !dragging && offeredTurn !== turnNumber;
  const offerWake = useEffectEvent(() => {
    setOfferedTurn(turnNumber);
    setWakeOffer({ reason: "stuck" });
  });
  useEffect(() => {
    if (!shouldOffer) return undefined;
    // chwila, żeby gracz zobaczył planszę, zanim wyskoczy okno
    const timer = setTimeout(offerWake, 700);
    return () => clearTimeout(timer);
  }, [shouldOffer]);
  useEffect(() => {
    if (!gameRef.current) return;
    for (const element of gameRef.current.children) {
      element.inert = paused
        ? !element.hasAttribute("data-pause")
        : isBlocked && !element.hasAttribute("data-overlay");
    }
  }, [isBlocked, paused, showIntro]);

  // Koło emotek: tylko w mojej turze i gdy nic innego nie jest otwarte. Klawisz E.
  const canEmote = isMyTurn && !isBlocked && !dragging && (!lesson || Boolean(lesson.emote));
  useEffect(() => {
    if (!canEmote) return undefined;
    const onKey = (event) => {
      if (isEmoteKey(event)) setEmoteWheel(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canEmote]);

  const currentPickerId = rewardRound && getCurrentPicker(rewardRound);

  /* ---------- Czas ---------- */
  // Czas meczu: od wejścia do gry do finału
  const matchOn = !showIntro && finale === null && !paused;
  useEffect(() => {
    if (!matchOn) return undefined;
    clock.match.start();
    return () => clock.match.stop();
  }, [matchOn, clock]);

  // Zatwierdzony ruch już się liczy: gdy klocki lecą do wynalazku, czas stoi
  const [placing, setPlacing] = useState(false);
  // Przerwa po klockach bota, zanim zacznie następny gracz
  const [turnGap, setTurnGap] = useState(false);
  const endGap = useEffectEvent(() => {
    setTurnGap(false);
    endTurn();
  });
  useEffect(() => {
    if (!turnGap || paused) return undefined;
    const timer = setTimeout(endGap, AFTER_BOT);
    return () => clearTimeout(timer);
  }, [turnGap, paused]);

  // Komu właśnie skończył się czas (napis na chwilę): { name, color }
  const [timeUp, setTimeUp] = useState(null);
  useEffect(() => {
    if (!timeUp) return undefined;
    const timer = setTimeout(() => setTimeUp(null), TIME_UP_SHOW);
    return () => clearTimeout(timer);
  }, [timeUp]);

  // Czas tury idzie tylko wtedy, gdy gracz może coś zrobić: nie podczas rozdawania kart,
  // wybuchu, nagród, pobudki i napisów. Okna, które gracz sam otwiera, go nie zatrzymują.
  const turnRunning =
    matchOn &&
    (!lesson || lesson.clock !== undefined) &&
    !dealing &&
    !placing &&
    !turnGap &&
    !burst &&
    !rewardRound &&
    !tableClosed &&
    !timeUp &&
    restingId === null;

  // Koniec czasu: tura przepada, a wszystko, co gracz miał otwarte, się zamyka
  const closeWindows = () => {
    cancelDrag();
    setOpenInventionId(null);
    setBonus(null);
    setWakeOffer(null);
    setEmoteWheel(false);
    setPreview(null);
    setInventorPreviewId(null);
    setPointsOwnerId(null);
  };
  const loseTurn = useEffectEvent(() => {
    const player = players[currentIndex];
    closeWindows();
    setTimeUp({ name: player.name, color: player.color });
    endTurn();
  });
  // Bota nie trzeba pilnować: sam się spieszy (hurry w planBotMove)
  const limitMs = turnTime && !players[currentIndex].isBot ? turnTime * 1000 : null;
  useEffect(() => clock.turn.reset(), [turnNumber, clock]);
  useEffect(() => {
    if (!turnRunning) return undefined;
    clock.turn.start();
    const timer =
      limitMs && setTimeout(loseTurn, Math.max(0, limitMs - clock.turn.read()));
    return () => {
      clock.turn.stop();
      clearTimeout(timer);
    };
  }, [turnRunning, turnNumber, limitMs, clock]);

  /* ---------- Boty ---------- */

  // Bot najpierw zapowiada ruch (botMove: podświetlenie i powiadomienie nad stołem),
  // a po chwili go wykonuje. Po żetonie myśli dalej, aż zakończy turę.
  const [botMove, setBotMove] = useState(null);
  const [botNotice, setBotNotice] = useState(null); // ostatnia zapowiedź, patrz noticeOf
  const [botFlight, setBotFlight] = useState(null); // ruch, którego klocki właśnie lecą na stół
  const botWait = useRef(TURN_GAP); // ms do następnej decyzji bota
  const [botStep, setBotStep] = useState(0); // rośnie po każdym ruchu, który nie kończy tury
  const activePlayer = players[currentIndex];
  const botCanMove =
    (!lesson || Boolean(lesson.bot)) &&
    !isHuman(activePlayerId) && !showIntro && !isBlocked && !tableClosed && !dragging && !timeUp &&
    !botFlight && !turnGap;
  const announce = (move) => {
    botWait.current = TURN_GAP;
    setBotMove(move);
    setBotNotice(noticeOf(move, activePlayer, board, turnNumber));
  };

  // tura, na której początku bot już się zastanowił, czy pokazać emotkę
  const moodTurn = useRef(null);
  const planBotMove = useEffectEvent(() => {
    if (tutorial) {
      const [seat, inventionId] = tutorial.botMoves[turnNumber];
      announce({ type: "place", inventionId, inventor: activePlayer.inventors[seat] });
      return;
    }
    if (moodTurn.current !== turnNumber) {
      moodTurn.current = turnNumber;
      botEmotes(activePlayer, "turn");
    }
    announce(
      decideBotMove({
        player: activePlayer,
        players,
        board,
        eraInventions: eraPool(era),
        level: botLevel,
        // zostało czasu najwyżej na ten ruch i jeszcze jeden
        hurry: Boolean(
          turnTime && clock.turn.read() > turnTime * 1000 - (2 * BOT_ACT + BOT_UPGRADE_SHOW + TURN_GAP)
        ),
      })
    );
  });
  const runBotMove = useEffectEvent(() => {
    const move = botMove;
    setBotMove(null);
    // klocki najpierw lecą na stół, ruch liczy się po ich wylądowaniu (landBotBlocks)
    if (move.type === "place" || move.type === "bonus") {
      setPlacing(true);
      setBotFlight(move);
      return;
    }
    setBotStep((step) => step + 1);
    // następna decyzja w tej samej turze; koniec tury ma swoją przerwę
    if (move.type === "upgrade") botWait.current = BOT_UPGRADE_SHOW;
    else if (move.type === "flip" || move.type === "coffee") botWait.current = BOT_THINK;
    const rect = panelRect(activePlayer);
    const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };

    if (move.type === "upgrade") {
      applyUpgrade(activePlayer, move.item, move.inventorId, move.statIndex);
    } else if (move.type === "flip") {
      setPlayers((current) => flipItem(current, activePlayer.id, move.item.id));
    } else if (move.type === "coffee") {
      drinkCoffee(activePlayer, move.item, center);
    } else if (move.type === "rest") {
      setResting({
        id: activePlayer.id,
        reason: allAsleep(activePlayer) ? "all" : "voluntary",
      });
    } else endTurn();
  });
  useEffect(() => {
    if (!botCanMove) return undefined;
    const timer = setTimeout(botMove ? runBotMove : planBotMove, botMove ? BOT_ACT : botWait.current);
    return () => clearTimeout(timer);
  }, [botCanMove, botMove, botStep, turnNumber]);

  // Klocki bota lecą z jego karty na pola wynalazku na stole
  const soulsRef = useRef(null);
  const launchBotBlocks = useEffectEvent(() => {
    const slots = document.querySelectorAll(
      `[data-drop-invention="${botFlight.inventionId}"] [data-state="preview"]`
    );
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || slots.length === 0) return 300;
    const card = panelRect(activePlayer);
    const from = { x: card.left + card.width / 2, y: card.top + Math.min(card.height / 2, 70) };
    slots.forEach((slot, i) => {
      slot.classList.add("invention-card__slot--awaiting");
      launchSoul(soulsRef.current, from, centerOf(slot), activePlayer.color, i * SOUL_STAGGER, () => {
        slot.classList.remove("invention-card__slot--awaiting");
        slot.classList.add("invention-card__slot--landed");
        // klasa jest tylko na błysk: pole zostaje na stole
        setTimeout(() => slot.classList.remove("invention-card__slot--landed"), 700);
      });
    });
    setTimeout(
      () => playEffect(SOUNDS.puttingBlocks),
      Math.max(0, SOUL_FLIGHT - SOUNDS.puttingBlocks.peak * 1000)
    );
    return SOUL_FLIGHT + (slots.length - 1) * SOUL_STAGGER + 250;
  });
  const landBotBlocks = useEffectEvent(() => {
    const move = botFlight;
    setBotFlight(null);
    setPlacing(false);
    setBotStep((step) => step + 1);
    if (move.type === "place") {
      placeInventor(move.inventionId, move.inventor);
      return;
    }
    botWait.current = BOT_THINK;
    placeBonusBlocks(activePlayer, move.inventionId, move.item, move.contribution);
  });
  useEffect(() => {
    if (!botFlight) return undefined;
    const timer = setTimeout(landBotBlocks, launchBotBlocks());
    return () => clearTimeout(timer);
  }, [botFlight]);

  // Nagrody: gdy wybiera bot, bierze sam (jedyny uczestnik od razu wszystko)
  const botPicks =
    !burst &&
    !paused &&
    (!lesson || Boolean(lesson.bot)) &&
    currentPickerId !== null &&
    !isHuman(currentPickerId);
  const pickForBot = useEffectEvent(() => {
    if (rewardRound.pickOrder.length === 1) {
      updateRound(takeAllRewards(rewardRound, currentPickerId));
      return;
    }
    const reward = chooseBotReward({
      player: players.find((player) => player.id === currentPickerId),
      round: rewardRound,
      board,
      eraInventions: eraPool(era),
      level: botLevel,
    });
    updateRound(pickReward(rewardRound, currentPickerId, reward));
  });
  useEffect(() => {
    if (!botPicks) return undefined;
    const timer = setTimeout(pickForBot, BOT_PICK);
    return () => clearTimeout(timer);
  }, [botPicks, currentPickerId]);

  /* ---------- Dogrywka ---------- */

  // Człowiek: ma LAST_CALL sekund albo sam mówi, że gotowe; potem następny człowiek
  const lastSeat = lastCall?.[0] ?? null;
  const endLastSeat = () => {
    closeWindows();
    openLastCall(lastCall.slice(1));
  };
  const lastSeatTimeUp = useEffectEvent(endLastSeat);
  useEffect(() => {
    if (lastSeat === null || paused) return undefined;
    // zegar wyzerował openLastCall; po powrocie z menu gry idzie dalej
    clock.turn.start();
    const timer = setTimeout(lastSeatTimeUp, Math.max(0, LAST_CALL * 1000 - clock.turn.read()));
    return () => {
      clock.turn.stop();
      clearTimeout(timer);
    };
  }, [lastSeat, paused, clock]);

  // Boty w tym samym czasie po kolei robią swoje ulepszenia
  const lastBot =
    lastCall && players.find((player) => player.isBot && decideLastUpgrade(player, botLevel));
  const lastBotId = lastBot?.id ?? null;
  // Wykonane ulepszenie zostaje chwilę na widoku, zanim ruszy następne
  const [lastUpgrade, setLastUpgrade] = useState(null);
  const upgradeLastBot = useEffectEvent(() => {
    const move = decideLastUpgrade(lastBot, botLevel);
    setBotStep((step) => step + 1);
    if (move.type === "flip") {
      setPlayers((current) => flipItem(current, lastBot.id, move.item.id));
      return;
    }
    applyUpgrade(lastBot, move.item, move.inventorId, move.statIndex);
    setLastUpgrade({ player: lastBot, notice: noticeOf(move, lastBot, board, turnNumber) });
  });
  useEffect(() => {
    if (!lastUpgrade || paused) return undefined;
    const timer = setTimeout(() => setLastUpgrade(null), LAST_CALL_SHOW);
    return () => clearTimeout(timer);
  }, [lastUpgrade, paused]);
  useEffect(() => {
    if (lastBotId === null || lastUpgrade || paused) return undefined;
    const timer = setTimeout(upgradeLastBot, LAST_CALL_BOT);
    return () => clearTimeout(timer);
  }, [lastBotId, lastUpgrade, botStep, paused]);

  // Powiadomienie nad stołem: ruch bota w tej turze, a w dogrywce jego kolejne ulepszenie
  const lastMove = lastBot && decideLastUpgrade(lastBot, botLevel);
  const lastShown =
    lastUpgrade ??
    (lastMove && {
      player: lastBot,
      notice: { ...noticeOf(lastMove, lastBot, board, turnNumber), key: `last-${botStep}` },
    });
  const shown =
    lastShown ??
    (botNotice?.turn === turnNumber && !lastCall ? { player: activePlayer, notice: botNotice } : null);
  const botUpgrade = shown?.notice.type === "upgrade" && {
    playerId: shown.player.id,
    inventorId: shown.notice.inventorId,
    statIndex: shown.notice.statIndex,
    // już po ruchu: na karcie jest nowa wartość
    done: lastShown ? Boolean(lastUpgrade) : !botMove,
  };
  // Klocki bota na stole: najpierw podgląd, potem lot
  const incoming = botMove ?? botFlight;

  // Wszyscy skończyli: zapis ostatniej ery i podliczenie punktów
  const lastCallOver = lastCall?.length === 0 && lastBotId === null && !lastUpgrade && !paused;
  const startFinale = useEffectEvent(() => {
    // otwarte podglądy nie mogą zasłaniać finału
    closeWindows();
    setLastCall(null);
    saveRound();
    setFinale("show");
  });
  useEffect(() => {
    if (!lastCallOver) return undefined;
    const timer = setTimeout(startFinale, LAST_CALL_END);
    return () => clearTimeout(timer);
  }, [lastCallOver]);

  /* ---------- Tutorial ---------- */

  // Żetony do nauki: wlatują do ekwipunku jak zdobyte nagrody
  const giveTokens = (types) => {
    const items = types.map((type) => newToken(itemOf(type)));
    setPlayers((current) =>
      current.map((player) =>
        player.id === myId ? { ...player, equipment: [...player.equipment, ...items] } : player
      )
    );
    setArriving((current) => [...current, ...items.map((item) => item.id)]);
    playEffect(SOUNDS.itemGet);
    items.forEach((item, i) =>
      addEffect({
        type: "loot",
        reward: { type: "item", item },
        color: me.color,
        index: i - items.length / 2 + 1, // równo po obu stronach środka
        delay: i * 150,
        target: '[data-loot-target="me-items"]',
        arrivingId: item.id,
      })
    );
  };
  const goToStep = (index) => {
    setTutorialStep(index);
    const next = tutorial.steps[index];
    if (next.gift) giveTokens(next.gift);
    if (next.clock !== undefined) clock.turn.set((turnTime - next.clock) * 1000);
  };
  // Co widzi przewodnik: z tego kroki wiedzą, czy gracz zrobił swoje
  const tutorialView = tutorial && {
    turn: turnNumber,
    me,
    dealing,
    placing,
    burst,
    rewardRound,
    openInventionId,
    inventorPreviewId,
    pointsOwnerId,
    bonusOpen: bonus !== null,
    emoteWheel,
    emotes: emotes.length,
    discard: discard.length,
    effects: effects.length,
    timeUp,
  };

  const openInvention = board.find((invention) => invention?.id === openInventionId);
  const bonusInvention = bonus && board.find((invention) => invention?.id === bonus.inventionId);
  const boardHover = dragging?.hover?.kind === "bonus" ? dragging.hover : null;

  // Kolejka wybierania nagród z udziałami, do pokazania w oknie nagród
  const rewardQueue =
    rewardRound &&
    rewardRound.pickOrder.map((playerId) => ({
      id: playerId,
      name: players.find((p) => p.id === playerId)?.name,
      color: colorOf(playerId),
      share: getShares(rewardRound.invention).find((s) => s.playerId === playerId)?.share ?? 0,
    }));

  if (showIntro) return <TeamIntro players={players} onDone={endIntro} />;
  if (finale === "end") {
    return (
      <EndScreen
        players={players}
        rounds={rounds}
        startPoints={startPoints}
        onReplay={onReplay}
        onExit={onExit}
      />
    );
  }

  return (
    <div
      className={`game ${deal?.entrance ? "game--entering" : ""}`}
      ref={gameRef}
      style={{ "--label-new": JSON.stringify(t("Nowe")) }}
    >
      <GameBackdrop />
      {deal?.entrance && <EntranceFire />}
      {dealing && (
        <div
          className="game-era"
          key={deal.key}
          style={{ "--era-at": `${timing.eraAt}s`, "--era-show": `${ERA_SHOW}s` }}
          role="status"
        >
          <span className="game-era__label">{t("ERA")}</span>
          <span className="game-era__rule" />
          <span className="game-era__name">
            {eraLabel(era)}
          </span>
          <span className="game-era__rule" />
        </div>
      )}
      <Opponents
        label={hotseat ? t("Gracze") : t("Pozostali gracze")}
        players={listed}
        activePlayerId={activePlayerId}
        onOpenPatent={setPreview}
        onOpenInventor={setInventorPreviewId}
        onOpenPoints={setPointsOwnerId}
        waking={waking}
        leonardoId={leonardoId}
        upgrade={botUpgrade}
      />

      <main className="game__center">
        <PauseButton onOpen={() => setPaused(true)} />
        <EraTrack eras={eras} era={era} progress={eraProgress} />
        <TurnNotice
          player={(shown ?? { player: activePlayer }).player}
          notice={shown?.notice}
          resting={resting}
          mine={!activePlayer.isBot}
          hotseat={hotseat}
          hidden={dealing || (tableClosed && !lastShown)}
        />

        <section
          className={`game-panel game-board ${dealing ? "game-board--dealing" : ""}`}
          aria-label={t("Wynalazki")}
          aria-busy={dealing}
          style={{
            "--deal-start": `${timing.dealStart}s`,
            "--deal-step": `${DEAL_STEP}s`,
            "--deal-fall": `${DEAL_FALL}s`,
          }}
        >
          <Workbench />
          {lastCall && (
            <LastCall
              clock={clock}
              limit={LAST_CALL}
              player={lastSeat === null ? null : players[lastSeat]}
              onDone={endLastSeat}
              key={lastSeat}
            />
          )}
          {board.map((invention, i) =>
            invention ? (
              <button
                type="button"
                style={{ ...places[i], "--deal-i": i, "--player": activePlayer.color }}
                // w turze bota i gdy era się kończy, stół tylko się ogląda
                disabled={!isMyTurn || tableClosed}
                className={[
                  "game-board__slot",
                  incoming?.inventionId === invention.id &&
                    "game-board__slot--bot",
                  boardHover?.inventionId === invention.id &&
                    (boardHover.ready ? "game-board__slot--drop" : "game-board__slot--drop-full"),
                ]
                  .filter(Boolean)
                  .join(" ")}
                key={invention.id}
                data-drop-invention={invention.id}
                aria-label={t("Wynalazek: {title}. Nagrody: {items}, punkty za kartę: {points}", {
                  title: inventionTitle(invention),
                  items: invention.rewardItems.map((item) => item.name).join(", "),
                  points: inventionPoints(invention),
                })}
                data-own-sound
                onClick={() => {
                  // okno wynalazku rozkłada się jak kartka papieru
                  playEffect(SOUNDS.inventionOpening);
                  setOpenInventionId(invention.id);
                }}
              >
                <FitBox>
                  <span className="game-board__card">
                    {/* żetony, które dostanie ten, kto ukończy wynalazek */}
                    <span className="game-board__rewards">
                      {invention.rewardItems.map((item) => (
                        <ItemToken item={item} as="span" key={item.id} />
                      ))}
                      <PointsToken points={inventionPoints(invention)} label={t("Punkty za kartę")} />
                    </span>
                    <InventionCard
                      invention={invention}
                      slots={buildSlots(
                        invention,
                        colorOf,
                        incoming?.inventionId === invention.id
                          ? {
                              contribution:
                                incoming.contribution ??
                                getContribution(invention, incoming.inventor.stats),
                              color: activePlayer.color,
                            }
                          : undefined
                      )}
                    />
                  </span>
                </FitBox>
                {dealing && <DustCloud />}
              </button>
            ) : (
              <div
                className="game-board__slot game-board__slot--empty"
                style={places[i]}
                key={`empty-${i}`}
              />
            )
          )}
        </section>

        <section className="game-panel game-discard">
          <h2 className="game-discard__title">{t("Ostatnie odrzucone elementy")}</h2>
          <div className="game-discard__slots">
            {Array.from({ length: DISCARD_SLOTS }, (_, i) => {
              const entry = discard[i];
              return (
                <div
                  className={[
                    "game-discard__slot",
                    entry?.color && "game-discard__slot--used",
                    entry?.kind === "invention" && "game-discard__slot--blueprint",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  key={entry?.id ?? `empty-${i}`}
                  style={entry?.color ? { "--player": entry.color } : undefined}
                >
                  {entry?.kind === "item" && <ItemToken item={entry.item} as="span" />}
                  {entry?.kind === "invention" && (
                    <CrumpledBlueprint title={inventionTitle(entry.invention)} />
                  )}
                </div>
              );
            })}
          </div>
        </section>
        <PocketWatch
          clock={clock}
          limit={lastSeat === null ? turnTime : LAST_CALL}
          label={lastSeat === null ? undefined : t("Do podliczenia")}
          color={activePlayer.color}
        />
        <Gramophone music={music} />
      </main>

      <aside className="game__side" aria-label={hotseat ? t("Gracz, który ma turę") : t("Twój gracz")}>
        {/* key: nowy gracz w panelu zaczyna od czystych zakładek i wsuwa się z boku */}
        <MyPanel
          key={me.id}
          player={me}
          leonardo={me.id === leonardoId}
          isActive={me.id === activePlayerId}
          onOpenPatent={setPreview}
          onOpenInventor={setInventorPreviewId}
          onOpenPoints={setPointsOwnerId}
          waking={waking}
          loot={{ fresh, arriving, onSeen: markSeen }}
          onWake={isMyTurn && !isBlocked && !tableClosed ? () => setWakeOffer({ reason: "manual" }) : null}
          onPass={hasNoMove && !isBlocked ? endTurn : null}
          onEmote={isMyTurn ? () => setEmoteWheel(true) : null}
          slideIn={!deal?.entrance}
          drag={{
            canDrag: canDragItem,
            onItemDragStart: startDrag,
            draggingId: dragging?.item.id,
            hover: dragging?.hover,
          }}
          onFlipItem={(itemId) =>
            setPlayers((current) => flipItem(current, myId, itemId))
          }
        />
      </aside>

      {/* żeton w ręce; pozycję i bujanie w trakcie ruchu ustawia useItemDrag */}
      {dragging && (
        <div
          className={`game-drag-ghost ${dragging.hover?.ready ? "game-drag-ghost--ready" : ""}`}
          ref={ghostRef}
          style={{
            "--player": me.color,
            transform: `translate(${dragging.x}px, ${dragging.y}px)`,
          }}
          data-overlay
          aria-hidden="true"
        >
          <ItemToken item={dragging.item} as="span" />
          {dragging.hover?.reason && (
            <span className="game-drag-ghost__reason">{dragging.hover.reason}</span>
          )}
        </div>
      )}

      <div className="souls" ref={soulsRef} data-overlay aria-hidden="true" />
      <GameEffects effects={effects} onDone={finishEffect} />
      <EmoteLayer shown={emotes} onDone={finishEmote} />
      {emoteWheel && (
        <EmoteWheel
          color={me.color}
          onClose={closeEmoteWheel}
          onPick={(emote) => {
            setEmoteWheel(false);
            showEmote(me, emote);
          }}
        />
      )}

      {turnTime && turnRunning && isBlocked && (
        <TurnCountdown clock={clock} limit={turnTime} color={activePlayer.color} />
      )}
      {lastSeat !== null && isBlocked && (
        <TurnCountdown
          clock={clock}
          limit={LAST_CALL}
          label={t("Ostatnie ulepszenia")}
          color={activePlayer.color}
        />
      )}
      {timeUp && (
        <p className="turn-timeout" style={{ "--player": timeUp.color }} role="status" data-overlay>
          <strong>{t("Koniec czasu!")}</strong>
          {t("{name} traci turę", { name: timeUp.name })}
        </p>
      )}

      {wakeOffer && (
        <WakeDialog
          player={me}
          coffee={myCoffee}
          reason={wakeOffer.reason}
          onCancel={closeWakeOffer}
          onRest={restNow}
          onCoffee={() => {
            setWakeOffer(null);
            drinkCoffeeHere(myCoffee);
          }}
        />
      )}

      {burst && (
        <InventionBurst
          invention={burst.invention}
          player={burst.player}
          inventor={burst.inventor}
          slots={buildSlots(burst.invention, colorOf)}
          colors={[...new Set(burst.invention.filled.flat())].map(colorOf)}
          onDone={closeBurst}
        />
      )}

      {rewardRound && !burst && (
        <InventionRewards
          invention={rewardRound.invention}
          rewards={rewardRound.rewards}
          picks={rewardRound.picks}
          players={players}
          currentPickerId={currentPickerId}
          canPick={currentPickerId !== null && isHuman(currentPickerId)}
          isSolo={rewardRound.pickOrder.length === 1}
          queue={rewardQueue}
          onPick={(rewardId) =>
            updateRound(pickReward(rewardRound, currentPickerId, rewardId))
          }
          onTakeAll={() =>
            updateRound(takeAllRewards(rewardRound, currentPickerId))
          }
        />
      )}

      {finale === "show" && (
        <Finale
          players={players}
          result={rounds.at(-1)}
          onWinner={quietMusic}
          onDone={showEndScreen}
        />
      )}

      {preview && <PatentPreview invention={preview} onClose={closePreview} />}

      {pointsOwner && <PointsDialog player={pointsOwner} onClose={closePoints} />}

      {previewOwner && (
        <InventorPreview
          inventor={previewOwner.inventors.find((i) => i.id === inventorPreviewId)}
          player={previewOwner}
          onClose={closeInventorPreview}
        />
      )}

      {bonusInvention && (
        <BonusBlocksDialog
          invention={bonusInvention}
          item={bonus.item}
          player={me}
          players={players}
          onCancel={closeBonus}
          onConfirm={(contribution) =>
            placeBonusBlocks(me, bonus.inventionId, bonus.item, contribution)
          }
        />
      )}

      {openInvention && (
        <InventionDialog
          invention={openInvention}
          player={players[currentIndex]}
          players={players}
          onClose={closeInvention}
          onConfirm={() => setPlacing(true)}
          onPlace={(inventor) => {
            setPlacing(false);
            placeInventor(openInvention.id, inventor);
          }}
        />
      )}

      {tutorial && (
        <Tutorial
          steps={tutorial.steps}
          index={tutorialStep}
          game={tutorialView}
          paused={paused}
          onStep={goToStep}
          onQuit={() => setPaused(true)}
          onReplay={onReplay}
          onExit={onExit}
        />
      )}

      {paused && (
        <PauseMenu
          tutorial={Boolean(tutorial)}
          onResume={() => setPaused(false)}
          onExit={onExit}
        />
      )}
    </div>
  );
}
