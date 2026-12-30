import { Suspense, lazy, useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import InventionRewards from "./InventionRewards";
import InventionDialog from "./InventionDialog";
import GameBoard, { ConnectionLost, DiscardPile, DragGhost, EraSign, TimeUpNotice } from "./GameBoard";
import { BlindResult } from "./BlindBlocks";
import InventionBurst from "./InventionBurst";
import PatentPreview from "./PatentPreview";
import InventorPreview from "./InventorPreview";
import PointsDialog from "./PointsDialog";
import Finale from "./Finale";
import EndScreen from "./EndScreen";
import ProfessionDialog from "./ProfessionDialog";
import EraTrack from "./EraTrack";
import BonusBlocksDialog from "./BonusBlocksDialog";
import WakeDialog from "./WakeDialog";
import GrowthDialog from "./GrowthDialog";
import HelpDialog from "./HelpDialog";
import ForgeDialog from "./ForgeDialog";
import CasinoDialog from "./CasinoDialog";
import HaltScreen from "./HaltScreen";
import Gramophone from "./Gramophone";
import PocketWatch, { LastCall, TurnCountdown } from "./PocketWatch";
import GameBackdrop, { EntranceFire, GameScene } from "./GameBackdrop";
import GameEffects from "./GameEffects";
import TurnNotice from "./TurnNotice";
import { EmoteLayer, EmoteWheel } from "./Emotes";
import { MyPanel, Opponents } from "./PlayerPanels";
import PauseMenu, { PauseButton } from "./PauseMenu";
import Tutorial from "./Tutorial";
import {
  boardSize, newToken, startRewardRound, getCurrentPicker, pickReward, takeAllRewards, isRoundFinished, giveRewards,
  removeFromBoard, flipItem, spendItem, placeBlocks, getContribution, contributionSize, drawRandom,
  drawPassing, drawSpin, settleSpin, buyPatent, canPay, passInventors, hideNeeds, revealSlot,
  blindResult as blindEntries, expiringItems, dropItems, isInventionComplete, buildSlots,
  inventionTitle, getShares, putToSleep, getForgedValue, forgeItems, giftsLeft, powerOf, needsWaking,
  tireInventor, lossesOf, slippedBlocks, canUseMore, noteDoubleMove, hasProfession, canWinNobel, isNirvana, bonusBlocks,
  drawNobelPoints,
  getUpgradeValue, getItemAction, isTurnOnlyAction, wakeAll, allAsleep, canAnyoneContribute,
  emptySlots, leftoverRewards, upgradableStats, HELP_CHOICE, HELP_TYPES, getHelp, getHelpTypes,
  getTeamBonusId, giveTeamBonus, getPoints, inventionPoints, questPoints, upgradeInventor, isMate,
  sendGift, teamPoints, growInventors, growthLimit, giveItems, STAT_KEYS,
} from "./gameLogic";
import {
  GIFT_AFTER, chooseBotReward, chooseHelp, decideBotMove, decideGrowth, decideLastUpgrade,
} from "./botLogic";
import { chooseBotEmote } from "./botEmotes";
import { DISCARD_SLOTS, createPlayers, dealEra, layTutorialBoard } from "./gameSetup";
import { addToTally, createTally, snapshotEra } from "./gameStats";
import {
  TURN_GAP, AFTER_BOT, AFTER_BLIND, BOT_THINK, BOT_ACT, BOT_UPGRADE_SHOW, BOT_PICK,
  BOT_EMOTE_DELAY, LAST_CALL, LAST_CALL_SHOW, LAST_CALL_BOT, LAST_CALL_END, LAST_SPIN, EMOTE_PAUSE, REST_SHOW,
  SECRET_REST, BLIND_SHOW, TIME_UP_SHOW, TURN_FLASH, GROWTH_TIME, HELP_TIME, HELP_BOT, GROWTH_BOT,
  GROWTH_END, TICK_VOLUMES, REMOTE_ACT, CATCH_UP_FROM, CATCH_UP_ACT, REMOTE_NOTICE, IDLE_GRACE,
  SECRET_ACT, DEAL_STEP, DEAL_FALL, dealTiming, NEXT_ERA_DELAY, FINALE_DELAY, HELP_SHOW,
} from "./gameTimings";
import { coffeeOf, forgedItem, itemOf } from "./items";
import { noticeOf } from "./moveNotice";
import { loadNotes, saveNotes, toggleNote } from "./notes";
import { FORGE_TIME, isForgeKey } from "./forge";
import { SPIN_TIME, isCasinoKey } from "./casino";
import { BLOCK_FALL, SOUL_FLIGHT, SOUL_STAGGER, centerOf, dropBlock, fallingBlocks, launchSoul } from "./souls";
import useEraChoice from "./useEraChoice";
import useItemDrag from "./useItemDrag";
import useShortcut from "./useShortcut";
import useTimeout, { useCountdown } from "./useTimeout";
import useWindow from "./useWindow";
import { isEmoteKey } from "../data/emotes";
import { eraPool } from "../data/inventions";
import { eraTokens } from "../data/tokenPool";
import { createGameClock } from "../gameClock";
import { inventorName, t } from "../i18n";
import { createMusicPlayer } from "../music";
import { onRemoteEmote, reportEra, reportFinished, sendAct, sendEmote, useOnline } from "../net/connection";
import { EMOTE_SOUNDS, SOUNDS, muteEffects, playEffect, playVoices, prepareEffect } from "../sounds";
import { random, seeded } from "../utilities/random";
import { reducedMotion } from "../utilities/reducedMotion";
import "./Game.css";

// Prezentacja drużyn (TeamIntro) przed grą: na razie wyłączona, true ją przywraca
const SHOW_TEAM_INTRO = false;
const TeamIntro = SHOW_TEAM_INTRO ? lazy(() => import("./TeamIntro")) : null;

// Szemrany: ruchy na żetonach, patentach i naukowcach, których u innych graczy nie widać
const SECRET_MOVES = new Set(["upgrade", "flip", "forge", "coffee", "rest", "spin", "buy"]);

// Dokąd leci patent przegrany w kasynie: na zakładkę rynku, a gdy okno jest zamknięte, na przycisk kasyna
const MARKET_SPOT = ".casino__tab--market, .game:not(:has(.casino)) .casino-button";

// Ruchy możliwe tylko w swojej turze; do odpowiedzi serwera gracz nie zrobi następnego
const TURN_ACTS = new Set(["place", "bonus", "coffee", "rest", "end", "timeup"]);
const NO_ACTS = [];

// Na tyle klocków jednego wynalazcy losuje się, czy wypadną (Kredyt senny)
const SLIP_DRAWS = 32;

const screenCenter = () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

// Id zdobytej nagrody: przedmiotu albo wynalazku (patentu)
const rewardId = (reward) => (reward.type === "invention" ? reward.invention.id : reward.item.id);

// Id efektów i wpisów w odrzuconych
let nextEffectId = 1;
const uniqueEffectId = () => `fx-${nextEffectId++}`;

// teams: drużyna każdego gracza; bots: czy na danym miejscu gra bot (pierwszy to człowiek);
// eras: numery er w rozgrywce, rosnąco; botLevel: "easy" | "hard", wspólny dla wszystkich botów
// turnTime: ile sekund ma gracz na turę, null = bez limitu
// quick: szybka gra (mało wynalazków, ulepszenia po erze, punkty za udziały)
// crafting: działa kuźnia ulepszeń (funkcja eksperymentalna)
// shady: Szemrany, naukowcy, przedmioty i patenty innych graczy są zabite dechami
// eureka: wymagania i żetony-nagrody wynalazków są ukryte, klocki wkłada się w ciemno
// shuffle: Przeplatanka, co erę zestawy naukowców przechodzą do innych graczy
// partialQuests: „Częściowe zadanie”, punkty także za pojedyncze statystyki zadania
// noStash: „Brak zmian”, z końcem tury przepadają nieużyte żetony
// gamble: Hazard, na ruletce można postawić patent, a przegrane wykupić za żetony
// groups: tryb drużynowy, numer drużyny każdego gracza; null = każdy gra dla siebie
// professions: profesja każdego gracza (id z data/professions.js); null = gra bez profesji
// Gdy ludzi jest kilku (hotseat), po lewej są wszyscy, a po prawej ten, kto ma turę.
// onReplay: jeszcze raz z tymi samymi ustawieniami (z ekranu końcowego),
// onExit: do menu głównego (z ekranu końcowego i z menu gry pod Esc)
// tutorial: scenariusz (tutorialSteps.jsx) albo undefined w zwykłej grze
// online: gra sieciowa { id, seed, first, seat, names, replay, elapsed }: seat to moje miejsce,
//   first to miejsce, które zaczyna, replay: wracam do trwającej gry (odtwarza się od początku
//   z listy ruchów, bez animacji), elapsed: ile ms już trwa, spectator: tylko oglądam (seat to
//   wtedy -1, a po prawej jest ten, kto ma turę); albo undefined. W sieci każdy ruch idzie na serwer
//   i dopiero gdy wróci z numerem, wykonuje go każdy gracz u siebie, w tej samej kolejności
//   (patrz applyAct i waits).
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
  partialQuests = false,
  noStash = false,
  gamble = false,
  groups = null,
  professions = null,
  tutorial,
  online,
  onReplay,
  onExit,
}) {
  const connection = useOnline();
  const acts = online ? connection.acts : NO_ACTS;
  const spectator = Boolean(online?.spectator);
  // Wyjście w trakcie gry: gracz do menu głównego, a obserwujący z powrotem do listy pokoi
  const leave = spectator ? onReplay : onExit;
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
    createPlayers(teams, bots, online?.names, groups, quick, partialQuests, professions)
  );
  // punkty na starcie, dla wykresu w podsumowaniu
  const [startPoints] = useState(() =>
    Object.fromEntries(players.map((player) => [player.id, getPoints(player).total]))
  );
  const playerOf = (playerId) => players.find((player) => player.id === playerId);
  const seatOf = (playerId) => players.findIndex((player) => player.id === playerId);
  // kolory graczy nie zmieniają się przez całą grę
  const [colorOf] = useState(() => {
    const colors = new Map(players.map(({ id, color }) => [id, color]));
    return (playerId) => colors.get(playerId);
  });
  const [currentIndex, setCurrentIndex] = useState(online?.first ?? 0);
  const [clock] = useState(() => {
    const created = createGameClock();
    if (online?.elapsed) created.match.set(online.elapsed);
    return created;
  });
  const [still] = useState(reducedMotion); // animacje wyłączone w systemie
  // Losowanie: w sieci z ziarna gry i nazwy losowania, więc u wszystkich wychodzi to samo
  const drawFor = (name, draw) => (online ? seeded(`${online.seed}:${name}`, draw) : draw());
  // Ukończony wynalazek zostawia puste pole (null)
  const dealNext = (next) =>
    tutorial
      ? layTutorialBoard(tutorial.boards[eras.indexOf(next)], next)
      : drawFor(next, () => dealEra(next, teams.length, quick, eureka));
  const [era, setEra] = useState(eras[0]);
  const nextEra = eras[eras.indexOf(era) + 1]; // undefined: to ostatnia
  const [board, setBoard] = useState(() => dealNext(eras[0]));
  // Krok tutorialu; lesson: jego zasady (co wolno, czy gra bot, czy era czeka)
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
  const [openInventionId, setOpenInventionId, closeInvention] = useWindow();
  // Ukończony wynalazek, który właśnie wybucha (przed oknem nagród)
  // { invention, player, inventor }: inventor = ten, kto położył ostatni klocek (albo null,
  // gdy wynalazek dokończył żeton z klockami, a gracz nie miał tu wcześniej wynalazcy)
  const [burst, setBurst, closeBurst] = useWindow();
  // Kto ma znacznik Leonarda da Vinci: gracz, który ostatni ukończył wynalazek.
  // Rozstrzyga remisy przy nagrodach (patrz getPickOrder)
  const [leonardoId, setLeonardoId] = useState(null);
  // Patent oglądany w powiększeniu
  const [preview, setPreview, closePreview] = useWindow();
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
  const [wakeOffer, setWakeOffer, closeWakeOffer] = useWindow();
  // Numer tury (rośnie z każdą turą), żeby propozycję pobudki pokazać raz na turę
  const [turnNumber, setTurnNumber] = useState(0);
  // Wynalazki, na których w tej turze pracował już wynalazca. Tylko Udziałowiec gra po tym dalej
  const [placed, setPlaced] = useState([]);
  const [offeredTurn, setOfferedTurn] = useState(-1);
  // Moje świeżo zdobyte nagrody (id): arriving – jeszcze lecą, fresh – podświetlone
  const [arriving, setArriving] = useState([]);
  const [fresh, setFresh] = useState([]);
  // Emotki: czy koło jest otwarte i co właśnie widać przy graczach (patrz EmoteLayer)
  const [emoteWheel, setEmoteWheel, closeEmoteWheel] = useWindow();
  const [emotedIds, setEmotedIds] = useState([]); // kto po emotce czeka na następną
  // Kuźnia: czy okno jest otwarte i ile razy coś z niej trafiło do mojego ekwipunku
  const [forgeOpen, setForgeOpen, closeForge] = useWindow();
  const [forgedCount, setForgedCount] = useState(0);
  // Kasyno: czy okno jest otwarte i moje ostatnie zakręcenie { id, patent, pocket, outcome, token,
  // before: moje patenty sprzed wyniku, settled: piłka już leży, więc wynik widać }
  const [casinoOpen, setCasinoOpen] = useState(false);
  const [spin, setSpin] = useState(null);
  const [market, setMarket] = useState([]); // patenty przegrane przez wszystkich, do wykupienia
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
  const [bonus, setBonus, closeBonus] = useWindow();
  const gameRef = useRef(null);

  // Podgląd wynalazcy (mojego albo innego gracza): jego id
  const [inventorPreviewId, setInventorPreviewId, closeInventorPreview] = useWindow();

  // Lista punktów zwycięstwa: id gracza, którego dotyczy
  const [pointsOwnerId, setPointsOwnerId, closePoints] = useWindow();
  const pointsOwner = playerOf(pointsOwnerId);

  // Certyfikat z zasadami profesji: id gracza, który ją ma
  const [professionOwnerId, setProfessionOwnerId, closeProfession] = useWindow();
  const professionOwner = playerOf(professionOwnerId);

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
  const timing = dealTiming(deal, board.length);
  useTimeout(!showIntro && dealing, () => setDeal(null), still || replaying ? 0 : timing.duration, deal?.key);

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
    if (showIntro || !deal || replaying || still) return undefined;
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
  const startNextEra = () => {
    let passed;
    if (shuffle) {
      const sources = drawFor(`shuffle:${nextEra}`, () => drawPassing(players.length));
      setPlayers((current) => passInventors(current, sources));
      passed = players.map((to, i) => ({ from: players[sources[i]], to }));
    }
    setEraEnding(false);
    setEra(nextEra);
    setBoard(dealNext(nextEra));
    setDeal({ key: Date.now(), entrance: false, passed });
  };

  // Dogrywka po ostatniej erze, przed podliczeniem: null albo miejsca (indeksy) ludzi,
  // którzy mają jeszcze swój czas na żetony; pierwszy z nich właśnie go wykorzystuje
  // (w sieci wszyscy naraz, każdy u siebie)
  const [lastCall, setLastCall] = useState(null);
  const [callEnded, setCallEnded] = useState(false); // w sieci: boty skończyły dogrywkę
  const [callSent, setCallSent] = useState(false); // w sieci: moje "Gotowe" jest wysłane
  const [timedOutSeat, setTimedOutSeat] = useState(null); // komu minął już czas dogrywki
  const openLastCall = (seats) => {
    clock.turn.reset();
    setLastCall(seats);
    if (seats.length > 0 && !online) setCurrentIndex(seats[0]);
  };

  // Era się skończyła: w szybkiej grze najpierw ulepszenia, potem zapis statystyk i kolejna era,
  // a po ostatniej dogrywka
  const [eraOver, setEraOver] = useState(false);
  // Żetony dla ostatniego gracza albo przegrywającej drużyny, widoczne na pasku nad stołem
  const [help, setHelp] = useState(null);
  // Zwykła gra: miejsca (indeksy) ostatnich graczy, znane od końca ery do wyboru żetonów
  const [lastPlaces, setLastPlaces] = useState([]);
  // Tryb drużynowy: po jednym losowym żetonie
  const drawTeamHelp = ({ ids, group }) => {
    const items = drawFor(`help:${nextEra}`, () =>
      drawRandom(eraTokens(nextEra, boardSize(players.length, quick)), ids.length).map((type) =>
        newToken(itemOf(type))
      )
    );
    return { group, gifts: ids.map((playerId, i) => ({ playerId, items: [items[i]] })) };
  };
  // Co jeszcze da się zrobić przed podliczeniem: użyć żetonów, postawić patent w kasynie
  // albo coś dostać lub oddać w drużynie
  const hasLastMoves = (player) =>
    player.equipment.length > 0 ||
    (gamble && player.inventions.length > 0) ||
    players.some((other) => isMate(player, other));
  const saveRound = () => setRounds([...rounds, snapshotEra(era, players, tally)]);
  const leaveEra = () => {
    if (nextEra !== undefined) {
      saveRound();
      startNextEra();
      return;
    }
    openLastCall(
      players.flatMap((player, seat) => (!player.isBot && (online || hasLastMoves(player)) ? [seat] : []))
    );
  };
  // Szybka gra: ulepszenia po każdej erze. Zwykła gra: ostatni gracze wybierają żetony
  const choice = {
    era, players, online, halted,
    clock: clock.pick,
    leads: isDriver,
    ready: caughtUp,
    // bez limitu tury przy jednym ekranie nikt nie pogania, a w sieci nie można czekać bez końca
    limited: Boolean(online || turnTime),
  };
  const growth = useEraChoice({
    ...choice,
    time: GROWTH_TIME,
    botDelay: GROWTH_BOT,
    endDelay: replaying ? 0 : GROWTH_END,
    send: (seat, upgrades) => act({ type: "growth", seat, era, upgrades }),
    complete: (seat, picks) => picks,
    forBot: (seat) => decideGrowth(players[seat], nextEra === undefined ? [] : eraPool(nextEra), botLevel),
    forAbsent: () => [],
    onEnd: leaveEra,
  });
  const helpItems = HELP_TYPES.map(itemOf);
  const chooseHelpFor = (seat) =>
    chooseHelp({
      player: players[seat],
      items: helpItems,
      eraInventions: eraPool(nextEra),
      level: botLevel,
      crafting,
    });
  const helping = useEraChoice({
    ...choice,
    time: HELP_TIME,
    botDelay: HELP_BOT,
    endDelay: replaying ? 0 : HELP_SHOW, // chwila, żeby było widać, co kto wybrał
    send: (seat, tokens) => act({ type: "help", seat, era, tokens }),
    // to, czego gracz nie wybrał, dobiera się samo
    complete: (seat, picks) => [...new Set([...picks, ...chooseHelpFor(seat)])].slice(0, HELP_CHOICE),
    forBot: chooseHelpFor,
    forAbsent: chooseHelpFor,
    onEnd: () => {
      setHelp(null);
      leaveEra();
    },
  });
  const choosing = growth.waiting || helping.waiting;
  const closeEra = () => {
    setEraOver(false);
    setHelp(null);
    if (lastPlaces.length === 0 && !quick) {
      leaveEra();
      return;
    }
    closeWindows();
    if (lastPlaces.length > 0) {
      helping.open(lastPlaces);
      setLastPlaces([]);
    } else growth.open(players.map((_, seat) => seat));
  };
  // w tutorialu następna era czeka, aż gracz przeczyta o tej skończonej
  useTimeout(eraOver && !lesson?.hold, closeEra, 0);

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
  const isHuman = (playerId) => !playerOf(playerId).isBot;
  // Przy ekranie gra kilka osób
  const hotseat = !online && players.filter((player) => !player.isBot).length > 1;
  // Kto jest w dużym panelu po prawej w danej turze: człowiek, który ją ma,
  // a w turze bota ostatni człowiek przed nim
  // (w sieci zawsze ja, a u obserwującego ten, kto ma turę)
  const panelIdAt = (turnIndex) => {
    if (spectator) return players[turnIndex].id;
    if (online) return players[online.seat].id;
    let index = turnIndex;
    while (players[index].isBot) index = (index - 1 + players.length) % players.length;
    return players[index].id;
  };
  const myId = panelIdAt(currentIndex);
  const sent = sentTurn === turnNumber;
  const isMyTurn = !spectator && activePlayerId === myId && restingId === null && !sent;
  // Czy tym graczem gra ktoś przy tym ekranie
  const isMine = (playerId) => (online ? !spectator && playerId === myId : isHuman(playerId));
  // Dokąd lecą rzeczy tego gracza: do panelu po prawej czy na jego kartę po lewej (obserwujący
  // ma po lewej wszystkich, a panel po prawej zmienia się u niego co turę)
  const inMyPanel = (playerId) => !spectator && playerId === myId;

  // Pozostali gracze w kolejności tur, zaczynając od następnego po mnie
  const myIndex = seatOf(myId);
  const me = players[myIndex];
  const opponents = [
    ...players.slice(myIndex + 1),
    ...players.slice(0, myIndex),
  ];

  // Gdy ludzi jest kilku albo tylko oglądam, lista jest stała: wszyscy, w kolejności tur
  const listed = hotseat || spectator ? players : opponents;

  // Tryb drużynowy: suma punktów drużyny gracza
  const teamScoreOf = ({ group }) => (group === null ? null : teamPoints(players, group));
  const hasMates = !spectator && players.some((player) => isMate(me, player));
  // Szemrany: czyi naukowcy i rzeczy są przede mną zabite dechami. Przed obserwującym wszyscy,
  // żeby nikomu nie podpowiadał
  const hidesStash = (player) => shady && (spectator || (player.id !== myId && !isMate(me, player)));
  const isSecretMove = (player, type) => SECRET_MOVES.has(type) && hidesStash(player);

  // Eureka, moje notatki na kartach: { [id gracza]: { [id wynalazku]: patrz notes.js } }
  const [notes, setNotes] = useState(() => loadNotes(online?.id));
  const myNotes = (!spectator && notes[myId]) || {};
  const changeNote = (inventionId, stat, index, markId) => {
    const next = {
      ...notes,
      [myId]: { ...myNotes, [inventionId]: toggleNote(myNotes[inventionId], stat, index, markId) },
    };
    setNotes(next);
    if (online) saveNotes(online.id, next);
  };
  // Co weszło z klocków włożonych w ciemno: z moich w okienku { title, color, entries },
  // a z cudzych na pasku nad stołem { player, notice }
  const [blindResult, setBlindResult] = useState(null);
  const [blindNotice, setBlindNotice] = useState(null);
  useTimeout(blindResult !== null, () => setBlindResult(null), BLIND_SHOW, blindResult);
  useTimeout(blindNotice !== null, () => setBlindNotice(null), BLIND_SHOW, blindNotice);
  const showBlindResult = (player, invention, stats, slipped) => {
    if (!invention.secret || replaying) return;
    const title = inventionTitle(invention);
    const entries = blindEntries(invention, stats, slipped);
    if (isMine(player.id)) setBlindResult({ title, color: player.color, entries });
    else setBlindNotice({ player, notice: { key: uniqueEffectId(), type: "blind", title, entries } });
  };

  /* ---------- Tury ---------- */

  // Następny gracz zaczyna turę. Jeśli śpią wszyscy jego wynalazcy, tura idzie na ich
  // obudzenie (patrz efekt odpoczynku niżej), chyba że ma kawę: wtedy sam decyduje,
  // czy ją wypić (człowiek w oknie pobudki, bot w decideBotMove).
  const advanceTurn = (fromIndex) => {
    const nextIndex = (fromIndex + 1) % players.length;
    setCurrentIndex(nextIndex);
    setTurnNumber((n) => n + 1);
    setPlaced([]);
    // Eureka: z każdą turą widać jedno wymagane pole więcej
    if (eureka) {
      const draws = drawFor(`reveal:${turnNumber}`, () => [random(), random()]);
      setBoard((current) => revealSlot(current, draws));
    }
    if (noStash) expireItems(players[fromIndex]);
    const next = players[nextIndex];
    if (allAsleep(next) && !coffeeOf(next)) setResting({ id: next.id, reason: "all" });
  };
  const endTurn = () => advanceTurn(currentIndex);

  // Brak zmian: nieużyte żetony przepadają razem z turą. Nagrody za wynalazek ukończony tym ruchem
  // jeszcze tu nie wpadły (finishRound), więc zostają do końca następnej tury gracza
  function expireItems(player) {
    const items = expiringItems(player);
    if (items.length === 0) return;
    setPlayers((current) => dropItems(current, player.id, items));
    if (hidesStash(player)) return;
    if (isMine(player.id)) playEffect(SOUNDS.discardToken);
    items.forEach((item) =>
      addEffect({ type: "spent", item, color: player.color, entry: { kind: "item", item, color: player.color } })
    );
  }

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
  // (w Szemranym u innych graczy nie widać, że to pobudka)
  const secretRest = restingId !== null && hidesStash(playerOf(restingId));
  const wakeResting = useEffectEvent(() => {
    const player = playerOf(restingId);
    if (!secretRest) wakeTiles(player.inventors.map((inventor) => inventor.id));
    setPlayers((current) => wakeAll(current, restingId));
  });
  const finishRest = useEffectEvent(() => {
    setResting(null);
    advanceTurn(seatOf(restingId));
  });
  const restTime = useRef(REST_SHOW);
  useEffect(() => {
    const show = secretRest ? SECRET_REST : REST_SHOW;
    restTime.current = behind ? catchUpStep : show;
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
    const mine = !spectator && player.id === myId;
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

  const addDiscard = useCallback(
    ({ entry, id }) => setDiscard((current) => [{ ...entry, id }, ...current].slice(0, DISCARD_SLOTS)),
    []
  );
  // Nagroda doleciała: pojawia się (podświetlona) w ekwipunku
  const landEffect = useCallback(({ arrivingId }) => {
    if (!arrivingId) return;
    setArriving((current) => current.filter((id) => id !== arrivingId));
    setFresh((current) => [...current, arrivingId]);
  }, []);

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

  // Efekt skończony: zgnieciony element i zapieczętowany żeton lądują w odrzuconych
  const finishEffect = useCallback(
    (effect) => {
      setEffects((current) => current.filter((e) => e.id !== effect.id));
      landEffect(effect);
      if (effect.entry) addDiscard(effect);
    },
    [landEffect, addDiscard]
  );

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
    const player = playerOf(finisherId);
    const inventor = invention.lastInventors?.[finisherId] ?? null;
    const done = { ...invention, inventedBy: inventor?.name ?? player.name };
    // w sieci mogę akurat coś oglądać, a wybuch i nagrody widzą wszyscy
    if (online) closeWindows();
    setLeonardoId(finisherId);
    count(finisherId, "finished");
    if (!behind) setBurst({ invention: done, player, inventor });
    const nobel = canWinNobel(player, leonardoId, era) && {
      playerId: finisherId,
      era,
      points: drawFor(`leonardo:${invention.id}`, () => drawNobelPoints(quick)),
    };
    setRewardRound({ ...startRewardRound(done, finisherId, players), endsTurn, ...(nobel && { nobel }) });
  };

  // Kredyt senny: co wypadnie ospałemu z tego, co wkłada. Liczby losują się raz na turę, bo ten sam
  // wynik pokazuje najpierw animacja, a potem liczy ruch
  const slipDraws = useRef({ turn: -1, draws: [] });
  const slipsOf = (inventor, contribution) => {
    if (!inventor.tired) return null;
    if (slipDraws.current.turn !== turnNumber) {
      const draws = drawFor(`slip:${turnNumber}`, () => Array.from({ length: SLIP_DRAWS }, random));
      slipDraws.current = { turn: turnNumber, draws };
    }
    return slippedBlocks(inventor, contribution, slipDraws.current.draws);
  };

  // Czy po tym włożeniu klocków tura trwa dalej: Udziałowiec raz na erę może użyć jeszcze kogoś na innym
  // wynalazku, a żeton klocków dołoży w każdej turze. Wtedy sam kończy ją przyciskiem.
  // Koniec ery zawsze kończy też turę
  const playsOn = (player, nextBoard, used) => {
    const left = nextBoard.filter((invention) => invention && !isInventionComplete(invention));
    const eraEnds = left.length <= 1 && left.length < nextBoard.filter(Boolean).length;
    if (eraEnds || !hasProfession(player, "shareholder")) return false;
    const has = (action) => player.equipment.some((item) => getItemAction(item) === action);
    return (
      has("bonus") ||
      (canUseMore(player, used, era) && (canAnyoneContribute(player, left, used) || has("coffee")))
    );
  };

  // Aktywny gracz wkłada klocki wybranego wynalazcy. Jeśli zapełnił ostatnie pola,
  // zaczyna się podział nagród (tura skończy się po nim), a jeśli nie, od razu kolejna tura.
  // loss: którą statystykę traci za to wynalazca (Kredyt senny)
  const placeInventor = (inventionId, inventor, loss) => {
    const player = players[currentIndex];
    const before = board.find((item) => item?.id === inventionId);
    const power = powerOf(inventor);
    const contribution = getContribution(before, power);
    const slipped = slipsOf(inventor, contribution);
    // wynalazek pamięta, który wynalazca każdego gracza pracował przy nim ostatni
    const nextBoard = placeBlocks(board, inventionId, activePlayerId, power, slipped).map(
      (entry) =>
        entry?.id === inventionId
          ? { ...entry, lastInventors: { ...entry.lastInventors, [activePlayerId]: inventor } }
          : entry
    );
    const invention = nextBoard.find((item) => item?.id === inventionId);
    count(activePlayerId, "blocks", contributionSize(contribution) - contributionSize(slipped ?? []));
    setBoard(nextBoard);
    closeInvention();
    // użyty wynalazca idzie spać (płytka się obraca)
    const used = [...placed, inventionId];
    const work = (current) =>
      noteDoubleMove(tireInventor(current, player.id, inventor.id, loss), player.id, used, era);
    const [after] = work([player]);
    if (after.inventors.find(({ id }) => id === inventor.id).asleep) playEffect(SOUNDS.inventorSleep);
    setPlayers(work);
    setPlaced(used);
    const goesOn = playsOn(after, nextBoard, used);
    if (slipped) setBotNotice((notice) => notice && { ...notice, slipped: contributionSize(slipped) });

    if (isInventionComplete(invention)) {
      completeInvention(invention, activePlayerId, !goesOn);
      return;
    }
    showBlindResult(player, before, power, slipped);
    if (goesOn) return;
    // po klockach bota (i gracza z sieci) chwila przerwy, żeby było widać, co się zmieniło
    if (!isMine(activePlayerId)) setTurnGap(true);
    else endTurn();
  };

  // Miejsce, do którego lecą rzeczy gracza (data-loot-target); inPanel: do dużego panelu po prawej
  const bagOf = (playerId, tab, inPanel = inMyPanel(playerId)) =>
    `[data-loot-target="${inPanel ? `me-${tab}` : `player-${playerId}`}"]`;

  // Nagroda (żeton albo wynalazek) leci ze środka ekranu do ekwipunku gracza
  const flyReward = (playerId, reward, { index = 0.5, delay = 0, inPanel } = {}) =>
    addEffect({
      type: "loot",
      reward,
      color: colorOf(playerId),
      index,
      delay,
      target: bagOf(playerId, reward.type === "invention" ? "patents" : "items", inPanel),
      arrivingId: isMine(playerId) ? rewardId(reward) : undefined,
    });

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
      left.length <= 1 && nextEra !== undefined && !tutorial
        ? getHelp(giveRewards(players, round), quick)
        : null;
    const helped = needy && needy.group !== null ? drawTeamHelp(needy) : null;
    if (needy && !helped) setLastPlaces(needy.ids.map(seatOf));
    setPlayers((current) => giveItems(giveRewards(current, round), helped?.gifts ?? []));
    setBoard((current) => removeFromBoard(current, round.invention.id));
    setRewardRound(null);
    // bot, który ukończył wynalazek (ma teraz Leonarda), czasem się cieszy
    const finisher = playerOf(leonardoId);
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
    let panelId = turnEnds ? panelIdAt((currentIndex + 1) % players.length) : myId;
    if (spectator) panelId = null;
    won.forEach((reward, i) => {
      const ownerId = round.picks[reward.id];
      flyReward(ownerId, reward, { index: i, delay: i * 220, inPanel: ownerId === panelId });
    });
    // Nobel: punkty za Leonarda lecą razem z nagrodami
    if (round.nobel) flyPoints(round.nobel.playerId, round.nobel.points, won.length * 220, won.length);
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
      const pause = (nextEra === undefined ? FINALE_DELAY : NEXT_ERA_DELAY) + (helped ? HELP_SHOW : 0);
      if (helped) showHelp(helped, panelId, discardAt);
      left.forEach((invention) => {
        setTimeout(() => setBoard((current) => removeFromBoard(current, invention.id)), discardAt);
        crumpleToDiscard({ kind: "invention", invention }, discardAt);
      });
      setTimeout(() => setEraOver(true), replaying ? 0 : discardAt + pause);
    }
    // po ostatnim wynalazku ostatniej ery nikt już nie zaczyna tury
    const gameEnds = left.length <= 1 && nextEra === undefined;
    if (turnEnds && !gameEnds) endTurn();
  };

  // Pomoc po erze: komunikat nad stołem, a żetony lecą do ekwipunków
  function showHelp({ group, gifts }, panelId, delay) {
    if (!replaying) {
      setHelp({
        player: playerOf(gifts[0].playerId),
        notice: {
          key: `help-${era}-${gifts[0].playerId}`,
          type: "help",
          group,
          gifts: gifts.map(({ playerId, items }) => {
            const { name, color } = playerOf(playerId);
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
      flyReward(playerId, { type: "item", item }, {
        index: i - flights.length / 2 + 1, // równo po obu stronach środka
        delay: delay + i * 220,
        inPanel: playerId === panelId,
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
    if (hidesStash(player)) {
      setPlayers((current) => spendItem(wakeAll(current, player.id), player.id, item.id));
      count(player.id, "items");
      return;
    }
    const sleeping = player.inventors.filter(needsWaking).map((i) => i.id);
    const targets =
      inMyPanel(player.id) ? sleeping.map(tileRect).filter(Boolean) : [panelRect(player)];
    addEffect({ type: "coffee", item, targets, from: point });
    setPlayers((current) => wakeAll(current, player.id));
    wakeTiles(sleeping);
    // pusta filiżanka leci do odrzuconych, kiedy kawa się rozleje
    spendPlayerItem(player, item, 1300);
  };

  // Kawa bez przeciągania (z okna pobudki albo z menu żetonu): rozlewa się nad wynalazcami
  const drinkCoffeeHere = (item) => {
    const area = document.querySelector("[data-drop-inventors]");
    act({ type: "coffee", itemId: item.id }, area ? centerOf(area) : screenCenter());
  };

  const someAsleep = me.inventors.some(needsWaking);
  const myCoffee = coffeeOf(me);

  // Pobudka kosztem tury: baner, wszyscy wstają, tura przechodzi dalej
  const restNow = () => {
    closeWakeOffer();
    act({ type: "rest" });
  };

  // Dwa dowolne klocki: dokładane bez końca tury
  const placeBonusBlocks = (player, inventionId, item, contribution) => {
    const nextBoard = placeBlocks(board, inventionId, player.id, contribution);
    const invention = nextBoard.find((entry) => entry?.id === inventionId);
    setBoard(nextBoard);
    closeBonus();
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
      inventor = me.inventors.find(needsWaking) ?? me.inventors[0];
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
  const panelOf = (player) =>
    document.querySelector(`[data-loot-target="player-${player.id}"]`) ??
    document.querySelector(".game-me") ??
    document.body;
  const panelRect = (player) => panelOf(player).getBoundingClientRect();
  const panelCenter = (player) => centerOf(panelOf(player));

  // Wynalazca osiągnął Nirwanę: rozkwit nad jego kartą, a reszta zespołu się budzi
  const showNirvana = (player, { id, name }) => {
    wakeTiles(player.inventors.filter(needsWaking).map((inventor) => inventor.id));
    playEffect(SOUNDS.nirvana);
    addEffect({
      type: "nirvana",
      name: inventorName(name),
      rect: (inMyPanel(player.id) && tileRect(id)) || panelRect(player),
    });
  };

  // Podnosi statystykę wynalazcy i zużywa żeton. where: miejsca na ekranie dla efektu
  // where: gdzie na ekranie pokazać efekt; bez tego (bot) widać tylko zmianę na jego karcie
  const applyUpgrade = (player, item, inventorId, statIndex, where) => {
    setPlayers((current) =>
      spendItem(upgradeInventor(current, player.id, inventorId, statIndex), player.id, item.id)
    );
    count(player.id, "items");
    if (hidesStash(player)) return;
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

    // to ulepszenie dopełniło zadanie (albo jego część): punkty dla gracza
    const inventorOf = ([{ inventors }]) => inventors.find(({ id }) => id === inventorId);
    const before = inventorOf([player]);
    const after = inventorOf(upgradeInventor([player], player.id, inventorId, statIndex));
    const won = questPoints(after) - questPoints(before);
    if (won > 0) flyPoints(player.id, won, 900);
    if (isNirvana(after) && !isNirvana(before)) showNirvana(player, after);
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
      const sent = item.kind === "patent" ? { inventionId: item.id } : { itemId: item.id };
      act({ type: "gift", to: seatOf(hover.playerId), era, ...sent });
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

  // okna, które gracz zamyka sam
  const myWindow =
    preview || previewOwner || pointsOwner || professionOwner || openInventionId || bonus || wakeOffer || emoteWheel ||
    forgeOpen || casinoOpen;
  const windowOpen = Boolean(
    myWindow || (online && halted) || burst || dealing || growth.seats || helping.seats || finale ||
      paused || restingId !== null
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
    const hasWindow = myWindow || document.querySelector(".game-item-menu, .gramophone__slider");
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
  const cannotPlace = isMyTurn && !tableClosed && placed.length === 0 && !canAnyoneContribute(me, board);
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
    closeEmoteWheel();
    showEmote(me, emote);
    if (online) sendEmote(online.seat, emote);
    setEmotedIds((current) => [...current, myId]);
    setTimeout(() => setEmotedIds((current) => current.filter((id) => id !== myId)), EMOTE_PAUSE);
  };
  const canEmote = !spectator && !emoteWait && !isBlocked && !dragging && !tutorial;
  useShortcut(canEmote, isEmoteKey, () => setEmoteWheel(true));

  // Kuźnia (klawisz C) i kasyno (klawisz H): tak samo, także poza swoją turą i w dogrywce,
  // dopóki gracz nie powie w niej, że gotowe
  const callDone = lastCall !== null && (online ? callSent : lastCall.length === 0);
  const canCraft = !tutorial && !spectator && !isBlocked && !dragging && !callDone;
  const canForge = crafting && canCraft;
  const canGamble = gamble && canCraft;
  useShortcut(canForge, isForgeKey, () => setForgeOpen(true));
  useShortcut(canGamble, isCasinoKey, () => setCasinoOpen(true));

  // Skutek zakręcenia na ekranie: punkty albo żeton lecą do gracza, a stracony patent na rynek
  const showSpin = (player, { patent, outcome, token }) => {
    if (outcome === "double") flyPoints(player.id, inventionPoints(patent), 0);
    else if (outcome === "token") flyReward(player.id, { type: "item", item: token });
    else {
      addEffect({
        type: "loot",
        reward: { type: "invention", invention: patent },
        color: player.color,
        index: 0.5,
        target: MARKET_SPOT,
      });
    }
  };
  const spinNotice = ({ id, patent, outcome, token }) => ({
    key: id,
    type: "spin",
    title: inventionTitle(patent),
    outcome,
    item: token,
  });
  // Piłka się zatrzymała (albo gracz zamknął okno wcześniej): dopiero teraz widać, co się stało
  const spinning = spin !== null && !spin.settled;
  // Dopóki się kręci, wyniku nie zdradzają ani moje patenty, ani rynek
  const shownMe = spinning
    ? { ...me, inventions: [...spin.before, ...me.inventions.filter(({ id }) => !spin.before.some((entry) => entry.id === id))] }
    : me;
  const lots = spinning ? market.filter(({ id }) => id !== spin.patent.id) : market;
  const finishSpin = () => {
    setSpin({ ...spin, settled: true });
    playEffect(spin.outcome === "lose" ? EMOTE_SOUNDS.laugh : SOUNDS.itemGet);
    showSpin(me, spin);
  };
  useTimeout(spinning, finishSpin, still ? 0 : SPIN_TIME, spin?.id);
  const closeCasino = () => {
    setCasinoOpen(false);
    if (spinning) {
      finishSpin();
      setRemoteNotice({ player: me, notice: spinNotice(spin) });
    }
    setSpin(null);
  };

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
  const gapTime = eureka ? AFTER_BLIND : AFTER_BOT;
  useTimeout(
    turnGap && (isOnline || !halted),
    () => {
      setTurnGap(false);
      endTurn();
    },
    behind ? catchUpStep : gapTime
  );

  // Komu właśnie skończył się czas (napis na chwilę): { name, color, sleeper }
  // sleeper: wynalazca, który przez to zasnął (null, gdy wszyscy już spali)
  const [timeUp, setTimeUp] = useState(null);
  useTimeout(timeUp !== null, () => setTimeUp(null), TIME_UP_SHOW, timeUp);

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
    if (turnFlash) ringTurn();
  }, [turnFlash, turnNumber]);
  useTimeout(turnFlash, () => setFlashedTurn(turnNumber), TURN_FLASH, turnNumber);

  // Propozycja pobudki (patrz isStuck) czeka, aż zejdzie zabarwienie
  const shouldOffer = !tutorial && isStuck && !turnFlash && !isBlocked && !dragging && offeredTurn !== turnNumber;
  // chwila, żeby gracz zobaczył planszę, zanim wyskoczy okno
  useTimeout(
    shouldOffer,
    () => {
      setOfferedTurn(turnNumber);
      setWakeOffer({ reason: "stuck" });
    },
    700
  );

  const turnRunning = turnOpen && flashedTurn === turnNumber && !tutorial;

  // Koniec czasu: tura przepada, a wszystko, co gracz miał otwarte, się zamyka
  const closeWindows = () => {
    cancelDrag();
    closeInvention();
    closeBonus();
    closeWakeOffer();
    closeEmoteWheel();
    closeForge();
    if (casinoOpen) closeCasino();
    closePreview();
    closeInventorPreview();
    closePoints();
    closeProfession();
  };
  // Bota nie trzeba pilnować: sam się spieszy (hurry w planBotMove).
  // W sieci każdy pilnuje swojego czasu, a prowadzący tylko tych, którzy przestali odpowiadać.
  let limitMs = turnTime && !players[currentIndex].isBot ? turnTime * 1000 : null;
  if (limitMs && !isMine(activePlayerId)) limitMs = isDriver ? limitMs + IDLE_GRACE : null;
  useEffect(() => clock.turn.reset(), [turnNumber, clock]);
  useCountdown(clock.turn, turnRunning, () => act({ type: "timeup", seat: currentIndex }), limitMs, turnNumber);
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
    setBlindNotice(null);
    const notice = noticeOf(move, activePlayer, board, turnNumber);
    setBotNotice(hidesStash(activePlayer) ? { ...notice, inventor: undefined } : notice);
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
    // (a gdy przepadają z końcem tury, od razu)
    activePlayer.equipment.forEach(({ id }) => {
      if (!heldSince.current.has(id)) heldSince.current.set(id, turnNumber);
    });
    const idle = activePlayer.equipment
      .map(({ id }) => id)
      .filter((id) => noStash || turnNumber - heldSince.current.get(id) >= GIFT_AFTER * players.length);
    const move = decideBotMove({
      crafting,
      era,
      idle,
      player: activePlayer,
      players,
      board,
      eraInventions: eraPool(era),
      level: botLevel,
      expiring: noStash,
      gamble,
      market: lots,
      placed,
      leonardoId,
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
  const runBotMove = () => {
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
    if (isSecretMove(activePlayer, move.type)) botWait.current = BOT_THINK;
    else if (["upgrade", "forge", "spin", "buy"].includes(move.type)) botWait.current = BOT_UPGRADE_SHOW;
    else if (move.type === "flip" || move.type === "coffee") botWait.current = BOT_THINK;

    if (move.type === "upgrade") {
      applyUpgrade(activePlayer, move.item, move.inventorId, move.statIndex);
    } else if (move.type === "flip") {
      setPlayers((current) => flipItem(current, activePlayer.id, move.item.id));
    } else if (move.type === "forge") {
      forgeTokens(activePlayer, move.item, move.other);
    } else if (move.type === "spin") {
      spinPatent(activePlayer, move.patent);
    } else if (move.type === "buy") {
      // przy jednym komputerze człowiek mógł go w tym czasie sam wykupić
      if (market.includes(move.patent)) takeFromMarket(activePlayer, move.patent, move.items);
    } else if (move.type === "coffee") {
      drinkCoffee(activePlayer, move.item, panelCenter(activePlayer));
    } else if (move.type === "rest") {
      setResting({
        id: activePlayer.id,
        reason: allAsleep(activePlayer) ? "all" : "voluntary",
      });
    } else endTurn();
  };
  // jak długo widać zapowiedź; kto został w tyle za innymi, ogląda ją krócej
  let showFor = activePlayer.isBot ? BOT_ACT : REMOTE_ACT;
  if (botMove && isSecretMove(activePlayer, botMove.type)) showFor = SECRET_ACT;
  if (behind) showFor = catchUpStep;
  useTimeout(botCanMove && botMove !== null, runBotMove, showFor, botMove);
  useEffect(() => {
    if (!botCanPlan) return undefined;
    const timer = setTimeout(planBotMove, botWait.current);
    return () => clearTimeout(timer);
  }, [botCanPlan, botStep, turnNumber]);

  // Klocki bota lecą z jego karty na pola wynalazku na stole
  const soulsRef = useRef(null);
  const launchBotBlocks = useEffectEvent(() => {
    if (behind) return catchUpStep;
    // do ukrytego wynalazku leci po jednym do ikony każdej użytej statystyki: co weszło, okaże się potem
    const card = `[data-drop-invention="${botFlight.inventionId}"]`;
    const tried = botFlight.contribution ?? powerOf(botFlight.inventor);
    const slots = eureka
      ? [...document.querySelectorAll(`${card} .invention-card__icon`)].filter((_, i) => tried[i] > 0)
      : document.querySelectorAll(`${card} [data-state="preview"]`);
    if (still || slots.length === 0) return 300;
    // klocki ospałego kładą się na pola, a potem część wypada
    const invention = board.find((entry) => entry?.id === botFlight.inventionId);
    const contribution = getContribution(invention, tried);
    const slips = botFlight.inventor && !eureka ? slipsOf(botFlight.inventor, contribution) : null;
    const falling = fallingBlocks(contribution, slips);
    const panel = panelRect(activePlayer);
    const from = { x: panel.left + panel.width / 2, y: panel.top + Math.min(panel.height / 2, 70) };
    slots.forEach((slot, i) => {
      slot.classList.add("invention-card__slot--awaiting");
      launchSoul(soulsRef.current, from, centerOf(slot), activePlayer.color, i * SOUL_STAGGER, () => {
        slot.classList.remove("invention-card__slot--awaiting");
        slot.classList.add("invention-card__slot--landed");
        // klasa jest tylko na błysk: pole zostaje na stole
        setTimeout(() => slot.classList.remove("invention-card__slot--landed"), 700);
        if (falling[i]) dropBlock(soulsRef.current, slot, activePlayer.color);
      });
    });
    setTimeout(
      () => playEffect(SOUNDS.puttingBlocks),
      Math.max(0, SOUL_FLIGHT - SOUNDS.puttingBlocks.peak * 1000)
    );
    return SOUL_FLIGHT + (slots.length - 1) * SOUL_STAGGER + (falling.includes(true) ? BLOCK_FALL : 250);
  });
  const landBotBlocks = useEffectEvent(() => {
    const move = botFlight;
    setBotFlight(null);
    setPlacing(false);
    setBotStep((step) => step + 1);
    if (move.type === "place") {
      botWait.current = BOT_THINK; // Udziałowiec może w tej turze ruszyć się jeszcze raz
      placeInventor(move.inventionId, move.inventor, move.statIndex);
      return;
    }
    botWait.current = eureka ? BOT_UPGRADE_SHOW : BOT_THINK;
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
      seat: seatOf(currentPickerId),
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
  const pickForBot = () => {
    if (rewardRound.pickOrder.length === 1) {
      pick("all");
      return;
    }
    pick(
      chooseBotReward({
        player: playerOf(currentPickerId),
        round: rewardRound,
        board,
        eraInventions: eraPool(era),
        level: botLevel,
        crafting,
      })
    );
  };
  useTimeout(botPicks, pickForBot, BOT_PICK, currentPickerId);

  /* ---------- Wybór po erze ---------- */

  const toggleGrowth = (index, statIndex) =>
    growth.setPicks((current) => {
      const others = current.filter(([i, s]) => i !== index || s !== statIndex);
      if (others.length < current.length) return others;
      return current.length < growthLimit(players[growth.seat]) ? [...current, [index, statIndex]] : current;
    });
  const toggleHelp = (index) =>
    helping.setPicks((current) => {
      if (current.includes(index)) return current.filter((entry) => entry !== index);
      return current.length < HELP_CHOICE ? [...current, index] : current;
    });

  /* ---------- Dogrywka ---------- */

  // Człowiek: ma LAST_CALL sekund albo sam mówi, że gotowe; potem następny człowiek
  const waitingSeats = online ? lastCall?.filter((seat) => !players[seat].isBot) : lastCall;
  const lastSeat = online
    ? (waitingSeats?.find((seat) => seat === online.seat && !callSent) ?? null)
    : (lastCall?.[0] ?? null);
  // w sieci kto nie ma już nic do zrobienia, od razu jest gotowy
  const lastLimit = online && !hasLastMoves(me) ? 0 : LAST_CALL;
  const endLastSeat = () => {
    closeWindows();
    if (online) {
      setCallSent(true);
      act({ type: "lastDone" });
    } else openLastCall(lastCall.slice(1));
  };
  // zegar wyzerował openLastCall; po powrocie z menu gry idzie dalej
  const callRuns = lastSeat !== null && !halted;
  useCountdown(clock.turn, callRuns, () => setTimedOutSeat(lastSeat), lastLimit * 1000, lastSeat);
  // Ruletka puszczona przed końcem czasu kręci się do końca i widać jeszcze jej wynik
  const timedOut = lastSeat !== null && timedOutSeat === lastSeat;
  useTimeout(callRuns && timedOut && !spinning, endLastSeat, spin ? LAST_SPIN : 0, lastSeat);
  // Kto przestał odpowiadać, nie zatrzyma podliczenia
  const callIsOpen = isOnline && lastCall !== null && isDriver && !halted;
  useTimeout(
    callIsOpen,
    () => waitingSeats.forEach((seat) => act({ type: "lastDone", seat })),
    LAST_CALL * 1000 + IDLE_GRACE
  );

  // Boty w tym samym czasie po kolei robią swoje ulepszenia.
  // lastPlan: pierwszy z nich, który ma jeszcze co ulepszyć, i jego ruch
  const lastPlan = (lastCall ? players : [])
    .filter((player) => player.isBot)
    .map((player) => ({ player, move: decideLastUpgrade(player, botLevel, crafting, lots) }))
    .find(({ move }) => move);
  const lastBot = lastPlan?.player;
  const lastBotId = lastBot?.id ?? null;
  // Wykonane ulepszenie zostaje chwilę na widoku, zanim ruszy następne
  const [lastUpgrade, setLastUpgrade] = useState(null);
  const upgradeLastBot = () => {
    const { move } = lastPlan;
    if (online) {
      sendBotMove(seatOf(lastBotId), move);
      return;
    }
    setBotStep((step) => step + 1);
    if (move.type === "flip") {
      setPlayers((current) => flipItem(current, lastBot.id, move.item.id));
      return;
    }
    if (move.type === "forge") forgeTokens(lastBot, move.item, move.other);
    else if (move.type === "buy") takeFromMarket(lastBot, move.patent, move.items);
    else applyUpgrade(lastBot, move.item, move.inventorId, move.statIndex);
    setLastUpgrade({ player: lastBot, notice: noticeOf(move, lastBot, board, turnNumber) });
  };
  useTimeout(lastUpgrade !== null && !halted, () => setLastUpgrade(null), LAST_CALL_SHOW, lastUpgrade);
  useTimeout(
    lastBotId !== null && !lastUpgrade && !halted && isDriver,
    upgradeLastBot,
    LAST_CALL_BOT,
    `${lastBotId}-${botStep}`
  );
  // W sieci prowadzący ogłasza, że boty skończyły: dopiero po ludziach, bo mogą jeszcze wykupić ich patenty
  const botsDone =
    callIsOpen && !callEnded && caughtUp && waitingSeats.length === 0 && lastBotId === null && !lastUpgrade;
  useTimeout(botsDone, () => act({ type: "lastEnd" }), 200);

  // Powiadomienie nad stołem: ruch bota w tej turze, a w dogrywce jego kolejne ulepszenie
  const lastShown =
    lastUpgrade ??
    (!online && lastBot && {
      player: lastBot,
      notice: { ...noticeOf(lastPlan.move, lastBot, board, turnNumber), key: `last-${botStep}` },
    });
  // W sieci: co przed chwilą zrobił z żetonem inny gracz { player, notice }
  const [remoteNotice, setRemoteNotice] = useState(null);
  useTimeout(remoteNotice !== null, () => setRemoteNotice(null), REMOTE_NOTICE, remoteNotice);
  // Zanim ostatni gracz wybierze żetony, na pasku widać, na kogo czekamy
  const helpChoosing = helping.waiting && {
    player: players[helping.seats[0]],
    notice: {
      key: `help-choice-${era}`,
      type: "help",
      group: null,
      gifts: helping.seats.map((seat) => ({ name: players[seat].name, color: players[seat].color, items: [] })),
    },
  };
  // Obserwujący nie widzi okna ulepszeń po erze, więc na pasku ma, na kogo czekają wszyscy
  const growthWait = spectator && growth.waiting && {
    player: players[growth.seats[0]],
    notice: {
      key: `growth-${growth.seats.length}`,
      type: "wait",
      names: growth.seats.map((seat) => players[seat].name),
    },
  };
  // Szemrany: o ruchach na żetonach i naukowcach innych graczy pasek milczy
  const open = (entry) => (entry && !isSecretMove(entry.player, entry.notice.type) ? entry : null);
  // Stół po końcu ery pokazuje tylko to; w dogrywce także kasyno, kuźnię i zakupy innych graczy
  const tableNotice =
    (help || helpChoosing || growthWait || null) ?? open(lastShown) ?? (lastCall ? open(remoteNotice) : null);
  const shown =
    tableNotice ??
    open(remoteNotice) ??
    blindNotice ??
    open(botNotice?.turn === turnNumber && !lastCall && { player: activePlayer, notice: botNotice });
  const botUpgrade = shown?.notice.type === "upgrade" && {
    playerId: shown.player.id,
    inventorId: shown.notice.inventorId,
    statIndex: shown.notice.statIndex,
    // już po ruchu: na karcie jest nowa wartość
    done: lastShown ? Boolean(lastUpgrade) : shown === remoteNotice || !botMove,
  };
  // Kto właśnie coś wykuł: jego karta się rozwija i widać, że żeton tam trafia
  const revealId = shown?.notice.type === "forge" ? shown.player.id : null;

  // Wszyscy skończyli: zapis ostatniej ery i podliczenie punktów
  const lastCallOver =
    waitingSeats?.length === 0 &&
    (online ? callEnded : lastBotId === null) &&
    !lastUpgrade &&
    (Boolean(online) || !halted);
  const startFinale = () => {
    // otwarte podglądy nie mogą zasłaniać finału
    closeWindows();
    setLastCall(null);
    saveRound();
    setFinale("show");
    if (online && !spectator) reportFinished(online.id);
  };
  useTimeout(lastCallOver, startFinale, LAST_CALL_END);

  /* ---------- Ruchy ---------- */

  // Skąd na ekranie wziął się mój żeton (dla efektu), zanim ruch wróci z serwera
  const views = useRef({});

  // Ruch człowieka przy tym ekranie (i bota wybierającego nagrodę). Przy jednym komputerze
  // wykonuje się od razu, a w sieci leci na serwer i wraca do wszystkich w jednej kolejności.
  // view: miejsca na ekranie dla efektu
  function act(action, view) {
    if (spectator) return;
    const full = { seat: myIndex, turn: turnNumber, ...action };
    if (!online) {
      applyAct(full, view);
      return;
    }
    sendAct(full);
    if (full.seat !== online.seat) return;
    if (TURN_ACTS.has(full.type)) setSentTurn(turnNumber);
    const sentIds = sentIdsOf(full);
    if (sentIds.length > 0) {
      views.current[sentIds[0]] = view;
      if (full.type !== "flip") setSentItems((current) => [...current, ...sentIds]);
    }
  }

  // Żetony albo patent, które znikają z ekwipunku, dopóki ruch jest w drodze
  function sentIdsOf({ type, itemId, inventionId, tokens }) {
    if (type === "buy") return tokens;
    const id = itemId ?? (type === "gift" ? inventionId : undefined);
    return id === undefined ? [] : [id];
  }

  // Kuźnia: dwa żetony zamieniają się w jeden, który leci do ekwipunku.
  // Mój dopiero po animacji kucia w oknie (ForgeDialog)
  const forgeTokens = (player, first, second) => {
    const forged = forgedItem(getForgedValue(first, second), first, second);
    setPlayers((current) => forgeItems(current, player.id, [first.id, second.id], forged));
    if (hidesStash(player)) return;
    const mine = isMine(player.id);
    const inPanel = inMyPanel(player.id);
    if (mine) setArriving((current) => [...current, forged.id]);
    if (inPanel) {
      setForgedCount((n) => n + 1);
      document.querySelector(".game-me__equipment")?.scrollIntoView({ block: "nearest" });
    } else playEffect(SOUNDS.forge, { volume: 0.25 });
    const delay = inPanel ? FORGE_TIME : 0;
    if (mine) setTimeout(() => playEffect(SOUNDS.itemGet), delay);
    // żeton i punkty lecą obok siebie
    flyReward(player.id, { type: "item", item: forged }, { index: 0, delay });
    flyPoints(player.id, forged.value, delay, 1);
  };

  // Kasyno: wynik liczy się od razu (w sieci losuje go ziarno gry i numer zakręcenia), ale ja
  // zobaczę go dopiero, gdy zatrzyma się piłka
  const spinPatent = (player, patent) => {
    const { pocket, outcome, value } = drawFor(`spin:${player.id}:${player.spins}`, drawSpin);
    const id = `spin-${player.id}-${player.spins}`;
    const token = outcome === "token" ? { ...itemOf(`upgrade-${value}`), id, flipped: false } : undefined;
    setPlayers((current) => settleSpin(current, player.id, patent.id, outcome, token));
    if (outcome === "lose") setMarket((current) => [...current, patent]);
    if (hidesStash(player)) return;
    if (token && isMine(player.id)) setArriving((current) => [...current, id]);
    const result = { id, patent, pocket, outcome, token };
    if (casinoOpen && inMyPanel(player.id) && !replaying) {
      setSpin({ ...result, before: player.inventions, settled: false });
      if (!still) playEffect(SOUNDS.roulette);
      return;
    }
    showSpin(player, result);
    setRemoteNotice({ player, notice: spinNotice(result) });
  };

  // Rynek: żetony (items) idą do odrzuconych, a patent do gracza
  const takeFromMarket = (player, patent, items) => {
    setMarket((current) => current.filter(({ id }) => id !== patent.id));
    setPlayers((current) => buyPatent(current, player.id, patent, items.map(({ id }) => id)));
    count(player.id, "items", items.length);
    if (hidesStash(player)) return;
    if (isMine(player.id)) {
      setArriving((current) => [...current, patent.id]);
      playEffect(SOUNDS.itemGet);
    }
    items.forEach((item) =>
      addEffect({ type: "spent", item, color: player.color, entry: { kind: "item", item, color: player.color } })
    );
    // patent i punkty lecą obok siebie
    flyReward(player.id, { type: "invention", invention: patent }, { index: 0 });
    flyPoints(player.id, inventionPoints(patent), 0, 1.4);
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
    addEffect({
      type: "mail",
      reward: gift,
      color: to.color,
      from: bagOf(player.id, tab),
      // gołąb siedzi na karcie gracza z mojej drużyny, a gdy jej nie widzę, startuje od nadawcy
      perches: [`[data-mail-bird="${to.id}"]`, `[data-mail-bird="${player.id}"]`, bagOf(player.id, tab)],
      panel: inMyPanel(to.id) ? ".game-me" : bagOf(to.id, tab),
      target: bagOf(to.id, tab),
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
      tokens: move.items?.map(({ id }) => id),
      ...(move.type === "gift" && { to: seatOf(move.toId), era }),
    });
  }

  // Czy klocki z żetonu mieszczą się w wolnych polach i nie jest ich za dużo.
  // Do ukrytego wynalazku można włożyć dowolne: te, które się nie zmieszczą, przepadają
  const fitsBonus = (player, invention, contribution) => {
    const free = emptySlots(invention.secret ? hideNeeds(invention) : invention);
    return (
      Array.isArray(contribution) &&
      contribution.length === free.length &&
      contribution.every((count, i) => Number.isInteger(count) && count >= 0 && count <= free[i]) &&
      contributionSize(contribution) > 0 &&
      contributionSize(contribution) <= bonusBlocks(player)
    );
  };

  // Kto zasypia za przegapioną turę: losowy z obudzonych
  const pickSleeper = (player) => {
    const awake = player.inventors.filter((inventor) => !inventor.asleep);
    return drawFor(`sleep:${turnNumber}`, () => drawRandom(awake, 1)[0]);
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
      growth.cancel();
      helping.cancel();
      setLastCall(null);
      saveRound();
      if (!spectator) reportFinished(online.id);
      showEndScreen();
      return;
    }
    const player = players[seat];
    if (!player) return;
    const item = player.equipment.find((entry) => entry.id === action.itemId);
    const other = player.equipment.find((entry) => entry.id === action.withId); // kuźnia
    // gołąb i kasyno: mój patent, a przy zakupie ten z rynku
    const patent = (type === "buy" ? market : player.inventions).find((entry) => entry.id === action.inventionId);
    const invention = board.find((entry) => entry?.id === action.inventionId);
    const inventor = player.inventors.find((entry) => entry.id === action.inventorId);
    const inTurn =
      action.turn === turnNumber &&
      seat === currentIndex &&
      !tableClosed && !rewardRound && !lastCall && !finale && restingId === null;
    const watched = Boolean(online) && !isMine(player.id); // ruch kogoś innego: trzeba go pokazać
    const canUpgrade =
      item && inventor && upgradableStats(inventor, getUpgradeValue(item)).includes(action.statIndex);
    // Kredyt senny: ruch mówi też, co wynalazca za niego traci
    const losesRight = () => {
      const losses = lossesOf(player, inventor);
      return losses.length === 0 || losses.includes(action.statIndex);
    };
    const isPossible = {
      place: () =>
        invention && inventor && !inventor.asleep && !placed.includes(invention.id) &&
        canUseMore(player, placed, era) && losesRight(),
      // odpocząć można tylko zamiast ruchu
      rest: () => placed.length === 0,
      bonus: () =>
        invention && item && getItemAction(item) === "bonus" && fitsBonus(player, invention, action.contribution),
      upgrade: () => canUpgrade,
      flip: () => item && item.flipped !== action.flipped,
      coffee: () => item && getItemAction(item) === "coffee",
      forge: () => crafting && getForgedValue(item, other) !== null,
      spin: () => gamble && patent,
      buy: () => gamble && patent && canPay(player, patent, action.tokens),
    };
    const possible = !isPossible[type] || Boolean(isPossible[type]());
    const move = {
      ...action, item, other, patent,
      items: type === "buy" ? player.equipment.filter(({ id }) => action.tokens?.includes(id)) : undefined,
      inventor: type === "place" ? inventor : undefined,
    };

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
      if (!growth.seats?.includes(seat) || action.era !== era) return;
      const grown = growInventors([player], player.id, action.upgrades)[0];
      setPlayers((current) => growInventors(current, player.id, action.upgrades));
      growth.approve(seat);
      if (isMine(player.id)) playEffect(SOUNDS.inventorUpgrade);
      // ulepszenie dopełniło zadanie albo jego część: punkty dla gracza
      grown.inventors.forEach((inventor, i) => {
        if (hidesStash(player)) return;
        const before = player.inventors[i];
        const won = questPoints(inventor) - questPoints(before);
        if (won > 0) flyPoints(player.id, won, 0);
        if (isNirvana(inventor) && !isNirvana(before)) showNirvana(player, inventor);
      });
      return;
    }
    if (type === "help") {
      if (!helping.seats?.includes(seat) || action.era !== era) return;
      // id z ery i miejsca, więc w sieci u wszystkich takie same
      const items = getHelpTypes(action.tokens).map((kind, i) => ({
        ...newToken(itemOf(kind)),
        id: `help-${era}-${seat}-${i}`,
      }));
      const gifts = [{ playerId: player.id, items }];
      setPlayers((current) => giveItems(current, gifts));
      helping.approve(seat);
      showHelp({ group: null, gifts }, spectator ? null : myId, 0);
      return;
    }
    if (type === "gift") {
      const to = players[action.to];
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

    if (["upgrade", "flip", "forge", "spin", "buy"].includes(type)) {
      // w dogrywce tylko dopóki gracz (albo boty) nie powiedział, że gotowe
      const callOver = lastCall && (player.isBot ? callEnded : !lastCall.includes(seat));
      if (!possible || (online && (finale || callOver))) return;
      if (player.isBot) setBotStep((step) => step + 1);
      if (type === "flip") {
        setPlayers((current) => flipItem(current, player.id, item.id));
        return;
      }
      if (type === "spin") {
        spinPatent(player, patent);
        return;
      }
      if (type === "forge" || type === "buy") {
        if (watched) setRemoteNotice({ player, notice: noticeOf(move, player, board, turnNumber) });
        if (type === "forge") forgeTokens(player, item, other);
        else takeFromMarket(player, patent, move.items);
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
        else placeInventor(invention.id, inventor, action.statIndex);
        break;
      case "bonus":
        if (watched) announce(move);
        else placeBonusBlocks(player, invention.id, item, action.contribution);
        break;
      case "coffee":
        drinkCoffee(player, item, view ?? (watched ? panelCenter(player) : screenCenter()));
        if (watched) setRemoteNotice({ player, notice: noticeOf(move, player, board, turnNumber) });
        break;
      case "rest":
        setResting({ id: player.id, reason: "voluntary" });
        break;
      case "timeup": {
        if (!watched) closeWindows();
        // Udziałowiec, który już kogoś użył, po prostu kończy turę
        if (placed.length > 0) {
          endTurn();
          break;
        }
        const sleeper = pickSleeper(player);
        if (sleeper) {
          playEffect(SOUNDS.inventorSleep);
          setPlayers((current) => putToSleep(current, player.id, sleeper.id));
        }
        if (!behind) {
          const name = hidesStash(player) ? null : sleeper?.name;
          setTimeUp({ name: player.name, color: player.color, sleeper: name ?? null });
        }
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
    const changing = eraEnding && !lastCall && !choosing && !finale;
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
      case "spin":
      case "buy":
        if (!players[seat]?.isBot) return false;
        break;
      case "gift":
        return Boolean(dealing || burst);
      // wybór po erze, do której jeszcze nie doszedłem
      case "growth":
      case "help": {
        const ahead = eras.indexOf(actEra) - eras.indexOf(era);
        if (finale || ahead < 0) return false;
        return ahead > 0 || (type === "growth" ? growth : helping).ahead;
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
  const takeAct = () => {
    const { seat, type } = nextAct;
    const sentIds = sentIdsOf(nextAct);
    setCursor(cursor + 1);
    if (seat === online.seat) {
      if (TURN_ACTS.has(type)) setSentTurn(null);
      if (sentIds.length > 0) setSentItems((current) => current.filter((id) => !sentIds.includes(id)));
    }
    applyAct(nextAct, seat === online.seat ? views.current[sentIds[0]] : undefined);
    delete views.current[sentIds[0]];
  };
  useTimeout(canTake, takeAct, 0, cursor);

  // Powrót po przerwie: co wysłałem przed nią, przyszło z listą ruchów albo przepadło
  const { session } = connection;
  const forgetSent = () => {
    plannedStep.current = null;
    setSentTurn(null);
    setSentItems([]);
    setSentPick(null);
    setCallSent(false);
    growth.forget();
    helping.forget();
  };
  useTimeout(isOnline, forgetSent, 0, session);
  // Prowadzenie botów wróciło do mnie: ruch wysłany wcześniej mógł się nie liczyć
  useEffect(() => {
    plannedStep.current = null;
  }, [isDriver]);

  // Odtwarzanie skończone: stół się pokazuje, a gra idzie już normalnie
  const settled =
    caughtUp && !botMove && !botFlight && !turnGap && restingId === null && !dealing &&
    !(eraEnding && !lastCall && !choosing);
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

  // Co widzi przewodnik: z tego kroki wiedzą, czy gracz zrobił swoje
  const tutorialView = tutorial && {
    turn: turnNumber,
    eraIndex: eras.indexOf(era),
    me,
    dealing,
    placing,
    burst,
    rewardRound,
    openInventionId,
    pointsOwnerId,
    effects: effects.length,
  };

  const openInvention = board.find((invention) => invention?.id === openInventionId);
  const bonusInvention = bonus && board.find((invention) => invention?.id === bonus.inventionId);
  const boardHover = dragging?.hover?.kind === "bonus" ? dragging.hover : null;
  const openInventionCard = useCallback(
    (id) => {
      // okno wynalazku rozkłada się jak kartka papieru
      playEffect(SOUNDS.inventionOpening);
      setOpenInventionId(id);
    },
    [setOpenInventionId]
  );

  // Karta gracza z mojej drużyny jako cel dla gołębia (patrz OpponentCard)
  const mailOf = (player) => {
    if (!isMate(me, player)) return null;
    if (!dragging || !canSend(dragging.item)) return "idle";
    const over = dragging.hover?.kind === "gift" && dragging.hover.playerId === player.id;
    return over ? "ready" : "open";
  };

  // Kolejka wybierania nagród z udziałami, do pokazania w oknie nagród
  // (bonus: wynalazek jednej drużyny, więc niewybrana nagroda też trafi do niego)
  const bonusId = rewardRound && getTeamBonusId(rewardRound, players);
  const rewardQueue =
    rewardRound &&
    rewardRound.pickOrder.map((playerId) => ({
      id: playerId,
      name: playerOf(playerId).name,
      color: colorOf(playerId),
      share: getShares(rewardRound.invention).find((s) => s.playerId === playerId)?.share ?? 0,
      bonus: playerId === bonusId,
    }));

  if (replaying) {
    return (
      <div className="game-return" role="status">
        {spectator ? t("Wczytuję grę…") : t("Wracasz do gry…")}
      </div>
    );
  }
  if (showIntro) {
    return (
      <Suspense fallback={null}>
        <TeamIntro players={players} onDone={endIntro} />
      </Suspense>
    );
  }
  if (finale === "end") {
    return (
      <EndScreen
        players={players}
        rounds={rounds}
        startPoints={startPoints}
        clock={clock}
        online={isOnline}
        spectator={spectator}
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
      <GameScene />
      <GameBackdrop />
      {deal?.entrance && <EntranceFire />}
      {dealing && <EraSign era={era} timing={timing} passed={deal.passed} key={deal.key} />}
      <Opponents
        label={hotseat || spectator ? t("Gracze") : t("Pozostali gracze")}
        players={listed}
        teamScoreOf={teamScoreOf}
        mailOf={mailOf}
        mailLeft={myGifts}
        isCovered={hidesStash}
        activePlayerId={activePlayerId}
        pickerId={currentPickerId}
        onOpenPatent={setPreview}
        onOpenInventor={setInventorPreviewId}
        onOpenPoints={setPointsOwnerId}
        onOpenProfession={setProfessionOwnerId}
        waking={waking}
        leonardoId={leonardoId}
        upgrade={botUpgrade}
        revealId={revealId}
      />

      <main className="game__center">
        <span className="game__cog" aria-hidden="true" />
        <span className="game__cog game__cog--right" aria-hidden="true" />
        <PauseButton onOpen={() => setPaused(true)} />
        <EraTrack eras={eras} era={era} progress={eraProgress} />
        <TurnNotice
          player={secretRest || !shown ? activePlayer : shown.player}
          // tajna pobudka wygląda jak zwykły koniec tury
          notice={secretRest ? { key: `end-${turnNumber}`, type: "end" } : shown?.notice}
          resting={secretRest ? null : resting}
          mine={isMine(activePlayerId)}
          hotseat={hotseat}
          picker={burst ? undefined : playerOf(currentPickerId)}
          hidden={dealing || (tableClosed && !tableNotice)}
        />

        <GameBoard
          board={board}
          dealing={dealing}
          timing={timing}
          color={activePlayer.color}
          colorOf={colorOf}
          // w turze bota i gdy era się kończy, stół tylko się ogląda
          // (ukryty wynalazek da się wtedy otworzyć, żeby robić notatki)
          closed={tableClosed || rewardRound !== null}
          watching={!isMyTurn && (spectator ? "all" : "plain")}
          notes={myNotes}
          incoming={botMove ?? botFlight}
          hover={boardHover}
          onOpen={openInventionCard}
        >
          {lastCall && (
            <LastCall
              clock={clock}
              limit={LAST_CALL}
              player={lastSeat === null ? null : players[lastSeat]}
              onDone={endLastSeat}
              onForge={crafting ? () => setForgeOpen(true) : undefined}
              onCasino={gamble ? () => setCasinoOpen(true) : undefined}
              key={lastSeat}
            />
          )}
        </GameBoard>

        <DiscardPile entries={discard} />
        <PocketWatch
          clock={clock}
          limit={lastSeat === null ? turnTime : LAST_CALL}
          label={lastSeat === null ? undefined : t("Do podliczenia")}
          color={activePlayer.color}
          urgent={ticking}
        />
        <Gramophone music={music} />
      </main>

      <aside className="game__side" aria-label={hotseat || spectator ? t("Gracz, który ma turę") : t("Twój gracz")}>
        {/* key: nowy gracz w panelu zaczyna od czystych zakładek i wsuwa się z boku */}
        <MyPanel
          key={me.id}
          player={shownMe}
          teamScore={teamScoreOf(me)}
          readOnly={spectator}
          covered={hidesStash(me)}
          leonardo={me.id === leonardoId}
          isActive={!currentPickerId && me.id === activePlayerId}
          isPicking={me.id === currentPickerId}
          onOpenPatent={setPreview}
          onOpenInventor={setInventorPreviewId}
          onOpenPoints={setPointsOwnerId}
          onOpenProfession={setProfessionOwnerId}
          waking={waking}
          loot={spectator ? undefined : { fresh, arriving: online ? [...arriving, ...sentItems] : arriving, onSeen: markSeen }}
          onWake={isMyTurn && !isBlocked && !tableClosed ? () => setWakeOffer({ reason: "manual" }) : null}
          onPass={hasNoMove && !isBlocked ? () => act({ type: "end" }) : null}
          onEnd={isMyTurn && placed.length > 0 && !isBlocked && !tableClosed ? () => act({ type: "end" }) : null}
          onEmote={() => setEmoteWheel(true)}
          emoteWait={emoteWait}
          onForge={crafting && !spectator ? () => setForgeOpen(true) : undefined}
          canForge={canForge}
          onCasino={gamble && !spectator ? () => setCasinoOpen(true) : undefined}
          canGamble={canGamble}
          lots={lots.length}
          showItems={forgedCount}
          slideIn={!deal?.entrance}
          drag={
            spectator
              ? undefined
              : {
                  canDrag: canDragItem,
                  onItemDragStart: startDrag,
                  draggingId: dragging?.item.id,
                  hover: dragging?.hover,
                }
          }
          onFlipItem={(itemId) =>
            act({
              type: "flip",
              itemId,
              flipped: !me.equipment.find((item) => item.id === itemId).flipped,
            })
          }
        />
      </aside>

      {dragging && <DragGhost drag={dragging} color={me.color} ghostRef={ghostRef} />}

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
          onFlip={(item) => act({ type: "flip", itemId: item.id, flipped: !item.flipped })}
          onForge={([first, second]) => act({ type: "forge", itemId: first.id, withId: second.id })}
          onClose={closeForge}
        />
      )}

      {casinoOpen && (
        <CasinoDialog
          // żetony w drodze na serwer są już zajęte
          player={{ ...shownMe, equipment: me.equipment.filter(({ id }) => !sentItems.includes(id)) }}
          era={era}
          spin={spin}
          lots={lots}
          closing={timedOut}
          still={still}
          onSpin={(inventionId) => act({ type: "spin", inventionId })}
          onBuy={(inventionId, tokens) => act({ type: "buy", inventionId, tokens })}
          onClose={closeCasino}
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
      {(growth.mine || helping.mine) && choice.limited && (
        <TurnCountdown
          clock={{ turn: clock.pick }}
          limit={growth.mine ? GROWTH_TIME : HELP_TIME}
          label={growth.mine ? t("Czas na ulepszenia") : t("Czas na wybór żetonów")}
          color={players[growth.mine ? growth.seat : helping.seat].color}
        />
      )}
      {timeUp && <TimeUpNotice {...timeUp} />}

      {blindResult && !burst && !timeUp && !openInvention && <BlindResult result={blindResult} />}

      {wakeOffer && (
        <WakeDialog
          player={me}
          coffee={myCoffee}
          canRest={placed.length === 0}
          reason={wakeOffer.reason}
          onCancel={closeWakeOffer}
          onRest={restNow}
          onCoffee={() => {
            closeWakeOffer();
            drinkCoffeeHere(myCoffee);
          }}
        />
      )}

      {helping.mine && (
        <HelpDialog
          player={players[helping.seat]}
          era={era}
          items={helpItems}
          picks={helping.picks}
          onToggle={toggleHelp}
          onConfirm={helping.confirm}
        />
      )}

      {growth.waiting && !spectator && (online || growth.seat !== null) && (
        <GrowthDialog
          player={growth.seat === null ? me : players[growth.seat]}
          era={era}
          // po zatwierdzeniu statystyki są już podniesione
          picks={growth.seat === null ? [] : growth.picks}
          waitingFor={
            growth.mine
              ? null
              : growth.seats.filter((seat) => seat !== online?.seat).map((seat) => players[seat].name)
          }
          onToggle={toggleGrowth}
          onConfirm={growth.confirm}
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
          nobel={rewardRound.nobel}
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

      {professionOwner && <ProfessionDialog player={professionOwner} onClose={closeProfession} />}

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
            closeBonus();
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
          era={era}
          placed={placed}
          slipsOf={slipsOf}
          notes={myNotes[openInvention.id]}
          onNote={(stat, index, markId) => changeNote(openInvention.id, stat, index, markId)}
          onClose={closeInvention}
          onConfirm={() => setPlacing(true)}
          onPlace={(inventor, loss) => {
            setPlacing(false);
            closeInvention();
            act({ type: "place", inventorId: inventor.id, inventionId: openInvention.id, statIndex: loss });
          }}
        />
      )}

      {tutorial && (
        <Tutorial
          steps={tutorial.steps}
          index={tutorialStep}
          game={tutorialView}
          paused={paused}
          onStep={setTutorialStep}
          onQuit={() => setPaused(true)}
          onReplay={onReplay}
          onExit={onExit}
        />
      )}

      {halt && finale === null && !offline && (
        <HaltScreen
          halt={halt}
          names={halt.seats.map((seat) => players[seat].name)}
          spectator={spectator}
          onExit={leave}
        />
      )}

      {online && finale === null && (connection.lost || offline) && (
        <ConnectionLost reason={connection.lost} onExit={onExit} />
      )}

      {spectator && (
        <button type="button" className="game-unwatch" onClick={leave} data-overlay>
          {t("Wyjdź z trybu oglądania")}
        </button>
      )}

      {paused && (
        <PauseMenu
          tutorial={Boolean(tutorial)}
          online={isOnline}
          spectator={spectator}
          onResume={() => setPaused(false)}
          onExit={leave}
        />
      )}
    </div>
  );
}
