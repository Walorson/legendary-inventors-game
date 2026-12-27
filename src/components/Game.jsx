import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import InventionCard from "./InventionCard";
import InventionRewards from "./InventionRewards";
import InventionDialog from "./InventionDialog";
import { BoardedStash, BoardedToken } from "./Planks";
import { BlindResult } from "./BlindBlocks";
import { loadNotes, noteSlots, saveNotes, toggleNote } from "./notes";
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
  drawRandom,
  drawPassing,
  passInventors,
  hideNeeds,
  isInventionComplete,
  buildSlots,
  inventionTitle,
  getShares,
  createInventors,
  putToSleep,
  getForgedValue,
  forgeItems,
  giftsLeft,
  GIFTS_PER_ERA,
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
  HELP_CHOICE,
  HELP_TYPES,
  getHelp,
  getHelpTypes,
  getTeamBonusId,
  giveTeamBonus,
  getPoints,
  inventionPoints,
  isEnlightened,
  upgradeInventor,
  isMate,
  sendGift,
  teamLabel,
  teamPoints,
  growInventors,
  growthLimit,
  giveItems,
  BONUS_BLOCKS,
  STAT_KEYS,
  eraLabel,
  seatName,
} from "./gameLogic";
import { GIFT_AFTER, chooseBotReward, chooseHelp, decideBotMove, decideGrowth, decideLastUpgrade } from "./botLogic";
import { addToTally, createTally, snapshotEra } from "./gameStats";
import Finale from "./Finale";
import EndScreen from "./EndScreen";
import EraTrack from "./EraTrack";
import Workbench from "./Workbench";
import useItemDrag from "./useItemDrag";
import { eraPool } from "../data/inventions";
import { teamColor } from "../data/playerColors";
import { eraTokens } from "../data/tokenPool";
import { isEmoteKey } from "../data/emotes";
import InventorTile from "./InventorTile";
import BonusBlocksDialog from "./BonusBlocksDialog";
import CrumpledBlueprint from "./CrumpledBlueprint";
import WakeDialog from "./WakeDialog";
import GrowthDialog from "./GrowthDialog";
import MailBird from "./MailBird";
import HelpDialog from "./HelpDialog";
import ForgeDialog, { ForgeButton } from "./ForgeDialog";
import { FORGE_TIME, isForgeKey } from "./forge";
import HaltScreen from "./HaltScreen";
import TeamIntro from "./TeamIntro";
import { EMOTE_SOUNDS, SOUNDS, muteEffects, playEffect, playVoices, prepareEffect } from "../sounds";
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
import { seeded } from "../utilities/random";
import { onRemoteEmote, reportEra, reportFinished, sendAct, sendEmote, useOnline } from "../net/connection";

/* ---------- Dane tymczasowe (docelowo z backendu / stanu gry) ---------- */

// Rodzaje przedmiotów. Każdy wynalazek dostaje 2 żetony; ile których leży w danej erze: tokenPool.js
// type: do rozpoznawania przedmiotu w logice gry (np. przy użyciu)
// badge: krótki napis na żetonie
// points: żeton punktów zwycięstwa (liczy się, dopóki gracz go ma i nie odwróci)
const ITEMS = [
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
];

// Kolejność w tablicy = kolejność tur.
// Drużyny (po jednej na gracza) są wybrane w menu, w panelu tworzenia gry,
// a statystyki wynalazców pochodzą z modelu Inventor.
// bots: na których miejscach grają boty
// names: pseudonimy w grze sieciowej ("" = bez pseudonimu)
// groups: numery drużyn w trybie drużynowym albo null
// quick: szybka gra (tańsze zadania i kilka sekwencji od dowolnego numeru)
const createPlayers = (teams, bots, names, groups, quick) =>
  teams.map((team, i) => ({
    id: i + 1,
    name: names?.[i] || seatName(i, bots, names ? "" : getSettings().nickname),
    isBot: bots[i],
    color: teamColor(team.name),
    team: team.name,
    group: groups?.[i] ?? null,
    inventors: createInventors(team, i + 1, quick),
    equipment: [], // przedmioty: na start pusto
    inventions: [], // ukończone wynalazki (patenty)
    flexSequences: quick,
    doneQuests: [], // przeplatanka: oświeceni naukowcy, którzy przeszli już do kogoś innego
    forged: [], // kuźnia: wartości wykutych żetonów (tyle samo punktów)
    gifts: {}, // tryb drużynowy: ile żetonów wysłał w każdej erze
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

const EMOTE_PAUSE = 5000; // ms, zanim ten sam gracz wyśle następną emotkę
const REST_SHOW = 3000; // ms, jak długo trwa pobudka kosztem tury
const BLIND_SHOW = 3200; // ms, jak długo widać, co weszło do ukrytego wynalazku
const TIME_UP_SHOW = 2800; // ms, jak długo widać napis o końcu czasu
const TURN_FLASH = 1300; // ms, zabarwienie ekranu na początku tury (tyle co turn-flash w Game.css)
const GROWTH_TIME = 30; // s na ulepszenia po erze w szybkiej grze
const HELP_TIME = 25; // s na wybór żetonów za ostatnie miejsce
const HELP_BOT = 1200; // ms, zanim bot je wybierze
const GROWTH_BOT = 350; // ms, zanim bot wybierze te ulepszenia
const GROWTH_END = 900; // ms od ostatniego zatwierdzenia do następnej ery
// Ostatnie sekundy mojej tury: ile zostało → głośność tyknięcia
const TICK_VOLUMES = { 5: 0.25, 4: 0.35, 3: 0.48, 2: 0.64, 1: 0.8 };

/* ---------- Gra sieciowa ---------- */

const REMOTE_ACT = 450; // ms, zapowiedź ruchu innego gracza, zanim polecą jego klocki
const CATCH_UP_FROM = 3; // tyle zaległych ruchów to już nadrabianie
const CATCH_UP_ACT = 60; // ms na każdy krok przy nadrabianiu
const REMOTE_NOTICE = 2600; // ms, jak długo widać, co ktoś zrobił z żetonem
const IDLE_GRACE = 12000; // ms ponad limit, po których za nieobecnego decyduje prowadzący

// Ruchy możliwe tylko w swojej turze; do odpowiedzi serwera gracz nie zrobi następnego
const TURN_ACTS = new Set(["place", "bonus", "coffee", "rest", "end", "timeup"]);
const NO_ACTS = [];

// Na stole leżą tylko wynalazki z bieżącej ery, tyle, ile wynika z liczby graczy (boardSize)
// eureka: z ukrytymi wymaganiami i żetonami (secret w gameLogic)
const dealEra = (era, playerCount, quick, eureka) => {
  const size = boardSize(playerCount, quick);
  const board = dealBoard(eraPool(era), size, eraTokens(era, size).map(itemOf));
  return eureka ? board.map((invention) => ({ ...invention, secret: true })) : board;
};

const itemOf = (type) => ITEMS.find((item) => item.type === type);

// Wykuty żeton. Bez losowania: id z dwóch zużytych, więc w sieci u wszystkich takie samo
const forgedItem = (value, first, second) => ({
  ...itemOf(`upgrade-${value}`),
  id: `forged-${first?.id}-${second?.id}`,
  flipped: false,
  forged: true,
});

// Stół w tutorialu jest zawsze taki sam (tutorialSteps.jsx)
const layTutorialBoard = (rows, era) =>
  layBoard(
    rows.map(([name]) => eraPool(era).find((invention) => invention.name === name)),
    rows.flatMap(([, ...tokens]) => tokens.map(itemOf))
  );

// Ile kart leży w kolejnych rzędach stołu, żeby układ był równy przy każdej liczbie graczy
// (3–5 kart jest tylko w szybkiej grze)
const BOARD_ROWS = {
  3: [3], 4: [2, 2], 5: [3, 2],
  6: [2, 2, 2], 7: [2, 3, 2], 8: [3, 2, 3], 9: [3, 3, 3],
};

// Miejsce każdej karty na siatce 1–3 rzędów po 6 kolumn (karta zajmuje dwie):
// krótszy rząd stoi na środku. Przy dwóch kartach w rzędzie są one większe (po trzy kolumny).
const boardPlaces = (size) => {
  const span = size === 4 ? 3 : 2;
  return BOARD_ROWS[size].flatMap((inRow, row) =>
    Array.from({ length: inRow }, (_, i) => ({
      gridRow: row + 1,
      gridColumn: `${(6 - inRow * span) / 2 + 1 + i * span} / span ${span}`,
    }))
  );
};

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
const PASSING_SHOW = 4.4; // s, a razem z listą, od kogo są nowe zestawy naukowców
const DEAL_STEP = 0.24; // s między kolejnymi kartami
const DEAL_FALL = 0.6; // s jednego spadania
// Kolejna era: bez ognia, napis ERA zaraz po wyrzuceniu ostatniego wynalazku
const NEXT_ERA_AT = 0.2;
const dealTiming = (deal, cards) => {
  const eraAt = deal?.entrance ? ERA_AT : NEXT_ERA_AT;
  const eraShow = deal?.passed ? PASSING_SHOW : ERA_SHOW;
  const dealStart = eraAt + eraShow;
  return {
    eraAt,
    eraShow,
    dealStart,
    duration: (dealStart + cards * DEAL_STEP + DEAL_FALL + 1.1) * 1000,
  };
};
// Ile ms po wyrzuceniu ostatniego wynalazku ery zaczyna się następna
const NEXT_ERA_DELAY = 1700;
// Przed finałem dłużej, żeby ostatnie nagrody zdążyły dolecieć do graczy
const FINALE_DELAY = 3400;
// ms dłużej, gdy ktoś dostaje żetony za ostatnie miejsce, żeby zdążyć to przeczytać
const HELP_SHOW = 2600;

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
// (bez onOpen sama liczba)
function PointsPool({ player, onOpen }) {
  const { total } = getPoints(player);
  const label = t("Punkty zwycięstwa: {total}", { total });
  const content = (
    <>
      <span className="game-points__icon" aria-hidden="true" />
      {/* key: po zdobyciu punktów liczba podskakuje */}
      <span className="game-points__total" key={total}>
        {total}
      </span>
    </>
  );
  if (!onOpen) {
    return (
      <span className="game-points game-points--closed" data-points-pool={player.id} title={label}>
        {content}
      </span>
    );
  }
  return (
    <button
      type="button"
      className="game-points"
      data-points-pool={player.id}
      aria-label={`${label}. ${t("Pokaż, za co")}`}
      title={t("Punkty zwycięstwa: pokaż, za co")}
      onClick={() => onOpen(player.id)}
    >
      {content}
    </button>
  );
}

// leonardo: gracz ma znacznik Leonarda da Vinci (aniołek lata obok nazwy)
// team: drużyna gracza { number, points } albo null; mail: gracz z mojej drużyny,
// któremu mogę wysłać gołębiem żeton albo patent { left: ile żetonów jeszcze w tej erze }
function PlayerHeader({ player, team, mail = null, leonardo = false, onOpenPoints }) {
  const name = (
    <span
      className={`game-player__name ${textWidth(player.name) > 11 ? "game-player__name--long" : ""}`}
      title={player.name}
    >
      {player.name}
    </span>
  );
  return (
    <header className="game-player__header" style={{ "--player": player.color }}>
      <span className="game-player__dot" aria-hidden="true" />
      {team ? (
        <span className="game-player__who">
          {name}
          <span
            className="game-player__team"
            title={`${teamLabel(team.number)}. ${t("Punkty całej drużyny: {total}", { total: team.points })}`}
          >
            {teamLabel(team.number)}
            <span className="game-player__team-points">
              <span className="game-points__icon" aria-hidden="true" />
              {team.points}
            </span>
          </span>
        </span>
      ) : (
        name
      )}
      <PointsPool player={player} onOpen={onOpenPoints} />
      {mail && (
        <span
          className="game-player__mail"
          title={[
            t("Poczta gołębia: przeciągnij na ten panel żeton albo patent, a trafi do: {name}", { name: player.name }),
            t("Żetony do wysłania w tej erze: {count} z {total}", { count: mail.left, total: GIFTS_PER_ERA }),
          ].join(". ")}
        >
          <span className="game-player__mail-bird" data-mail-bird={player.id}>
            <MailBird label={t("Poczta gołębia")} />
          </span>
          <span className={`game-player__mail-left ${mail.left === 0 ? "game-player__mail-left--none" : ""}`}>
            {mail.left}
          </span>
        </span>
      )}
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

// Patent w ręce: do przeciągania (useItemDrag) ma id i rodzaj, jak żeton
const patentItem = (invention) => ({ id: invention.id, kind: "patent", invention });

// Zebrane patenty; kliknięcie otwiera podgląd, a w trybie drużynowym można je też wysyłać
function PatentCollection({
  inventions,
  onOpen,
  canDrag,
  onItemDragStart,
  draggingId,
  fresh = [],
  arriving = [],
  onSeen,
}) {
  const canSend = (invention) => Boolean(onItemDragStart && canDrag?.(patentItem(invention)));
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
              canSend(invention) && "game-collection__card--draggable",
              draggingId === invention.id && "game-token--dragging",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={t("Pokaż patent: {title}", { title: inventionTitle(invention) })}
            onClick={() => onOpen(invention)}
            onPointerDown={
              canSend(invention)
                ? (event) => onItemDragStart(patentItem(invention), event)
                : undefined
            }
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
  showItems = 0,
}) {
  const [tab, setTab] = useState("items"); // "items" | "patents"
  // showItems rośnie, gdy do przedmiotów coś trafia: zakładka sama się na nie przełącza
  const [shownItems, setShownItems] = useState(showItems);
  if (shownItems !== showItems) {
    setShownItems(showItems);
    setTab("items");
  }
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
        <PatentCollection inventions={player.inventions} onOpen={onOpenPatent} {...drag} {...loot} />
      )}
    </div>
  );
}

// Duży panel po prawej: człowiek, który ma turę (a w turze bota ten, kto grał ostatni)
// drag: { canDrag, onItemDragStart, draggingId, hover } do przeciągania żetonów na wynalazców
// loot: świeżo zdobyte nagrody; onWake: przycisk pobudki (null, gdy nie teraz)
// onPass: oddanie tury, tylko gdy nikt nie śpi i nikt nie może nic dołożyć (inaczej null)
// onEmote: otwiera koło emotek; emoteWait: ms przerwy po ostatniej emotce (0: można)
// slideIn: panel właśnie zmienił gracza, więc wsuwa się z boku
// onForge: otwiera kuźnię (undefined: gra jest bez niej); showItems: patrz EquipmentTabs
function MyPanel({
  player,
  team,
  leonardo,
  isActive,
  isPicking,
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
  emoteWait,
  slideIn,
  onForge,
  canForge,
  showItems,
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
        isPicking && "game-player--picking",
        slides && "game-me--slide",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ "--player": player.color }}
    >
      <PlayerHeader player={player} team={team} leonardo={leonardo} onOpenPoints={onOpenPoints} />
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
          showItems={showItems}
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

      <EmoteButton wait={emoteWait} onOpen={onEmote} />
      {onForge && <ForgeButton equipment={player.equipment} disabled={!canForge} onOpen={onForge} />}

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
// mail: gracz z mojej drużyny { state, left }; state "open": właśnie coś przeciągam,
// "ready": trzymam to nad jego kartą; left: patrz PlayerHeader
// covered: jego przedmioty i patenty są zabite dechami (Szemrany), więc nie widać też, za co ma punkty
function OpponentCard({
  player,
  covered,
  team,
  mail,
  isActive,
  isPicking,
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
      data-drop-mate={mail ? player.id : undefined}
      style={{ "--player": player.color }}
      className={[
        "game-panel",
        "game-opponent",
        isActive && "game-player--active",
        isPicking && "game-player--picking",
        isOpen && "game-opponent--open",
        mail && `game-opponent--mail-${mail.state}`,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* rozwinięta karta: Leonardo przenosi się pod portrety, bo w nagłówku nie ma miejsca */}
      <PlayerHeader
        player={player}
        team={team}
        mail={mail}
        leonardo={leonardo && !isOpen}
        onOpenPoints={covered ? undefined : onOpenPoints}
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
          {covered ? (
            <BoardedStash name={player.name} rows={4} />
          ) : (
            <EquipmentTabs player={player} compact onOpenPatent={onOpenPatent} />
          )}
        </div>
      )}
      <div className="game-opponent__footer">
        {!isOpen && (covered ? <BoardedStash name={player.name} rows={2} /> : <PlayerSummary player={player} />)}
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
// a potem wraca do tego, co wybrał gracz; revealId: ten gracz właśnie coś wykuł, więc też
// pickerId: kto teraz wybiera nagrodę (wtedy świeci jego karta, a nie tego, kto ma turę)
// teamOf(gracz): jego drużyna { number, points } albo null; mailOf(gracz), isCovered(gracz): patrz OpponentCard
function Opponents({
  label,
  players,
  isCovered,
  teamOf,
  mailOf,
  activePlayerId,
  pickerId,
  onOpenPatent,
  onOpenInventor,
  onOpenPoints,
  waking,
  leonardoId,
  upgrade,
  revealId,
}) {
  // Naraz rozwinięty jest najwyżej jeden gracz
  const [chosenId, setOpenId] = useState(null);
  const openId = upgrade?.playerId ?? revealId ?? chosenId;

  // Im więcej graczy, tym ciaśniejszy układ; rozwijanie go nie zmienia, więc nic nie skacze
  let density = "tight";
  if (players.length <= 3) density = "normal";
  if (players.length <= 2) density = "roomy";

  return (
    <aside
      className={[
        "game__side game-opponents",
        `game-opponents--${density}`,
        players.some((player) => player.group !== null) && "game-opponents--teams",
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
          covered={isCovered(player)}
          team={teamOf(player)}
          mail={mailOf(player)}
          isActive={!pickerId && player.id === activePlayerId}
          isPicking={player.id === pickerId}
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
  let { contribution } = move;
  if (move.type === "place") contribution = getContribution(invention, move.inventor.stats);
  // tego, co trafia do ukrytego wynalazku, inni nie widzą
  if (invention?.secret) contribution = undefined;
  return {
    key: `notice-${nextNotice++}`,
    turn,
    type: move.type,
    item: move.item,
    other: move.other,
    forged:
      move.type === "forge"
        ? forgedItem(getForgedValue(move.item, move.other), move.item, move.other)
        : undefined,
    inventor: inventor && inventorName(inventor.name),
    inventorId: inventor?.id,
    title: invention && inventionTitle(invention),
    contribution,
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
// quick: szybka gra (mało wynalazków, ulepszenia po erze, punkty za udziały)
// crafting: działa kuźnia ulepszeń (funkcja eksperymentalna)
// shady: Szemrany, przedmioty i patenty innych graczy są zabite dechami
// eureka: wymagania i żetony-nagrody wynalazków są ukryte, klocki wkłada się w ciemno
// shuffle: Przeplatanka, co erę zestawy naukowców przechodzą do innych graczy
// groups: tryb drużynowy, numer drużyny każdego gracza; null = każdy gra dla siebie
// Gdy ludzi jest kilku (hotseat), po lewej są wszyscy, a po prawej ten, kto ma turę.
// onReplay: jeszcze raz z tymi samymi ustawieniami (z ekranu końcowego),
// onExit: do menu głównego (z ekranu końcowego i z menu gry pod Esc)
// tutorial: scenariusz (tutorialSteps.jsx) albo undefined w zwykłej grze
// online: gra sieciowa { id, seed, first, seat, names, replay, elapsed }: seat to moje miejsce,
//   first to miejsce, które zaczyna, replay: wracam do trwającej gry (odtwarza się od początku
//   z listy ruchów, bez animacji), elapsed: ile ms już trwa; albo undefined. Wtedy każdy ruch idzie na serwer i dopiero gdy wróci z numerem,
//   wykonuje go każdy gracz u siebie, w tej samej kolejności (patrz applyAct i waits).
export default function Game({
  teams,
  bots,
  eras,
  botLevel,
  turnTime,
  quick = false,
  crafting = false,
  shady = false,
  eureka = false,
  shuffle = false,
  groups = null,
  tutorial,
  online,
  onReplay,
  onExit,
}) {
  const connection = useOnline();
  const acts = online ? connection.acts : NO_ACTS;
  // Boty i zegar nieobecnych prowadzi w sieci jeden gracz, wybrany przez serwer
  const isDriver = !online || (connection.status === "on" && Boolean(connection.room?.driver));
  // Ile ruchów z serwera już wykonałem
  const [cursor, setCursor] = useState(0);
  const caughtUp = cursor === acts.length;
  // Kto wrócił po przerwie, nadrabia zaległe ruchy w skrócie, bez animacji
  const [replaying, setReplaying] = useState(Boolean(online?.replay));
  const behind = replaying || acts.length - cursor > CATCH_UP_FROM;
  const catchUpStep = replaying ? 0 : CATCH_UP_ACT;
  // Ktoś wyszedł z gry i czekamy na niego albo głosujemy; bez połączenia też wszystko stoi
  const halt = online ? connection.room?.halt : null;
  const offline = Boolean(online) && !connection.synced;
  // Wysłane, a jeszcze niepotwierdzone: tura, w której to było, użyte żetony i wybór nagrody
  const [sentTurn, setSentTurn] = useState(null);
  const [sentItems, setSentItems] = useState([]);
  const [sentPick, setSentPick] = useState(null);
  const [foldedRewards, setFoldedRewards] = useState(null); // id wynalazku, którego okno nagród zwinąłem

  const [players, setPlayers] = useState(() =>
    createPlayers(teams, bots, online?.names, groups, quick)
  );
  // punkty na starcie, dla wykresu w podsumowaniu
  const [startPoints] = useState(() =>
    Object.fromEntries(players.map((player) => [player.id, getPoints(player).total]))
  );
  const [currentIndex, setCurrentIndex] = useState(online?.first ?? 0);
  const [clock] = useState(() => {
    const created = createGameClock();
    if (online?.elapsed) created.match.set(online.elapsed);
    return created;
  });
  // Losowanie raz, przy wejściu do gry. Ukończony wynalazek zostawia puste pole (null).
  // W sieci losuje ziarno, więc wszyscy mają te same karty i żetony.
  const dealNext = (next) =>
    online
      ? seeded(`${online.seed}:${next}`, () => dealEra(next, teams.length, quick, eureka))
      : dealEra(next, teams.length, quick, eureka);
  const [era, setEra] = useState(eras[0]);
  const [board, setBoard] = useState(() =>
    tutorial ? layTutorialBoard(tutorial.board, eras[0]) : dealNext(eras[0])
  );
  // Krok tutorialu; lesson: jego zasady (co wolno, czy gra bot, czy płynie czas)
  const [tutorialStep, setTutorialStep] = useState(0);
  const lesson = tutorial?.steps[tutorialStep];
  // Menu gry (Esc): dopóki jest otwarte, czas i boty stoją (halted). W sieci menu
  // nikogo nie zatrzymuje, za to gra stoi u wszystkich, gdy czeka na nieobecnego.
  const [paused, setPaused] = useState(false);
  const halted = online ? Boolean(halt) || offline : paused;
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
  const [emotedIds, setEmotedIds] = useState([]); // kto po emotce czeka na następną
  const closeEmoteWheel = useCallback(() => setEmoteWheel(false), []);
  // Kuźnia: czy okno jest otwarte i ile razy coś z niej trafiło do mojego ekwipunku
  const [forgeOpen, setForgeOpen] = useState(false);
  const closeForge = useCallback(() => setForgeOpen(false), []);
  const [forgedCount, setForgedCount] = useState(0);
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
  // Rozkładanie wynalazków (animacja): { key, entrance, passed } albo null, gdy karty już leżą.
  // passed: w Przeplatance lista [{ from, to }], do kogo przeszły zestawy naukowców
  // entrance: początek gry (panele wychodzą z ognia); inaczej nowa era (sam napis i karty)
  const [deal, setDeal] = useState({ key: 0, entrance: true });
  const dealing = deal !== null;
  // liczba pól na stole (także już pustych) nie zmienia się przez całą erę
  const places = boardPlaces(board.length);
  const timing = dealTiming(deal, board.length);
  useEffect(() => {
    if (showIntro || !deal) return undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setDeal(null), reduced || replaying ? 0 : timing.duration);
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
    if (showIntro || !deal || replaying || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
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
    let passed;
    if (shuffle) {
      const draw = () => drawPassing(players.length);
      const sources = online ? seeded(`${online.seed}:shuffle:${next}`, draw) : draw();
      setPlayers((current) => passInventors(current, sources));
      passed = players.map((to, i) => ({ from: players[sources[i]], to }));
    }
    setEraEnding(false);
    setEra(next);
    setBoard(dealNext(next));
    setDeal({ key: Date.now(), entrance: false, passed });
  };

  // Dogrywka po ostatniej erze, przed podliczeniem: null albo miejsca (indeksy) ludzi,
  // którzy mają jeszcze swój czas na żetony; pierwszy z nich właśnie go wykorzystuje
  // (w sieci wszyscy naraz, każdy u siebie)
  const [lastCall, setLastCall] = useState(null);
  const [callEnded, setCallEnded] = useState(false); // w sieci: boty skończyły dogrywkę
  const [callSent, setCallSent] = useState(false); // w sieci: moje "Gotowe" jest wysłane
  const openLastCall = (seats) => {
    clock.turn.reset();
    setLastCall(seats);
    if (seats.length > 0 && !online) setCurrentIndex(seats[0]);
  };

  // Szybka gra, ulepszenia po erze: null albo miejsca (indeksy) graczy, którzy jeszcze ich nie
  // zatwierdzili. W sieci wybierają wszyscy naraz, przy jednym ekranie kolejni ludzie po sobie.
  const [growth, setGrowth] = useState(null);
  const [grownEra, setGrownEra] = useState(null); // ostatnia era, po której ulepszenia już były
  const [growthPicks, setGrowthPicks] = useState([]); // co zaznaczam w oknie
  const [growthSent, setGrowthSent] = useState(null); // w sieci: era, po której już zatwierdziłem

  // Era się skończyła: w szybkiej grze najpierw ulepszenia, potem zapis statystyk i kolejna era,
  // a po ostatniej dogrywka
  const [eraOver, setEraOver] = useState(false);
  // Żetony dla ostatniego gracza albo przegrywającej drużyny, widoczne na pasku nad stołem
  const [help, setHelp] = useState(null);
  // Zwykła gra: miejsca (indeksy) ostatnich graczy. lastPlaces: znane od końca ery,
  // helpers: null albo ci, którzy jeszcze wybierają swoje żetony
  const [lastPlaces, setLastPlaces] = useState([]);
  const [helpers, setHelpers] = useState(null);
  const [helpedEra, setHelpedEra] = useState(null); // ostatnia era, po której wybór już był
  const [helpPicks, setHelpPicks] = useState([]); // co zaznaczam w oknie
  const [helpSent, setHelpSent] = useState(null); // w sieci: era, po której już wybrałem
  // Tryb drużynowy: po jednym losowym żetonie; w sieci losuje ziarno gry
  const drawTeamHelp = ({ ids, group }) => {
    const next = eras[eras.indexOf(era) + 1];
    const draw = () =>
      drawRandom(eraTokens(next, boardSize(players.length, quick)), ids.length).map((type) =>
        newToken(itemOf(type))
      );
    const items = online ? seeded(`${online.seed}:help:${next}`, draw) : draw();
    return { group, gifts: ids.map((playerId, i) => ({ playerId, items: [items[i]] })) };
  };
  const saveRound = () => setRounds([...rounds, snapshotEra(era, players, tally)]);
  const leaveEra = () => {
    const next = eras[eras.indexOf(era) + 1];
    if (next !== undefined) {
      saveRound();
      startNextEra(next);
      return;
    }
    // kto nie ma żetonów, nie ma czego ulepszać (ale może coś dostać albo oddać w drużynie)
    openLastCall(
      players.flatMap((player, seat) =>
        !player.isBot &&
        (online || player.equipment.length > 0 || players.some((other) => isMate(player, other)))
          ? [seat]
          : []
      )
    );
  };
  const closeEra = useEffectEvent(() => {
    setEraOver(false);
    setHelp(null);
    if (lastPlaces.length > 0) {
      closeWindows();
      setHelpPicks([]);
      setHelpers(lastPlaces);
      setLastPlaces([]);
      return;
    }
    if (!quick) {
      leaveEra();
      return;
    }
    closeWindows();
    setGrowthPicks([]);
    setGrowth(players.map((_, seat) => seat));
  });
  const closeGrowth = useEffectEvent(() => {
    setGrowth(null);
    setGrownEra(era);
    leaveEra();
  });
  // Wszyscy ostatni wybrali: chwila, żeby było widać co, i następna era
  const closeHelp = useEffectEvent(() => {
    setHelpers(null);
    setHelpedEra(era);
    setHelp(null);
    leaveEra();
  });
  const helpOver = helpers?.length === 0;
  useEffect(() => {
    if (!helpOver) return undefined;
    const timer = setTimeout(closeHelp, replaying ? 0 : HELP_SHOW);
    return () => clearTimeout(timer);
  }, [helpOver, replaying]);
  const growthOver = growth?.length === 0;
  useEffect(() => {
    if (!growthOver) return undefined;
    const timer = setTimeout(closeGrowth, replaying ? 0 : GROWTH_END);
    return () => clearTimeout(timer);
  }, [growthOver, replaying]);
  useEffect(() => {
    if (!eraOver) return undefined;
    const timer = setTimeout(closeEra, 0);
    return () => clearTimeout(timer);
  }, [eraOver]);

  // Muzyka: cisza, dopóki pierwsze karty nie leżą na stole, potem playlista tej gry.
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

  // Fanfary grają same, a na ekranie końcowym wraca playlista
  const quietMusic = useCallback(() => music.fadeOut(), [music]);
  const showEndScreen = useCallback(() => {
    setFinale("end");
    music.stop();
    music.start();
    music.openPlaylist();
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
  const hotseat = !online && players.filter((player) => !player.isBot).length > 1;
  // Kto jest w dużym panelu po prawej w danej turze: człowiek, który ją ma,
  // a w turze bota ostatni człowiek przed nim
  // (w sieci zawsze ja)
  const panelIdAt = (turnIndex) => {
    if (online) return players[online.seat].id;
    let index = turnIndex;
    while (players[index].isBot) index = (index - 1 + players.length) % players.length;
    return players[index].id;
  };
  const myId = panelIdAt(currentIndex);
  const sent = sentTurn === turnNumber;
  const isMyTurn = activePlayerId === myId && restingId === null && !sent;
  // Czy tym graczem gra ktoś przy tym ekranie
  const isMine = (playerId) => (online ? playerId === myId : isHuman(playerId));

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

  // Tryb drużynowy: drużyna gracza z sumą jej punktów
  const teamOf = ({ group }) =>
    group === null ? null : { number: group, points: teamPoints(players, group) };
  const hasMates = players.some((player) => isMate(me, player));
  // Szemrany: czyje rzeczy są przede mną zabite dechami
  const hidesStash = (player) => shady && player.id !== myId && !isMate(me, player);

  // Eureka, moje notatki na kartach: { [id gracza]: { [id wynalazku]: patrz notes.js } }
  const [notes, setNotes] = useState(() => loadNotes(online?.id));
  const myNotes = notes[myId] ?? {};
  const changeNote = (inventionId, stat, index, markId) => {
    const next = {
      ...notes,
      [myId]: { ...myNotes, [inventionId]: toggleNote(myNotes[inventionId], stat, index, markId) },
    };
    setNotes(next);
    if (online) saveNotes(online.id, next);
  };
  // Co weszło z tego, co właśnie włożyłem w ciemno: { title, contribution, lost }
  const [blindResult, setBlindResult] = useState(null);
  useEffect(() => {
    if (!blindResult) return undefined;
    const timer = setTimeout(() => setBlindResult(null), BLIND_SHOW);
    return () => clearTimeout(timer);
  }, [blindResult]);
  const showBlindResult = (player, invention, stats) => {
    if (!invention.secret || !isMine(player.id) || replaying) return;
    const contribution = getContribution(invention, stats);
    setBlindResult({
      title: inventionTitle(invention),
      color: player.color,
      contribution,
      lost: contributionSize(stats) - contributionSize(contribution),
    });
  };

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
  const restTime = useRef(REST_SHOW);
  useEffect(() => {
    restTime.current = behind ? catchUpStep : REST_SHOW;
  });
  useEffect(() => {
    if (restingId === null) return undefined;
    const wake = setTimeout(wakeResting, restTime.current * 0.37);
    const done = setTimeout(finishRest, restTime.current);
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
    // cała emotka (z podskokiem i poświatą) mieści się na ekranie, nawet gdy panel z niego wystaje
    const size = Math.min(168, Math.max(110, Math.min(innerWidth, innerHeight) * 0.17)); // jak w Emotes.css
    const margin = size * 0.6 + 14;
    const inside = (value, length) => Math.max(margin, Math.min(length - margin, value));
    const shown = {
      id: uniqueEffectId(),
      playerId: player.id,
      name: player.name,
      color: player.color,
      emote,
      side: mine ? "right" : "left",
      x: inside(mine ? rect.left - 76 : rect.right + 72, innerWidth),
      y: inside(rect.top + (mine ? 90 : Math.min(98, rect.height / 2)), innerHeight),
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
    if (tutorial || !isDriver || replaying) return;
    const emote = chooseBotEmote({
      reason,
      player,
      players,
      turn: turnNumber,
      lastTurn: botEmoteTurns.current[player.id],
    });
    if (!emote) return;
    botEmoteTurns.current[player.id] = turnNumber;
    setTimeout(() => {
      showEmote(player, emote);
      if (online) sendEmote(player.id - 1, emote);
    }, delay);
  };

  // Emotki pozostałych graczy z sieci
  const showRemoteEmote = useEffectEvent(({ seat, emote }) => {
    if (players[seat] && EMOTE_SOUNDS[emote] && !finale && !replaying) showEmote(players[seat], emote);
  });
  const isOnline = Boolean(online);
  useEffect(() => (isOnline ? onRemoteEmote((data) => showRemoteEmote(data)) : undefined), [isOnline]);

  /* ---------- Efekty i odrzucone ---------- */

  const addEffect = (effect) => {
    const added = { ...effect, id: uniqueEffectId() };
    if (!replaying) {
      setEffects((current) => [...current, added]);
      return;
    }
    // przy odtwarzaniu nic nie leci: zostaje sam skutek
    if (added.arrivingId) setArriving((current) => current.filter((id) => id !== added.arrivingId));
    if (added.entry) addDiscard(added);
  };
  const addDiscard = ({ entry, id }) =>
    setDiscard((current) => [{ ...entry, id }, ...current].slice(0, DISCARD_SLOTS));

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

  // Gołąb odłożył przesyłkę, ale jeszcze odlatuje
  const landEffect = useCallback(({ arrivingId }) => {
    if (!arrivingId) return;
    setArriving((current) => current.filter((id) => id !== arrivingId));
    setFresh((current) => [...current, arrivingId]);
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
    // w sieci mogę akurat coś oglądać, a wybuch i nagrody widzą wszyscy
    if (online) closeWindows();
    setLeonardoId(finisherId);
    count(finisherId, "finished");
    if (!behind) setBurst({ invention: done, player, inventor });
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

    if (!isInventionComplete(invention)) showBlindResult(players[currentIndex], before, inventor.stats);
    if (isInventionComplete(invention)) completeInvention(invention, activePlayerId, true);
    // po klockach bota (i gracza z sieci) chwila przerwy, żeby było widać, co się zmieniło
    else if (!isMine(activePlayerId)) setTurnGap(true);
    else endTurn();
  };

  // Żeton punktów leci ze środka ekranu do puli gracza
  const flyPoints = (playerId, points, delay, index = 0.5) =>
    addEffect({
      type: "loot",
      reward: { type: "points", points },
      color: colorOf(playerId),
      index, // 0.5 = na środku
      delay,
      target: `[data-points-pool="${playerId}"]`,
    });

  // Gdy wszyscy wybrali: nagrody do graczy, wynalazek znika z planszy.
  // Niewybrane nagrody są mięte i lecą do odrzuconych.
  // Tura gracza, który ukończył wynalazek, kończy się (chyba że zrobiły to klocki z żetonu).
  const finishRound = (round) => {
    // Na stole został jeden wynalazek (albo żaden): koniec ery
    const left = board.filter((invention) => invention && invention.id !== round.invention.id);
    // Liczone przy ostatnim wyborze nagrody, więc w sieci u wszystkich z tego samego stanu
    const needy =
      left.length <= 1 && era !== eras.at(-1) && !tutorial
        ? getHelp(giveRewards(players, round), quick)
        : null;
    const helped = needy && needy.group !== null ? drawTeamHelp(needy) : null;
    if (needy && !helped) setLastPlaces(needy.ids.map((id) => players.findIndex((player) => player.id === id)));
    setPlayers((current) => giveItems(giveRewards(current, round), helped?.gifts ?? []));
    setBoard((current) => removeFromBoard(current, round.invention.id));
    setRewardRound(null);
    // bot, który ukończył wynalazek (ma teraz Leonarda), czasem się cieszy
    const finisher = players.find((player) => player.id === leonardoId);
    if (finisher?.isBot) botEmotes(finisher, "finished", BOT_EMOTE_DELAY);
    // wybrane nagrody lecą do ekwipunków: przedmioty do przedmiotów, wynalazek do patentów
    const won = round.rewards.filter((reward) => round.picks[reward.id] !== undefined);
    // Nagrody każdego człowieka są nowe, dopóki ich nie obejrzy w swojej turze
    const mine = won
      .filter((reward) => isMine(round.picks[reward.id]))
      .map((reward) => rewardId(reward));
    setArriving((current) => [...current, ...mine]);
    // moja nagroda wyskakuje na środku ekranu: dźwięk zdobycia (raz, przy pierwszej mojej)
    const firstMine = won.findIndex((reward) => isMine(round.picks[reward.id]));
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
        arrivingId: isMine(ownerId) ? rewardId(reward) : undefined,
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
    // Ostatni wynalazek idzie do śmietnika, a po chwili zaczyna się następna era
    if (left.length <= 1) {
      setEraEnding(true);
      const discardAt = replaying ? 0 : won.length * 220 + leftoverRewards(round).length * 450 + 300;
      const pause = (era === eras.at(-1) ? FINALE_DELAY : NEXT_ERA_DELAY) + (helped ? HELP_SHOW : 0);
      if (helped) showHelp(helped, panelId, discardAt);
      left.forEach((invention) => {
        setTimeout(() => setBoard((current) => removeFromBoard(current, invention.id)), discardAt);
        crumpleToDiscard({ kind: "invention", invention }, discardAt);
      });
      setTimeout(() => setEraOver(true), replaying ? 0 : discardAt + pause);
    }
    // po ostatnim wynalazku ostatniej ery nikt już nie zaczyna tury
    const gameEnds = left.length <= 1 && era === eras.at(-1);
    if (turnEnds && !gameEnds) endTurn();
  };

  // Pomoc po erze: komunikat nad stołem, a żetony lecą do ekwipunków
  function showHelp({ group, gifts }, panelId, delay) {
    const ownerOf = (id) => players.find((player) => player.id === id);
    if (!replaying) {
      setHelp({
        player: ownerOf(gifts[0].playerId),
        notice: {
          key: `help-${era}-${gifts[0].playerId}`,
          type: "help",
          group,
          gifts: gifts.map(({ playerId, items }) => {
            const { name, color } = ownerOf(playerId);
            return { name, color, items };
          }),
        },
      });
    }
    const flights = gifts.flatMap(({ playerId, items }) => items.map((item) => ({ playerId, item })));
    const mine = flights.filter(({ playerId }) => isMine(playerId)).map(({ item }) => item.id);
    setArriving((current) => [...current, ...mine]);
    if (mine.length > 0) setTimeout(() => playEffect(SOUNDS.itemGet), delay);
    flights.forEach(({ playerId, item }, i) =>
      addEffect({
        type: "loot",
        reward: { type: "item", item },
        color: colorOf(playerId),
        index: i - flights.length / 2 + 1, // równo po obu stronach środka
        delay: delay + i * 220,
        target: `[data-loot-target="${playerId === panelId ? "me-items" : `player-${playerId}`}"]`,
        arrivingId: isMine(playerId) ? item.id : undefined,
      })
    );
  }

  const updateRound = (round) => {
    if (isRoundFinished(round)) finishRound(giveTeamBonus(round, players));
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
    act({ type: "coffee", itemId: item.id }, point);
  };

  const someAsleep = me.inventors.some((inventor) => inventor.asleep);
  const myCoffee = coffeeOf(me);

  // Pobudka kosztem tury: baner, wszyscy wstają, tura przechodzi dalej
  const restNow = () => {
    setWakeOffer(null);
    act({ type: "rest" });
  };

  // Dwa dowolne klocki: dokładane bez końca tury
  const placeBonusBlocks = (player, inventionId, item, contribution) => {
    const nextBoard = placeBlocks(board, inventionId, player.id, contribution);
    const invention = nextBoard.find((entry) => entry?.id === inventionId);
    setBoard(nextBoard);
    setBonus(null);
    const before = board.find((entry) => entry?.id === inventionId);
    count(player.id, "blocks", contributionSize(getContribution(before, contribution)));
    spendPlayerItem(player, item);
    if (isInventionComplete(invention)) completeInvention(invention, player.id, false);
    else showBlindResult(player, before, contribution);
  };

  // Czy żeton można złapać: każdy z działaniem. Kawa i klocki poza moją turą
  // dają się podnieść, ale nigdzie ich nie przyjmie (podpowiedź mówi dlaczego).
  // W sieci żeton w drodze na serwer czeka, a po "Gotowe" w dogrywce już się ich nie używa.
  // W trybie drużynowym każdy żeton i patent można też wysłać komuś z drużyny.
  // Żetonów można wysłać tylko kilka w erze (GIFTS_PER_ERA); następny też da się podnieść,
  // ale gołąb go nie weźmie.
  const myGifts = giftsLeft(me, era);
  const canSend = (item) => hasMates && (item.kind === "patent" || myGifts > 0);
  const canDragItem = (item) =>
    !rewardRound &&
    (hasMates || (item.kind !== "patent" && getItemAction(item) !== null)) &&
    !sentItems.includes(item.id) &&
    !(online && (finale || (lastCall && lastSeat === null)));

  // Nad czym jest przeciągany żeton i czy go tam przyjmie (ready).
  // reason: krótka podpowiedź pod żetonem, gdy nie przyjmie
  const findDropTarget = (item, x, y) => {
    const element = document.elementFromPoint(x, y);
    const mate = element?.closest("[data-drop-mate]");
    if (mate) {
      const ready = canSend(item);
      return {
        kind: "gift",
        playerId: Number(mate.dataset.dropMate),
        ready,
        reason: ready ? undefined : t("W tej erze nie wyślesz już żetonu"),
      };
    }
    if (item.kind === "patent" || getItemAction(item) === null) return null;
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
    (
      document.querySelector(`[data-loot-target="player-${player.id}"]`) ??
      document.querySelector(".game-me") ??
      document.body
    ).getBoundingClientRect();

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
    // żeton ponad limit: gołąb się denerwuje, a żeton wraca do ekwipunku
    if (hover.kind === "gift" && !hover.ready && !effects.some(({ type }) => type === "angry")) {
      playEffect(EMOTE_SOUNDS.angry);
      addEffect({ type: "angry", perch: `[data-mail-bird="${hover.playerId}"]` });
    }
    if (!hover.ready) return false;

    if (hover.kind === "upgrade") {
      const tile = document.querySelector(`[data-drop-inventor="${hover.inventorId}"]`);
      const statKey = STAT_KEYS[hover.target];
      const stat = tile.querySelector(`.stat[data-stat="${statKey}"]`);
      act(
        { type: "upgrade", itemId: item.id, inventorId: hover.inventorId, statIndex: hover.target },
        {
          tileRect: tile.getBoundingClientRect(),
          statRect: stat.getBoundingClientRect(),
          from: point,
        }
      );
      return true;
    }

    if (hover.kind === "coffee") {
      act({ type: "coffee", itemId: item.id }, point);
      return true;
    }

    if (hover.kind === "gift") {
      const to = players.findIndex((player) => player.id === hover.playerId);
      act({ type: "gift", to, era, ...(item.kind === "patent" ? { inventionId: item.id } : { itemId: item.id }) });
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
  // Zwinięte okno nagród nie zasłania stołu. Gdy wybieram ja, otwiera się samo
  const currentPickerId = rewardRound && getCurrentPicker(rewardRound);
  const canPickReward =
    Boolean(currentPickerId) && isMine(currentPickerId) && isHuman(currentPickerId) &&
    sentPick !== rewardRound.invention.id;
  const rewardsFolded =
    rewardRound !== null && foldedRewards === rewardRound.invention.id && !canPickReward;

  const windowOpen = Boolean(
    (online && halted) ||
      preview ||
      previewOwner ||
      pointsOwner ||
      openInventionId ||
      burst ||
      dealing ||
      bonus ||
      wakeOffer ||
      emoteWheel ||
      forgeOpen ||
      growth ||
      helpers ||
      finale ||
      paused ||
      restingId !== null
  );
  const isBlocked = windowOpen || rewardRound !== null;
  const isCovered = windowOpen || (rewardRound !== null && !rewardsFolded);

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
      forgeOpen ||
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
  useEffect(() => {
    if (!gameRef.current) return;
    for (const element of gameRef.current.children) {
      element.inert = paused
        ? !element.hasAttribute("data-pause")
        : isCovered && !element.hasAttribute("data-overlay");
    }
  }, [isCovered, paused, showIntro, replaying]);

  // Koło emotek: także poza swoją turą, gdy nic innego nie jest otwarte. Klawisz E.
  const emoteWait = emotedIds.includes(myId) ? EMOTE_PAUSE : 0;
  const pickEmote = (emote) => {
    setEmoteWheel(false);
    showEmote(me, emote);
    if (online) sendEmote(online.seat, emote);
    setEmotedIds((current) => [...current, myId]);
    setTimeout(() => setEmotedIds((current) => current.filter((id) => id !== myId)), EMOTE_PAUSE);
  };
  const canEmote = !emoteWait && !isBlocked && !dragging && (!lesson || Boolean(lesson.emote));
  useEffect(() => {
    if (!canEmote) return undefined;
    const onKey = (event) => {
      if (isEmoteKey(event)) setEmoteWheel(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canEmote]);

  // Kuźnia: tak samo, także poza swoją turą. Klawisz C.
  const canForge =
    crafting && !tutorial && !isBlocked && !dragging && !(online && callSent);
  useEffect(() => {
    if (!canForge) return undefined;
    const onKey = (event) => {
      if (isForgeKey(event)) setForgeOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canForge]);

  /* ---------- Czas ---------- */
  // Czas meczu: od wejścia do gry do finału
  const matchOn = !showIntro && finale === null && !halted;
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
    if (!turnGap || (halted && !isOnline)) return undefined;
    const timer = setTimeout(endGap, behind ? catchUpStep : AFTER_BOT);
    return () => clearTimeout(timer);
  }, [turnGap, halted, isOnline, behind, catchUpStep]);

  // Komu właśnie skończył się czas (napis na chwilę): { name, color, sleeper }
  // sleeper: wynalazca, który przez to zasnął (null, gdy wszyscy już spali)
  const [timeUp, setTimeUp] = useState(null);
  useEffect(() => {
    if (!timeUp) return undefined;
    const timer = setTimeout(() => setTimeUp(null), TIME_UP_SHOW);
    return () => clearTimeout(timer);
  }, [timeUp]);

  // Gracz może coś zrobić: nie podczas rozdawania kart, wybuchu, nagród, pobudki i napisów.
  // Okna, które gracz sam otwiera, tury nie zatrzymują.
  const turnOpen =
    matchOn &&
    !dealing &&
    !placing &&
    !turnGap &&
    !burst &&
    !rewardRound &&
    !tableClosed &&
    !timeUp &&
    !sent &&
    restingId === null;

  // Początek tury: ekran na chwilę zabarwia się kolorem gracza, a dopiero potem rusza czas.
  // flashedTurn: ostatnia tura, która ma to już za sobą
  const [flashedTurn, setFlashedTurn] = useState(-1);
  const turnFlash = turnOpen && !behind && flashedTurn !== turnNumber;
  const rungTurn = useRef(-1); // dzwonek gra raz na turę, także po menu gry w trakcie zabarwienia
  const ringTurn = useEffectEvent(() => {
    if (!isMine(activePlayerId) || rungTurn.current === turnNumber) return;
    rungTurn.current = turnNumber;
    playEffect(SOUNDS.yourTurn);
  });
  useEffect(() => {
    if (!turnFlash) return undefined;
    ringTurn();
    const timer = setTimeout(() => setFlashedTurn(turnNumber), TURN_FLASH);
    return () => clearTimeout(timer);
  }, [turnFlash, turnNumber]);

  // Propozycja pobudki (patrz isStuck) czeka, aż zejdzie zabarwienie
  const shouldOffer = !tutorial && isStuck && !turnFlash && !isBlocked && !dragging && offeredTurn !== turnNumber;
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

  const turnRunning =
    turnOpen && flashedTurn === turnNumber && (!lesson || lesson.clock !== undefined);

  // Koniec czasu: tura przepada, a wszystko, co gracz miał otwarte, się zamyka
  const closeWindows = () => {
    cancelDrag();
    setOpenInventionId(null);
    setBonus(null);
    setWakeOffer(null);
    setEmoteWheel(false);
    setForgeOpen(false);
    setPreview(null);
    setInventorPreviewId(null);
    setPointsOwnerId(null);
  };
  const loseTurn = useEffectEvent(() => act({ type: "timeup", seat: currentIndex }));
  // Bota nie trzeba pilnować: sam się spieszy (hurry w planBotMove).
  // W sieci każdy pilnuje swojego czasu, a prowadzący tylko tych, którzy przestali odpowiadać.
  let limitMs = turnTime && !players[currentIndex].isBot ? turnTime * 1000 : null;
  if (limitMs && !isMine(activePlayerId)) limitMs = isDriver ? limitMs + IDLE_GRACE : null;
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
  // Przez ostatnie sekundy mojej tury zegar tyka coraz głośniej
  const ticking = turnRunning && limitMs !== null && isMine(activePlayerId);
  useEffect(() => {
    if (!ticking) return undefined;
    const elapsed = clock.turn.read();
    const timers = Object.entries(TICK_VOLUMES).flatMap(([left, volume]) => {
      const wait = limitMs - left * 1000 - elapsed;
      return wait >= 0 ? [setTimeout(() => playEffect(SOUNDS.tick, { volume }), wait)] : [];
    });
    return () => timers.forEach(clearTimeout);
  }, [ticking, turnNumber, limitMs, clock]);

  /* ---------- Boty ---------- */

  // Bot najpierw zapowiada ruch (botMove: podświetlenie i powiadomienie nad stołem),
  // a po chwili go wykonuje. Po żetonie myśli dalej, aż zakończy turę.
  const [botMove, setBotMove] = useState(null);
  const [botNotice, setBotNotice] = useState(null); // ostatnia zapowiedź, patrz noticeOf
  const [botFlight, setBotFlight] = useState(null); // ruch, którego klocki właśnie lecą na stół
  const botWait = useRef(TURN_GAP); // ms do następnej decyzji bota
  const heldSince = useRef(new Map()); // id żetonu → tura, w której bot pierwszy raz go miał
  const [botStep, setBotStep] = useState(0); // rośnie po każdym ruchu, który nie kończy tury
  const activePlayer = players[currentIndex];
  // To, co zatrzymuje grę u wszystkich; moje otwarte okna w sieci nikogo nie zatrzymują
  const tableBusy = Boolean(rewardRound || burst || dealing || finale || restingId !== null);
  // W sieci tak samo (zapowiedź, lot klocków) widać ruchy pozostałych ludzi
  const botCanMove =
    (!lesson || Boolean(lesson.bot)) &&
    (activePlayer.isBot || botMove !== null) &&
    !showIntro && !(online ? tableBusy : isBlocked || dragging) && !tableClosed && !timeUp &&
    !botFlight && !turnGap;
  // Nowy ruch bota wymyśla tylko prowadzący, gdy zna już wszystkie poprzednie
  const botCanPlan = botCanMove && botMove === null && isDriver && caughtUp && !halted;
  const announce = (move) => {
    botWait.current = TURN_GAP;
    setBotMove(move);
    setBotNotice(noticeOf(move, activePlayer, board, turnNumber));
  };

  // tura, na której początku bot już się zastanowił, czy pokazać emotkę
  const moodTurn = useRef(null);
  // w sieci: ruch już wysłany (tura i krok), żeby nie wysłać go drugi raz
  const plannedStep = useRef(null);
  const planBotMove = useEffectEvent(() => {
    if (online) {
      const step = `${turnNumber}-${botStep}`;
      if (plannedStep.current === step) return;
      plannedStep.current = step;
    }
    if (tutorial) {
      const [seat, inventionId] = tutorial.botMoves[turnNumber];
      announce({ type: "place", inventionId, inventor: activePlayer.inventors[seat] });
      return;
    }
    if (moodTurn.current !== turnNumber) {
      moodTurn.current = turnNumber;
      botEmotes(activePlayer, "turn");
    }
    // żetony, których bot nie użył przez kilka swoich tur, może oddać komuś z drużyny
    activePlayer.equipment.forEach(({ id }) => {
      if (!heldSince.current.has(id)) heldSince.current.set(id, turnNumber);
    });
    const idle = activePlayer.equipment
      .map(({ id }) => id)
      .filter((id) => turnNumber - heldSince.current.get(id) >= GIFT_AFTER * players.length);
    const move = decideBotMove({
      crafting,
      era,
      idle,
      player: activePlayer,
      players,
      board,
      eraInventions: eraPool(era),
      level: botLevel,
      // zostało czasu najwyżej na ten ruch i jeszcze jeden
      hurry: Boolean(
        turnTime && clock.turn.read() > turnTime * 1000 - (2 * BOT_ACT + BOT_UPGRADE_SHOW + TURN_GAP)
      ),
    });
    if (online) sendBotMove(currentIndex, move);
    else if (move.type === "gift") {
      act({ type: "gift", seat: currentIndex, to: seatOf(move.toId), era, itemId: move.item.id });
    } else announce(move);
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
    if (move.type === "upgrade" || move.type === "forge") botWait.current = BOT_UPGRADE_SHOW;
    else if (move.type === "flip" || move.type === "coffee") botWait.current = BOT_THINK;
    const rect = panelRect(activePlayer);
    const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };

    if (move.type === "upgrade") {
      applyUpgrade(activePlayer, move.item, move.inventorId, move.statIndex);
    } else if (move.type === "flip") {
      setPlayers((current) => flipItem(current, activePlayer.id, move.item.id));
    } else if (move.type === "forge") {
      forgeTokens(activePlayer, move.item, move.other);
    } else if (move.type === "coffee") {
      drinkCoffee(activePlayer, move.item, center);
    } else if (move.type === "rest") {
      setResting({
        id: activePlayer.id,
        reason: allAsleep(activePlayer) ? "all" : "voluntary",
      });
    } else endTurn();
  });
  // jak długo widać zapowiedź; kto został w tyle za innymi, ogląda ją krócej
  let showFor = activePlayer.isBot ? BOT_ACT : REMOTE_ACT;
  if (behind) showFor = catchUpStep;
  useEffect(() => {
    if (!botCanMove || !botMove) return undefined;
    const timer = setTimeout(runBotMove, showFor);
    return () => clearTimeout(timer);
  }, [botCanMove, botMove, showFor]);
  useEffect(() => {
    if (!botCanPlan) return undefined;
    const timer = setTimeout(planBotMove, botWait.current);
    return () => clearTimeout(timer);
  }, [botCanPlan, botStep, turnNumber]);

  // Klocki bota lecą z jego karty na pola wynalazku na stole
  const soulsRef = useRef(null);
  const launchBotBlocks = useEffectEvent(() => {
    if (behind) return catchUpStep;
    // do ukrytego wynalazku lecą zawsze cztery, po jednym do każdej ikony: nie zdradzają, co weszło
    const target = eureka ? ".invention-card__icon" : '[data-state="preview"]';
    const slots = document.querySelectorAll(`[data-drop-invention="${botFlight.inventionId}"] ${target}`);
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

  // Wybór nagrody (id) albo wszystkich ("all") w imieniu gracza, który teraz wybiera
  const pick = (rewardId) => {
    if (online && isMine(currentPickerId)) setSentPick(rewardRound.invention.id);
    if (isMine(currentPickerId)) setFoldedRewards(null);
    act({
      type: "pick",
      seat: players.findIndex((player) => player.id === currentPickerId),
      inventionId: rewardRound.invention.id,
      reward:
        rewardId === "all" ? "all" : rewardRound.rewards.findIndex((reward) => reward.id === rewardId),
    });
  };

  // Nagrody: gdy wybiera bot, bierze sam (jedyny uczestnik od razu wszystko)
  const picking = rewardRound !== null && !burst && !halted && currentPickerId !== null;
  const botPicks =
    picking &&
    isDriver &&
    caughtUp &&
    (!lesson || Boolean(lesson.bot)) &&
    !isHuman(currentPickerId);
  const pickForBot = useEffectEvent(() => {
    if (rewardRound.pickOrder.length === 1) {
      pick("all");
      return;
    }
    pick(
      chooseBotReward({
        player: players.find((player) => player.id === currentPickerId),
        round: rewardRound,
        board,
        eraInventions: eraPool(era),
        level: botLevel,
        crafting,
      })
    );
  });
  useEffect(() => {
    if (!botPicks) return undefined;
    const timer = setTimeout(pickForBot, BOT_PICK);
    return () => clearTimeout(timer);
  }, [botPicks, currentPickerId]);

  /* ---------- Szybka gra: ulepszenia po erze ---------- */

  // Kto wybiera przy tym ekranie: w sieci ja, inaczej pierwszy człowiek, który jeszcze nie zatwierdził
  const growthSeat = (online ? growth?.find((seat) => seat === online.seat) : growth?.find((seat) => !players[seat].isBot)) ?? null;
  const growthMine = growthSeat !== null && growthSent !== era;
  // Bez limitu tury przy jednym ekranie nikt nie pogania, a w sieci nie można czekać bez końca
  const growthLimited = Boolean(online || turnTime);
  const sendGrowth = (seat, upgrades) => act({ type: "growth", seat, era, upgrades });
  const confirmGrowth = () => {
    if (online) setGrowthSent(era);
    sendGrowth(growthSeat, growthPicks);
    if (!online) setGrowthPicks([]);
  };
  const toggleGrowth = (index, statIndex) =>
    setGrowthPicks((current) => {
      const others = current.filter(([i, s]) => i !== index || s !== statIndex);
      if (others.length < current.length) return others;
      return current.length < growthLimit(players[growthSeat]) ? [...current, [index, statIndex]] : current;
    });
  const growthTimeUp = useEffectEvent(confirmGrowth);
  useEffect(() => clock.pick.reset(), [growthSeat, clock]);
  useEffect(() => {
    if (!growthMine || !growthLimited || halted) return undefined;
    const wait = GROWTH_TIME * 1000 - clock.pick.read();
    clock.pick.start();
    const timer = setTimeout(growthTimeUp, Math.max(0, wait));
    return () => {
      clock.pick.stop();
      clearTimeout(timer);
    };
  }, [growthMine, growthSeat, growthLimited, halted, clock]);

  const growthBot = growth?.find((seat) => players[seat].isBot) ?? null;
  const growBot = useEffectEvent(() => {
    const next = eras[eras.indexOf(era) + 1];
    sendGrowth(
      growthBot,
      decideGrowth(players[growthBot], next === undefined ? [] : eraPool(next), botLevel)
    );
  });
  useEffect(() => {
    if (growthBot === null || !isDriver || !caughtUp || halted) return undefined;
    const timer = setTimeout(growBot, GROWTH_BOT);
    return () => clearTimeout(timer);
  }, [growthBot, isDriver, caughtUp, halted]);

  // Kto przestał odpowiadać, traci ulepszenia, żeby reszta mogła grać dalej
  const growthIdle = isOnline && Boolean(growth?.length) && isDriver && !halted;
  const closeIdleGrowth = useEffectEvent(() => growth.forEach((seat) => sendGrowth(seat, [])));
  useEffect(() => {
    if (!growthIdle) return undefined;
    const timer = setTimeout(closeIdleGrowth, GROWTH_TIME * 1000 + IDLE_GRACE);
    return () => clearTimeout(timer);
  }, [growthIdle]);

  /* ---------- Zwykła gra: żetony za ostatnie miejsce ---------- */

  // Tak samo jak wyżej: w sieci wybieram ja, przy jednym ekranie kolejni ostatni gracze
  const helpSeat = (online ? helpers?.find((seat) => seat === online.seat) : helpers?.find((seat) => !players[seat].isBot)) ?? null;
  const helpMine = helpSeat !== null && helpSent !== era;
  const helpItems = HELP_TYPES.map(itemOf);
  const helpFor = (seat) =>
    chooseHelp({
      player: players[seat],
      items: helpItems,
      eraInventions: eraPool(eras[eras.indexOf(era) + 1]),
      level: botLevel,
      crafting,
    });
  const sendHelp = (seat, tokens) => act({ type: "help", seat, era, tokens });
  const confirmHelp = () => {
    if (online) setHelpSent(era);
    sendHelp(helpSeat, helpPicks);
    setHelpPicks([]);
  };
  const toggleHelp = (index) =>
    setHelpPicks((current) => {
      if (current.includes(index)) return current.filter((entry) => entry !== index);
      return current.length < HELP_CHOICE ? [...current, index] : current;
    });
  // Koniec czasu: to, czego gracz nie wybrał, dobiera się samo
  const helpTimeUp = useEffectEvent(() => {
    if (online) setHelpSent(era);
    sendHelp(helpSeat, [...new Set([...helpPicks, ...helpFor(helpSeat)])].slice(0, HELP_CHOICE));
    setHelpPicks([]);
  });
  useEffect(() => clock.pick.reset(), [helpSeat, clock]);
  useEffect(() => {
    if (!helpMine || !growthLimited || halted) return undefined;
    const wait = HELP_TIME * 1000 - clock.pick.read();
    clock.pick.start();
    const timer = setTimeout(helpTimeUp, Math.max(0, wait));
    return () => {
      clock.pick.stop();
      clearTimeout(timer);
    };
  }, [helpMine, helpSeat, growthLimited, halted, clock]);

  const helpBot = helpers?.find((seat) => players[seat].isBot) ?? null;
  const helpTheBot = useEffectEvent(() => sendHelp(helpBot, helpFor(helpBot)));
  useEffect(() => {
    if (helpBot === null || !isDriver || !caughtUp || halted) return undefined;
    const timer = setTimeout(helpTheBot, HELP_BOT);
    return () => clearTimeout(timer);
  }, [helpBot, isDriver, caughtUp, halted]);

  // Za tego, kto przestał odpowiadać, wybiera prowadzący
  const helpIdle = isOnline && Boolean(helpers?.length) && isDriver && !halted;
  const closeIdleHelp = useEffectEvent(() => helpers.forEach((seat) => sendHelp(seat, helpFor(seat))));
  useEffect(() => {
    if (!helpIdle) return undefined;
    const timer = setTimeout(closeIdleHelp, HELP_TIME * 1000 + IDLE_GRACE);
    return () => clearTimeout(timer);
  }, [helpIdle]);

  /* ---------- Dogrywka ---------- */

  // Człowiek: ma LAST_CALL sekund albo sam mówi, że gotowe; potem następny człowiek
  const waitingSeats = online ? lastCall?.filter((seat) => !players[seat].isBot) : lastCall;
  const lastSeat = online
    ? (waitingSeats?.find((seat) => seat === online.seat && !callSent) ?? null)
    : (lastCall?.[0] ?? null);
  // w sieci kto nie ma żetonów, od razu jest gotowy
  const lastLimit = online && me.equipment.length === 0 && !hasMates ? 0 : LAST_CALL;
  const endLastSeat = () => {
    closeWindows();
    if (online) {
      setCallSent(true);
      act({ type: "lastDone" });
    } else openLastCall(lastCall.slice(1));
  };
  const lastSeatTimeUp = useEffectEvent(endLastSeat);
  useEffect(() => {
    if (lastSeat === null || halted) return undefined;
    // zegar wyzerował openLastCall; po powrocie z menu gry idzie dalej
    clock.turn.start();
    const timer = setTimeout(lastSeatTimeUp, Math.max(0, lastLimit * 1000 - clock.turn.read()));
    return () => {
      clock.turn.stop();
      clearTimeout(timer);
    };
  }, [lastSeat, halted, lastLimit, clock]);
  // Kto przestał odpowiadać, nie zatrzyma podliczenia
  const callIsOpen = isOnline && lastCall !== null && isDriver && !halted;
  const closeIdleSeats = useEffectEvent(() =>
    waitingSeats.forEach((seat) => act({ type: "lastDone", seat }))
  );
  useEffect(() => {
    if (!callIsOpen) return undefined;
    const timer = setTimeout(closeIdleSeats, LAST_CALL * 1000 + IDLE_GRACE);
    return () => clearTimeout(timer);
  }, [callIsOpen]);

  // Boty w tym samym czasie po kolei robią swoje ulepszenia
  const lastBot =
    lastCall && players.find((player) => player.isBot && decideLastUpgrade(player, botLevel, crafting));
  const lastBotId = lastBot?.id ?? null;
  // Wykonane ulepszenie zostaje chwilę na widoku, zanim ruszy następne
  const [lastUpgrade, setLastUpgrade] = useState(null);
  const upgradeLastBot = useEffectEvent(() => {
    const move = decideLastUpgrade(lastBot, botLevel, crafting);
    if (online) {
      sendBotMove(lastBot.id - 1, move);
      return;
    }
    setBotStep((step) => step + 1);
    if (move.type === "flip") {
      setPlayers((current) => flipItem(current, lastBot.id, move.item.id));
      return;
    }
    if (move.type === "forge") forgeTokens(lastBot, move.item, move.other);
    else applyUpgrade(lastBot, move.item, move.inventorId, move.statIndex);
    setLastUpgrade({ player: lastBot, notice: noticeOf(move, lastBot, board, turnNumber) });
  });
  useEffect(() => {
    if (!lastUpgrade || halted) return undefined;
    const timer = setTimeout(() => setLastUpgrade(null), LAST_CALL_SHOW);
    return () => clearTimeout(timer);
  }, [lastUpgrade, halted]);
  useEffect(() => {
    if (lastBotId === null || lastUpgrade || halted || !isDriver) return undefined;
    const timer = setTimeout(upgradeLastBot, LAST_CALL_BOT);
    return () => clearTimeout(timer);
  }, [lastBotId, lastUpgrade, botStep, halted, isDriver]);
  // W sieci prowadzący ogłasza, że boty skończyły
  const botsDone = callIsOpen && !callEnded && caughtUp && lastBotId === null && !lastUpgrade;
  const endCall = useEffectEvent(() => act({ type: "lastEnd" }));
  useEffect(() => {
    if (!botsDone) return undefined;
    const timer = setTimeout(endCall, 200);
    return () => clearTimeout(timer);
  }, [botsDone]);

  // Powiadomienie nad stołem: ruch bota w tej turze, a w dogrywce jego kolejne ulepszenie
  const lastMove = lastBot && decideLastUpgrade(lastBot, botLevel, crafting);
  const lastShown =
    lastUpgrade ??
    (!online && lastMove && {
      player: lastBot,
      notice: { ...noticeOf(lastMove, lastBot, board, turnNumber), key: `last-${botStep}` },
    });
  // W sieci: co przed chwilą zrobił z żetonem inny gracz { player, notice }
  const [remoteNotice, setRemoteNotice] = useState(null);
  useEffect(() => {
    if (!remoteNotice) return undefined;
    const timer = setTimeout(() => setRemoteNotice(null), REMOTE_NOTICE);
    return () => clearTimeout(timer);
  }, [remoteNotice]);
  // Zanim ostatni gracz wybierze żetony, na pasku widać, na kogo czekamy
  const helpChoosing = helpers?.length > 0 && {
    player: players[helpers[0]],
    notice: {
      key: `help-choice-${era}`,
      type: "help",
      group: null,
      gifts: helpers.map((seat) => ({ name: players[seat].name, color: players[seat].color, items: [] })),
    },
  };
  const shown =
    (help || helpChoosing || null) ??
    (lastShown || null) ??
    remoteNotice ??
    (botNotice?.turn === turnNumber && !lastCall ? { player: activePlayer, notice: botNotice } : null);
  const botUpgrade = shown?.notice.type === "upgrade" && {
    playerId: shown.player.id,
    inventorId: shown.notice.inventorId,
    statIndex: shown.notice.statIndex,
    // już po ruchu: na karcie jest nowa wartość
    done: lastShown ? Boolean(lastUpgrade) : shown === remoteNotice || !botMove,
  };
  // Kto właśnie coś wykuł: jego karta się rozwija i widać, że żeton tam trafia
  const revealId = shown?.notice.type === "forge" ? shown.player.id : null;
  // Klocki bota na stole: najpierw podgląd, potem lot
  const incoming = botMove ?? botFlight;

  // Wszyscy skończyli: zapis ostatniej ery i podliczenie punktów
  const lastCallOver =
    waitingSeats?.length === 0 &&
    (online ? callEnded : lastBotId === null) &&
    !lastUpgrade &&
    (Boolean(online) || !halted);
  const startFinale = useEffectEvent(() => {
    // otwarte podglądy nie mogą zasłaniać finału
    closeWindows();
    setLastCall(null);
    saveRound();
    setFinale("show");
    if (online) reportFinished(online.id);
  });
  useEffect(() => {
    if (!lastCallOver) return undefined;
    const timer = setTimeout(startFinale, LAST_CALL_END);
    return () => clearTimeout(timer);
  }, [lastCallOver]);

  /* ---------- Ruchy ---------- */

  // Skąd na ekranie wziął się mój żeton (dla efektu), zanim ruch wróci z serwera
  const views = useRef({});

  // Ruch człowieka przy tym ekranie (i bota wybierającego nagrodę). Przy jednym komputerze
  // wykonuje się od razu, a w sieci leci na serwer i wraca do wszystkich w jednej kolejności.
  // view: miejsca na ekranie dla efektu
  function act(action, view) {
    const full = { seat: myIndex, turn: turnNumber, ...action };
    if (!online) {
      applyAct(full, view);
      return;
    }
    sendAct(full);
    if (full.seat !== online.seat) return;
    if (TURN_ACTS.has(full.type)) setSentTurn(turnNumber);
    const sentId = sentIdOf(full);
    if (sentId) {
      views.current[sentId] = view;
      if (full.type !== "flip") setSentItems((current) => [...current, sentId]);
    }
  }

  // Żeton albo patent, który znika z ekwipunku, dopóki ruch jest w drodze
  function sentIdOf({ type, itemId, inventionId }) {
    return itemId ?? (type === "gift" ? inventionId : undefined);
  }

  const seatOf = (playerId) => players.findIndex((player) => player.id === playerId);

  // Kuźnia: dwa żetony zamieniają się w jeden, który leci do ekwipunku.
  // Mój dopiero po animacji kucia w oknie (ForgeDialog)
  const forgeTokens = (player, first, second) => {
    const forged = forgedItem(getForgedValue(first, second), first, second);
    setPlayers((current) => forgeItems(current, player.id, [first.id, second.id], forged));
    const mine = isMine(player.id);
    const inPanel = player.id === myId;
    if (mine) setArriving((current) => [...current, forged.id]);
    if (inPanel) {
      setForgedCount((n) => n + 1);
      document.querySelector(".game-me__equipment")?.scrollIntoView({ block: "nearest" });
    } else playEffect(SOUNDS.forge, { volume: 0.25 });
    const delay = inPanel ? FORGE_TIME : 0;
    if (mine) setTimeout(() => playEffect(SOUNDS.itemGet), delay);
    addEffect({
      type: "loot",
      reward: { type: "item", item: forged },
      color: player.color,
      index: 0, // obok punktów
      delay,
      target: `[data-loot-target="${inPanel ? "me-items" : `player-${player.id}`}"]`,
      arrivingId: mine ? forged.id : undefined,
    });
    flyPoints(player.id, forged.value, delay, 1);
  };

  // Gołąb niesie żeton albo patent do gracza z drużyny; widzą to wszyscy
  // giftEra: do limitu której ery się liczy
  const deliverGift = (player, to, gift, giftEra, watched) => {
    const isItem = gift.type === "item";
    const id = isItem ? gift.item.id : gift.invention.id;
    setPlayers((current) =>
      sendGift(current, player.id, to.id, { era: giftEra, ...(isItem ? { itemId: id } : { inventionId: id }) })
    );
    const forMe = isMine(to.id);
    count(player.id, "sent");
    if (forMe) setArriving((current) => [...current, id]);
    const tab = isItem ? "items" : "patents";
    const panelOf = (playerId) => (playerId === myId ? ".game-me" : `[data-loot-target="player-${playerId}"]`);
    const bagOf = (playerId) =>
      playerId === myId ? `[data-loot-target="me-${tab}"]` : `[data-loot-target="player-${playerId}"]`;
    addEffect({
      type: "mail",
      reward: gift,
      color: to.color,
      from: bagOf(player.id),
      // gołąb siedzi na karcie gracza z mojej drużyny, a gdy jej nie widzę, startuje od nadawcy
      perches: [`[data-mail-bird="${to.id}"]`, `[data-mail-bird="${player.id}"]`, bagOf(player.id)],
      panel: panelOf(to.id),
      target: bagOf(to.id),
      arrivingId: forMe ? id : undefined,
    });
    if (watched) {
      setRemoteNotice({
        player,
        notice: {
          key: `gift-${id}-${turnNumber}`,
          turn: turnNumber,
          type: "gift",
          item: gift.item,
          title: gift.invention && inventionTitle(gift.invention),
          to: to.name,
        },
      });
    }
  };

  // Ruch bota z decideBotMove i decideLastUpgrade: na serwer idą same id
  function sendBotMove(seat, move) {
    sendAct({
      type: move.type,
      seat,
      turn: turnNumber,
      itemId: move.item?.id,
      inventorId: move.inventor?.id ?? move.inventorId,
      inventionId: move.inventionId,
      statIndex: move.statIndex,
      contribution: move.contribution,
      flipped: move.type === "flip" ? true : undefined,
      withId: move.other?.id,
      ...(move.type === "gift" && { to: seatOf(move.toId), era }),
    });
  }

  // Czy klocki z żetonu mieszczą się w wolnych polach i nie jest ich za dużo.
  // Do ukrytego wynalazku można włożyć dowolne: te, które się nie zmieszczą, przepadają
  const fitsBonus = (invention, contribution) => {
    const free = emptySlots(invention.secret ? hideNeeds(invention) : invention);
    return (
      Array.isArray(contribution) &&
      contribution.length === free.length &&
      contribution.every((count, i) => Number.isInteger(count) && count >= 0 && count <= free[i]) &&
      contributionSize(contribution) > 0 &&
      contributionSize(contribution) <= BONUS_BLOCKS
    );
  };

  // Kto zasypia za przegapioną turę: losowy z obudzonych. W sieci losuje ziarno gry i numer
  // tury, więc u wszystkich zasypia ten sam.
  const pickSleeper = (player) => {
    const awake = player.inventors.filter((inventor) => !inventor.asleep);
    const draw = () => drawRandom(awake, 1)[0];
    return online ? seeded(`${online.seed}:sleep:${turnNumber}`, draw) : draw();
  };

  // Wykonuje ruch. Każdy gracz w sieci ma w tej chwili ten sam stan gry, więc ruch spóźniony
  // albo niemożliwy odpada u wszystkich tak samo.
  function applyAct(action, view) {
    const { type, seat } = action;
    // Głosowanie zakończyło grę przed czasem: od razu podsumowanie z tym, co kto ma
    if (type === "stop") {
      if (finale) return;
      closeWindows();
      setRewardRound(null);
      setGrowth(null);
      setHelpers(null);
      setLastCall(null);
      saveRound();
      reportFinished(online.id);
      showEndScreen();
      return;
    }
    const player = players[seat];
    if (!player) return;
    const item = player.equipment.find((entry) => entry.id === action.itemId);
    const other = player.equipment.find((entry) => entry.id === action.withId); // kuźnia
    const invention = board.find((entry) => entry?.id === action.inventionId);
    const inventor = player.inventors.find((entry) => entry.id === action.inventorId);
    const inTurn =
      action.turn === turnNumber &&
      seat === currentIndex &&
      !tableClosed && !rewardRound && !lastCall && !finale && restingId === null;
    const watched = Boolean(online) && player.id !== myId; // ruch kogoś innego: trzeba go pokazać
    const canUpgrade =
      item && inventor && upgradableStats(inventor, getUpgradeValue(item)).includes(action.statIndex);
    const isPossible = {
      place: () => invention && inventor && !inventor.asleep,
      bonus: () =>
        invention && item && getItemAction(item) === "bonus" && fitsBonus(invention, action.contribution),
      upgrade: () => canUpgrade,
      flip: () => item && item.flipped !== action.flipped,
      coffee: () => item && getItemAction(item) === "coffee",
      forge: () => crafting && getForgedValue(item, other) !== null,
    };
    const possible = !isPossible[type] || Boolean(isPossible[type]());
    const move = { ...action, item, other, inventor: type === "place" ? inventor : undefined };

    if (type === "takeover" || type === "return") {
      plannedStep.current = null;
      setPlayers((current) =>
        current.map((entry, i) => (i === seat ? { ...entry, isBot: type === "takeover" } : entry))
      );
      return;
    }
    if (type === "pick") {
      if (rewardRound?.invention.id !== action.inventionId || currentPickerId !== player.id) return;
      if (action.reward === "all") {
        if (rewardRound.pickOrder.length === 1) updateRound(takeAllRewards(rewardRound, player.id));
        return;
      }
      const reward = rewardRound.rewards[action.reward];
      if (reward && !rewardRound.picks[reward.id]) {
        updateRound(pickReward(rewardRound, player.id, reward.id));
      }
      return;
    }
    if (type === "lastDone") {
      if (lastCall) setLastCall(lastCall.filter((entry) => entry !== seat));
      return;
    }
    if (type === "lastEnd") {
      setCallEnded(true);
      return;
    }

    if (type === "growth") {
      if (!growth?.includes(seat) || action.era !== era) return;
      const grown = growInventors([player], player.id, action.upgrades)[0];
      setPlayers((current) => growInventors(current, player.id, action.upgrades));
      setGrowth(growth.filter((entry) => entry !== seat));
      if (isMine(player.id)) playEffect(SOUNDS.inventorUpgrade);
      // ulepszenie dopełniło zadanie: punkty za Oświecenie
      grown.inventors.forEach((inventor, i) => {
        if (isEnlightened(inventor) && !isEnlightened(player.inventors[i])) {
          flyPoints(player.id, inventor.questReward, 0);
        }
      });
      return;
    }
    if (type === "help") {
      if (!helpers?.includes(seat) || action.era !== era) return;
      // id z ery i miejsca, więc w sieci u wszystkich takie same
      const items = getHelpTypes(action.tokens).map((kind, i) => ({
        ...newToken(itemOf(kind)),
        id: `help-${era}-${seat}-${i}`,
      }));
      const gifts = [{ playerId: player.id, items }];
      setPlayers((current) => giveItems(current, gifts));
      setHelpers(helpers.filter((entry) => entry !== seat));
      showHelp({ group: null, gifts }, myId, 0);
      return;
    }
    if (type === "gift") {
      const to = players[action.to];
      const patent = player.inventions.find((entry) => entry.id === action.inventionId);
      const callOver = online && lastCall && !lastCall.includes(seat);
      // bot wysyła tylko w swojej turze i potem myśli dalej; także odrzucony ruch to kolejny krok
      if (player.isBot && !inTurn) return;
      if (player.isBot) {
        botWait.current = BOT_UPGRADE_SHOW;
        setBotStep((step) => step + 1);
      }
      if (!to || !isMate(player, to) || finale || callOver) return;
      if (item) {
        // era z ruchu, a nie z ekranu: u każdego limit wychodzi tak samo
        if (!eras.includes(action.era) || giftsLeft(player, action.era) === 0) return;
        deliverGift(player, to, { type: "item", item }, action.era, watched || player.isBot);
      } else if (patent) deliverGift(player, to, { type: "invention", invention: patent }, era, watched);
      return;
    }

    // Bot w swojej turze: zapowiedź, a potem ruch (runBotMove)
    if (player.isBot && !lastCall) {
      if (inTurn && possible) announce(move);
      else if (inTurn) {
        plannedStep.current = null;
        setBotStep((step) => step + 1);
      }
      return;
    }

    if (type === "upgrade" || type === "flip" || type === "forge") {
      // w dogrywce tylko dopóki gracz (albo boty) nie powiedział, że gotowe
      const callOver = lastCall && (player.isBot ? callEnded : !lastCall.includes(seat));
      if (!possible || (online && (finale || callOver))) return;
      if (player.isBot) setBotStep((step) => step + 1);
      if (type === "flip") {
        setPlayers((current) => flipItem(current, player.id, item.id));
        return;
      }
      if (type === "forge") {
        if (watched) setRemoteNotice({ player, notice: noticeOf(move, player, board, turnNumber) });
        forgeTokens(player, item, other);
        return;
      }
      applyUpgrade(player, item, inventor.id, action.statIndex, view);
      const notice = watched && noticeOf(move, player, board, turnNumber);
      if (watched && lastCall && player.isBot) setLastUpgrade({ player, notice });
      else if (watched) setRemoteNotice({ player, notice });
      return;
    }

    if (!inTurn || !possible) return;
    switch (type) {
      case "place":
        if (watched) announce(move);
        else placeInventor(invention.id, inventor);
        break;
      case "bonus":
        if (watched) announce(move);
        else placeBonusBlocks(player, invention.id, item, action.contribution);
        break;
      case "coffee": {
        const rect = watched && panelRect(player);
        drinkCoffee(
          player,
          item,
          view ?? (rect
            ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
            : { x: window.innerWidth / 2, y: window.innerHeight / 2 })
        );
        if (watched) setRemoteNotice({ player, notice: noticeOf(move, player, board, turnNumber) });
        break;
      }
      case "rest":
        setResting({ id: player.id, reason: "voluntary" });
        break;
      case "timeup": {
        if (!watched) closeWindows();
        const sleeper = pickSleeper(player);
        if (sleeper) {
          playEffect(SOUNDS.inventorSleep);
          setPlayers((current) => putToSleep(current, player.id, sleeper.id));
        }
        if (!behind) setTimeUp({ name: player.name, color: player.color, sleeper: sleeper?.name ?? null });
        endTurn();
        break;
      }
      case "end":
        endTurn();
        break;
      default:
    }
  }

  // Czy ruch z serwera musi poczekać, aż u mnie dobiegnie końca poprzedni (lot klocków,
  // pobudka, rozdanie). Czeka tylko na rzeczy, które skończą się same.
  const waits = ({ type, seat, era: actEra }) => {
    if (showIntro || botMove || botFlight || turnGap || restingId !== null) return true;
    // stół pusty, a następna era (i wymiana naukowców w Przeplatance) jeszcze się nie zaczęła
    const changing = eraEnding && !lastCall && !growth?.length && !helpers?.length && !finale;
    switch (type) {
      case "takeover":
      case "return":
        return false;
      case "upgrade":
        // u wszystkich po tej samej stronie wymiany naukowców
        if (!players[seat]?.isBot) return shuffle && changing;
        break;
      case "flip":
      case "forge":
        if (!players[seat]?.isBot) return false;
        break;
      case "gift":
        return Boolean(dealing || burst);
      // ulepszenia po erze, do której jeszcze nie doszedłem
      case "growth": {
        const ahead = eras.indexOf(actEra) - eras.indexOf(era);
        if (finale || ahead < 0) return false;
        return ahead > 0 || (growth === null && grownEra !== era);
      }
      case "help": {
        const ahead = eras.indexOf(actEra) - eras.indexOf(era);
        if (finale || ahead < 0) return false;
        return ahead > 0 || (helpers === null && helpedEra !== era);
      }
      case "lastDone":
      case "lastEnd":
        return lastCall === null && !finale;
      default:
    }
    return Boolean(burst || dealing || changing);
  };

  const nextAct = acts[cursor];
  const canTake = nextAct !== undefined && !waits(nextAct);
  const takeAct = useEffectEvent(() => {
    const { seat, type } = nextAct;
    const itemId = sentIdOf(nextAct);
    setCursor(cursor + 1);
    if (seat === online.seat) {
      if (TURN_ACTS.has(type)) setSentTurn(null);
      if (itemId) setSentItems((current) => current.filter((id) => id !== itemId));
    }
    applyAct(nextAct, seat === online.seat ? views.current[itemId] : undefined);
    delete views.current[itemId];
  });
  useEffect(() => {
    if (!canTake) return undefined;
    const timer = setTimeout(takeAct, 0);
    return () => clearTimeout(timer);
  }, [canTake, cursor]);

  // Powrót po przerwie: co wysłałem przed nią, przyszło z listą ruchów albo przepadło
  const { session } = connection;
  const forgetSent = useEffectEvent(() => {
    plannedStep.current = null;
    setSentTurn(null);
    setSentItems([]);
    setSentPick(null);
    setCallSent(false);
    setGrowthSent(null);
    setHelpSent(null);
  });
  useEffect(() => {
    if (!isOnline) return undefined;
    const timer = setTimeout(forgetSent, 0);
    return () => clearTimeout(timer);
  }, [isOnline, session]);
  // Prowadzenie botów wróciło do mnie: ruch wysłany wcześniej mógł się nie liczyć
  useEffect(() => {
    plannedStep.current = null;
  }, [isDriver]);

  // Odtwarzanie skończone: stół się pokazuje, a gra idzie już normalnie
  const settled =
    caughtUp && !botMove && !botFlight && !turnGap && restingId === null && !dealing &&
    !(eraEnding && !lastCall && !growth?.length && !helpers?.length);
  useEffect(() => {
    if (!replaying) return undefined;
    muteEffects(true);
    const timer = settled && setTimeout(() => setReplaying(false), 0);
    return () => {
      clearTimeout(timer);
      muteEffects(false);
    };
  }, [replaying, settled]);

  // Serwer pamięta epokę, żeby pokazać ją w menu temu, kto może wrócić
  const reportsEra = isOnline && isDriver && !replaying;
  useEffect(() => {
    if (reportsEra) reportEra(era);
  }, [reportsEra, era]);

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

  // Karta gracza z mojej drużyny jako cel dla gołębia (patrz OpponentCard)
  const mailOf = (player) => {
    if (!isMate(me, player)) return null;
    let state = "idle";
    if (dragging && canSend(dragging.item)) {
      const over = dragging.hover?.kind === "gift" && dragging.hover.playerId === player.id;
      state = over ? "ready" : "open";
    }
    return { state, left: myGifts };
  };

  // Kolejka wybierania nagród z udziałami, do pokazania w oknie nagród
  // (bonus: wynalazek jednej drużyny, więc niewybrana nagroda też trafi do niego)
  const bonusId = rewardRound && getTeamBonusId(rewardRound, players);
  const rewardQueue =
    rewardRound &&
    rewardRound.pickOrder.map((playerId) => ({
      id: playerId,
      name: players.find((p) => p.id === playerId)?.name,
      color: colorOf(playerId),
      share: getShares(rewardRound.invention).find((s) => s.playerId === playerId)?.share ?? 0,
      bonus: playerId === bonusId,
    }));

  if (replaying) {
    return (
      <div className="game-return" role="status">
        {t("Wracasz do gry…")}
      </div>
    );
  }
  if (showIntro) return <TeamIntro players={players} onDone={endIntro} />;
  if (finale === "end") {
    return (
      <EndScreen
        players={players}
        rounds={rounds}
        startPoints={startPoints}
        clock={clock}
        online={isOnline}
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
          style={{ "--era-at": `${timing.eraAt}s`, "--era-show": `${timing.eraShow}s` }}
          role="status"
        >
          <span className="game-era__label">{t("ERA")}</span>
          <span className="game-era__rule" />
          <span className="game-era__name">
            {eraLabel(era)}
          </span>
          <span className="game-era__rule" />
          {deal.passed && (
            <div className="game-era__passed">
              <p>{t("Zestawy naukowców zmieniają gracza")}</p>
              <ul>
                {deal.passed.map(({ from, to }) => (
                  <li key={to.id}>
                    <b style={{ color: from.color }}>{from.name}</b> → <b style={{ color: to.color }}>{to.name}</b>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      <Opponents
        label={hotseat ? t("Gracze") : t("Pozostali gracze")}
        players={listed}
        teamOf={teamOf}
        mailOf={mailOf}
        isCovered={hidesStash}
        activePlayerId={activePlayerId}
        pickerId={currentPickerId}
        onOpenPatent={setPreview}
        onOpenInventor={setInventorPreviewId}
        onOpenPoints={setPointsOwnerId}
        waking={waking}
        leonardoId={leonardoId}
        upgrade={botUpgrade}
        revealId={revealId}
      />

      <main className="game__center">
        <PauseButton onOpen={() => setPaused(true)} />
        <EraTrack eras={eras} era={era} progress={eraProgress} />
        <TurnNotice
          player={(shown ?? { player: activePlayer }).player}
          notice={shown?.notice}
          resting={resting}
          mine={isMine(activePlayerId)}
          hotseat={hotseat}
          picker={burst ? undefined : players.find((player) => player.id === currentPickerId)}
          hidden={dealing || (tableClosed && !lastShown && !help && !helpChoosing)}
        />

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
                // (ukryty wynalazek da się wtedy otworzyć, żeby robić notatki)
                disabled={(!isMyTurn && !invention.secret) || tableClosed || rewardRound !== null}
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
                aria-label={
                  invention.secret
                    ? t("Wynalazek: {title}. Wymagania i żetony są ukryte", { title: inventionTitle(invention) })
                    : t("Wynalazek: {title}. Nagrody: {items}, punkty za kartę: {points}", {
                        title: inventionTitle(invention),
                        items: invention.rewardItems
                          .map((item) => item.name)
                          .join(", "),
                        points: inventionPoints(invention),
                      })
                }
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
                      {invention.rewardItems.map((item) =>
                        invention.secret ? (
                          <BoardedToken key={item.id} />
                        ) : (
                          <ItemToken item={item} as="span" key={item.id} />
                        )
                      )}
                      <PointsToken points={inventionPoints(invention)} label={t("Punkty za kartę")} />
                    </span>
                    {invention.secret ? (
                      <InventionCard
                        invention={hideNeeds(invention)}
                        slots={noteSlots(myNotes[invention.id], colorOf)}
                      />
                    ) : (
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
                    )}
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
          urgent={ticking}
        />
        <Gramophone music={music} />
      </main>

      <aside className="game__side" aria-label={hotseat ? t("Gracz, który ma turę") : t("Twój gracz")}>
        {/* key: nowy gracz w panelu zaczyna od czystych zakładek i wsuwa się z boku */}
        <MyPanel
          key={me.id}
          player={me}
          team={teamOf(me)}
          leonardo={me.id === leonardoId}
          isActive={!currentPickerId && me.id === activePlayerId}
          isPicking={me.id === currentPickerId}
          onOpenPatent={setPreview}
          onOpenInventor={setInventorPreviewId}
          onOpenPoints={setPointsOwnerId}
          waking={waking}
          loot={{ fresh, arriving: online ? [...arriving, ...sentItems] : arriving, onSeen: markSeen }}
          onWake={isMyTurn && !isBlocked && !tableClosed ? () => setWakeOffer({ reason: "manual" }) : null}
          onPass={hasNoMove && !isBlocked ? () => act({ type: "end" }) : null}
          onEmote={() => setEmoteWheel(true)}
          emoteWait={emoteWait}
          onForge={crafting ? () => setForgeOpen(true) : undefined}
          canForge={canForge}
          showItems={forgedCount}
          slideIn={!deal?.entrance}
          drag={{
            canDrag: canDragItem,
            onItemDragStart: startDrag,
            draggingId: dragging?.item.id,
            hover: dragging?.hover,
          }}
          onFlipItem={(itemId) =>
            act({
              type: "flip",
              itemId,
              flipped: !me.equipment.find((item) => item.id === itemId).flipped,
            })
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
          {dragging.item.kind === "patent" ? (
            <span className="game-token game-drag-ghost__patent">
              <PatentCard invention={dragging.item.invention} />
            </span>
          ) : (
            <ItemToken item={dragging.item} as="span" />
          )}
          {dragging.hover?.reason && (
            <span className="game-drag-ghost__reason">{dragging.hover.reason}</span>
          )}
        </div>
      )}

      <div className="souls" ref={soulsRef} data-overlay aria-hidden="true" />
      <GameEffects effects={effects} onDone={finishEffect} onLand={landEffect} />
      <EmoteLayer shown={emotes} onDone={finishEmote} />
      {emoteWheel && (
        <EmoteWheel
          color={me.color}
          onClose={closeEmoteWheel}
          onPick={pickEmote}
        />
      )}

      {forgeOpen && (
        <ForgeDialog
          player={me}
          makeForged={forgedItem}
          onFlip={(item) => act({ type: "flip", itemId: item.id, flipped: !item.flipped })}
          onForge={([first, second]) => act({ type: "forge", itemId: first.id, withId: second.id })}
          onClose={closeForge}
        />
      )}

      {/* moja tura: ekran gry świeci na brzegach moim kolorem */}
      {isMine(activePlayerId) && !dealing && !tableClosed && !turnGap && !burst && !rewardRound && !finale && (
        <div className="turn-frame" style={{ "--player": activePlayer.color }} data-overlay aria-hidden="true" />
      )}
      {turnFlash && (
        <div
          className="turn-flash"
          key={turnNumber}
          style={{ "--player": activePlayer.color, "--flash-time": `${TURN_FLASH}ms` }}
          data-overlay
          aria-hidden="true"
        />
      )}
      {turnTime && turnRunning && isBlocked && (
        <TurnCountdown clock={clock} limit={turnTime} color={activePlayer.color} urgent={ticking} />
      )}
      {lastSeat !== null && isBlocked && (
        <TurnCountdown
          clock={clock}
          limit={LAST_CALL}
          label={t("Ostatnie ulepszenia")}
          color={activePlayer.color}
        />
      )}
      {growthMine && growthLimited && (
        <TurnCountdown
          clock={{ turn: clock.pick }}
          limit={GROWTH_TIME}
          label={t("Czas na ulepszenia")}
          color={players[growthSeat].color}
        />
      )}
      {helpMine && growthLimited && (
        <TurnCountdown
          clock={{ turn: clock.pick }}
          limit={HELP_TIME}
          label={t("Czas na wybór żetonów")}
          color={players[helpSeat].color}
        />
      )}
      {timeUp && (
        <p className="turn-timeout" style={{ "--player": timeUp.color }} role="status" data-overlay>
          <strong>{t("Koniec czasu!")}</strong>
          {t("{name} traci turę", { name: timeUp.name })}
          {timeUp.sleeper && (
            <span>{t("Zasypia: {inventor}", { inventor: inventorName(timeUp.sleeper) })}</span>
          )}
        </p>
      )}

      {blindResult && !burst && !timeUp && !openInvention && <BlindResult result={blindResult} color={blindResult.color} />}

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

      {helpMine && (
        <HelpDialog
          player={players[helpSeat]}
          era={era}
          items={helpItems}
          picks={helpPicks}
          onToggle={toggleHelp}
          onConfirm={confirmHelp}
        />
      )}

      {growth?.length > 0 && (online || growthSeat !== null) && (
        <GrowthDialog
          player={growthSeat === null ? me : players[growthSeat]}
          era={era}
          // po zatwierdzeniu statystyki są już podniesione
          picks={growthSeat === null ? [] : growthPicks}
          waitingFor={
            growthMine
              ? null
              : growth.filter((seat) => seat !== online?.seat).map((seat) => players[seat].name)
          }
          onToggle={toggleGrowth}
          onConfirm={confirmGrowth}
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
          canPick={canPickReward}
          folded={rewardsFolded}
          onFold={tutorial ? undefined : (fold) => setFoldedRewards(fold ? rewardRound.invention.id : null)}
          isSolo={rewardRound.pickOrder.length === 1}
          queue={rewardQueue}
          onPick={pick}
          onTakeAll={() => pick("all")}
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
          onConfirm={(contribution) => {
            setBonus(null);
            act({
              type: "bonus",
              itemId: bonus.item.id,
              inventionId: bonus.inventionId,
              contribution,
            });
          }}
        />
      )}

      {openInvention && (
        <InventionDialog
          invention={openInvention}
          player={me}
          players={players}
          canAct={isMyTurn && !tableClosed}
          notes={myNotes[openInvention.id]}
          onNote={(stat, index, markId) => changeNote(openInvention.id, stat, index, markId)}
          onClose={closeInvention}
          onConfirm={() => setPlacing(true)}
          onPlace={(inventor) => {
            setPlacing(false);
            setOpenInventionId(null);
            act({ type: "place", inventorId: inventor.id, inventionId: openInvention.id });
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

      {halt && finale === null && !offline && (
        <HaltScreen
          halt={halt}
          names={halt.seats.map((seat) => players[seat].name)}
          onExit={onExit}
        />
      )}

      {online && finale === null && (connection.lost || offline) && (
        <div className="net-lost" role="alert" data-overlay data-pause>
          <span>
            {connection.lost === "gone" && t("Ta gra już się skończyła")}
            {connection.lost === "replaced" && t("Ta gra jest otwarta w innej karcie")}
            {!connection.lost && t("Brak połączenia, łączę ponownie…")}
          </span>
          {connection.lost && (
            <button type="button" onClick={onExit}>
              {t("Wyjdź do menu głównego")}
            </button>
          )}
        </div>
      )}

      {paused && (
        <PauseMenu
          tutorial={Boolean(tutorial)}
          online={isOnline}
          onResume={() => setPaused(false)}
          onExit={onExit}
        />
      )}
    </div>
  );
}
