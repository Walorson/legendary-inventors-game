import { PLAYABLE_ERAS } from "../data/inventions";
import { anquityTeam, xxCenturyTeam } from "../data/teams";
import LeonardoBadge from "./LeonardoBadge";
import { isEnlightened } from "./gameLogic";
import { EraLadder, SequenceDemo, StatLegend, TokenLegend } from "./TutorialParts";

import upgradeIcon from "../assets/items/upgrade.svg";
import coffeeIcon from "../assets/items/coffee.svg";
import anyPointsIcon from "../assets/items/any-points.svg";
import chainIcon from "../assets/items/chain.svg";
import pointsIcon from "../assets/items/points.svg";
import { T } from "../i18n";

/* Scenariusz tutorialu. Toczy się w prawdziwej grze (Game.jsx), tylko stół, żetony i ruchy
   bota są ustalone, a dymki (Tutorial.jsx) prowadzą gracza krok po kroku.

   Krok:
     chapter, title, text  – treść dymka (bez title dymka nie ma, krok tylko czeka)
     target                – co podświetlić: selektor albo kilka (też okolica, której dymek nie zasłania)
     allow                 – selektor tego, co można kliknąć; reszta ekranu nie reaguje
     drag                  – selektor żetonu, który można przeciągnąć; drop(hover): dokąd
     ready(game)           – kiedy krok się pokazuje (domyślnie od razu)
     done(game)            – kiedy przejść dalej; bez tego dymek ma przycisk "Dalej"
     bot                   – w tym kroku bot może grać
     clock                 – w tym kroku płynie czas tury, zostało go tyle sekund
     gift                  – żetony, które gracz dostaje na początku kroku
     emote                 – działa klawisz E
     end                   – ostatni krok: gratulacje
   game: to, co Game przekazuje w `tutorialView`. */

/* Moja drużyna to XX wiek: id wynalazców to "gracz-numer" (createInventors) */
const TESLA = "1-1";
const EDISON = "1-3";
const CURIE = "1-4";

const tile = (id) => `.game-me [data-drop-inventor="${id}"]`;
const token = (type) => `.game-me .game-equipment [data-item="${type}"]`;
const card = (id) => `[data-drop-invention="${id}"]`;
const inWindow = (id) => `.invention-dialog [data-inventor="${id}"]`;

const PLACE = ".invention-dialog__button--primary";
const isPicked = (id) => () => document.querySelector(`${inWindow(id)}[aria-pressed="true"]`) !== null;
const calm = (game) => game.effects === 0;
const inventor = (game, id) => game.me.inventors.find((entry) => entry.id === id);
const count = (game, type) => game.me.equipment.filter((item) => item.type === type).length;

const botTurn = (untilTurn) => ({
  chapter: "Ruch",
  title: "Teraz gra bot",
  text: "Gracze ruszają się po kolei, a Ty możesz tylko patrzeć.",
  target: ".game-board",
  dim: false,
  bot: true,
  done: (game) => game.turn === untilTurn,
});

const STEPS = [
  /* ---------- Stół ---------- */
  {
    chapter: "Stół",
    title: "Witaj w pracowni!",
    text: (
      <>
        <p><T text="Budujesz wynalazki i zbierasz za nie punkty. Wygrywa ten, kto na końcu ma ich najwięcej." /></p>
        <p><T text="Zagramy razem kilka tur. Klikaj to, co jest podświetlone." /></p>
      </>
    ),
    ready: (game) => !game.dealing,
  },
  {
    chapter: "Stół",
    title: "Wynalazki",
    text: (
      <>
        <p><T text="To wynalazki do zbudowania. Puste pola pokazują, jakich klocków potrzebują:" /></p>
        <StatLegend />
        <p><T text="Pod kartą leżą nagrody za jej ukończenie." /></p>
      </>
    ),
    target: ".game-board",
  },
  {
    chapter: "Stół",
    title: "Twoi wynalazcy",
    text: "Masz ich czterech. Cyfry obok portretu to ich statystyki. Kliknij Marię Skłodowską-Curie, żeby zobaczyć jej zadanie.",
    target: tile(CURIE),
    allow: tile(CURIE),
    done: (game) => game.inventorPreviewId === CURIE,
  },
  {
    chapter: "Stół",
    title: "Zadanie wynalazcy",
    text: (
      <>
        <p><T text="Podnieś statystyki do kolorowych pól, a wynalazca dozna <strong>Oświecenia</strong> i da Ci punkty." /></p>
        <p><T text="Maria potrzebuje trzech ulepszeń i daje 6 punktów. Zadania za 12 i 18 punktów są trudniejsze." /></p>
      </>
    ),
    target: ".inventor-preview .quest-gauges, .inventor-preview__quest",
    allow: ".inventor-preview__close",
    also: ".inventor-preview__close",
    hint: "Kliknij „Zamknij”",
    done: (game) => game.inventorPreviewId === null,
  },

  /* ---------- Ruch ---------- */
  {
    chapter: "Ruch",
    title: "Twoja tura",
    text: "W turze wysyłasz jednego wynalazcę do jednego wynalazku. Zacznijmy od łuku: kliknij kartę „Łuk”.",
    target: card("bow"),
    allow: card("bow"),
    done: (game) => game.openInventionId === "bow",
  },
  {
    chapter: "Ruch",
    title: "Kto dołoży klocki?",
    text: (
      <>
        <p><T text="Łuk potrzebuje 2 klocków elektryczności i 3 mechaniki." /></p>
        <p><T text="Wynalazca wkłada tyle klocków, ile ma w danej statystyce. Tesla ma mechanikę 2, więc dołoży dwa. Wybierz go." /></p>
      </>
    ),
    target: [inWindow(TESLA), ".invention-dialog__card"],
    allow: inWindow(TESLA),
    done: isPicked(TESLA),
  },
  {
    chapter: "Ruch",
    title: "Włóż klocki",
    text: "Migające pola to podgląd Twoich klocków. Po ich włożeniu tura się kończy.",
    target: [PLACE, ".invention-dialog__card"],
    allow: PLACE,
    done: (game) => game.placing,
  },
  { done: (game) => game.turn === 1 },
  {
    chapter: "Ruch",
    title: "Tesla zasnął",
    text: "Po pracy wynalazca idzie spać i nic nie zrobi, dopóki go nie obudzisz. Za chwilę zobaczysz jak.",
    target: tile(TESLA),
    ready: calm,
  },
  botTurn(2),
  {
    chapter: "Ruch",
    title: "Wspólny wynalazek",
    text: "Bot dołożył do łuku klocek w swoim kolorze. Do wynalazku może dokładać każdy. Brakują dwa pola: dokończ łuk.",
    target: card("bow"),
    allow: card("bow"),
    done: (game) => game.openInventionId === "bow",
  },
  {
    chapter: "Ruch",
    title: "Edison pasuje idealnie",
    text: "Ma po 1 punkcie elektryczności i mechaniki, czyli dokładnie to, czego brakuje. Wybierz go.",
    target: [inWindow(EDISON), ".invention-dialog__card"],
    allow: inWindow(EDISON),
    done: isPicked(EDISON),
  },
  {
    chapter: "Ruch",
    title: "Ostatnie klocki",
    text: "Włóż je i ukończ wynalazek.",
    target: PLACE,
    allow: PLACE,
    done: (game) => game.placing,
  },
  { done: (game) => game.rewardRound && !game.burst },

  /* ---------- Nagrody ---------- */
  {
    chapter: "Nagrody",
    title: "Kto wybiera pierwszy?",
    text: "Ten, kto włożył najwięcej klocków. Masz 4 z 5, czyli 80%, więc wybierasz przed botem. Każdy bierze jedną nagrodę.",
    target: ".rewards__queue",
  },
  {
    chapter: "Nagrody",
    title: "Leonardo da Vinci",
    text: (
      <>
        <span className="tutorial-leonardo">
          <LeonardoBadge size={64} />
        </span>
        <p><T text="Dostaje go gracz, który położył ostatni klocek, czyli teraz Ty. Gdy udziały są równe, pierwszy wybiera właściciel Leonarda." /></p>
        <p><T text="Lata przy imieniu gracza, dopóki ktoś inny nie ukończy wynalazku." /></p>
      </>
    ),
    target: ".rewards__queue",
  },
  {
    chapter: "Nagrody",
    title: "Weź kartę wynalazku",
    text: "Karta daje punkty i numer do sekwencji. Żetony obok pomagają w grze. Tym razem wybierz kartę.",
    target: ".rewards__slot--invention",
    allow: ".rewards__slot--invention button",
    done: (game) => !game.rewardRound || Object.keys(game.rewardRound.picks).length > 0,
  },
  {
    chapter: "Nagrody",
    title: "Teraz bot",
    text: "Bot bierze jedną z pozostałych nagród.",
    target: ".rewards__list",
    bot: true,
    done: (game) => !game.rewardRound,
  },
  {
    chapter: "Nagrody",
    title: "Odrzucone",
    text: "Trzeciej nagrody nikt nie wziął, więc wylądowała tutaj. Trafiają tu też zużyte żetony, w kolorze gracza, który ich użył.",
    target: ".game-discard",
    ready: (game) => calm(game) && game.discard > 0,
  },
  { ...botTurn(4), chapter: "Nagrody" },

  /* ---------- Żetony ---------- */
  {
    chapter: "Żetony",
    title: "Zestaw do nauki",
    text: (
      <>
        <p><T text="Te żetony dostajesz na próbę. W grze zdobywasz je za wynalazki." /></p>
        <TokenLegend
          rows={[
            {
              item: { type: "upgrade-2", name: "Ulepszenie 2", icon: upgradeIcon, value: 2 },
              name: "Ulepszenie",
              text: "podnosi statystykę o 1. Numer mówi, do ilu: 2 działa tylko na statystykę 1.",
            },
            {
              item: { type: "coffee", name: "Kawa", icon: coffeeIcon },
              name: "Kawa",
              text: "budzi wszystkich Twoich wynalazców.",
            },
            {
              item: { type: "any-points", name: "Dwa klocki", icon: anyPointsIcon, badge: "×2" },
              name: "Dwa klocki",
              text: "dokładasz je, gdzie chcesz, bez kończenia tury.",
            },
            {
              item: { type: "chain", name: "Łańcuch", icon: chainIcon },
              name: "Łańcuch",
              text: "zastępuje brakujący numer w sekwencji.",
            },
            {
              item: { type: "points-3", name: "Punkty", icon: pointsIcon, points: 3 },
              name: "Punkty",
              text: "liczą się, dopóki masz ten żeton.",
            },
          ]}
        />
      </>
    ),
    target: ".game-me__equipment",
    gift: ["upgrade-2", "upgrade-2", "upgrade-4", "coffee", "any-points", "chain"],
    ready: (game) => calm(game) && game.me.equipment.length > 0,
  },
  {
    chapter: "Żetony",
    title: "Ulepsz wynalazcę",
    text: "Złap ulepszenie 2 i przeciągnij je na świecącą statystykę Marii: elektryczność albo chemię. Obie mają teraz 1.",
    target: [token("upgrade-2"), tile(CURIE)],
    drag: token("upgrade-2"),
    drop: (hover) => hover.inventorId === CURIE,
    done: (game) => count(game, "upgrade-2") === 1,
  },
  {
    chapter: "Żetony",
    title: "Jeszcze raz",
    text: "Drugie ulepszenie 2 przeciągnij na pozostałą statystykę. Ulepszać można także poza swoją turą.",
    target: [token("upgrade-2"), tile(CURIE)],
    drag: token("upgrade-2"),
    drop: (hover) => hover.inventorId === CURIE,
    ready: calm,
    done: (game) => count(game, "upgrade-2") === 0,
  },
  {
    chapter: "Żetony",
    title: "Każdy żeton ma drugą stronę",
    text: "Ulepszenie 4 działa tylko na statystykę 3, a takiej nie masz. Każdy żeton można jednak odwrócić na ulepszenie 1. Kliknij go.",
    target: token("upgrade-4"),
    allow: token("upgrade-4"),
    ready: calm,
    done: () => document.querySelector(".game-item-menu") !== null,
  },
  {
    chapter: "Żetony",
    title: "Odwróć żeton",
    text: "Dopóki go nie zużyjesz, możesz odwrócić go z powrotem. Odwrócony traci swoje zwykłe działanie.",
    target: ".game-item-menu",
    allow: ".game-item-menu__flip",
    done: (game) => game.me.equipment.some((item) => item.flipped),
  },
  {
    chapter: "Żetony",
    title: "Z zera na jeden",
    text: "Przeciągnij odwrócony żeton na mechanikę Marii. To ostatni brakujący punkt jej zadania.",
    target: [token("upgrade-4"), `${tile(CURIE)} .stat[data-stat="mechanics"]`],
    drag: token("upgrade-4"),
    // indeks 2 to mechanika (STAT_KEYS)
    drop: (hover) => hover.inventorId === CURIE && (hover.target === null || hover.target === 2),
    done: (game) => isEnlightened(inventor(game, CURIE)),
  },
  {
    chapter: "Żetony",
    title: "Oświecenie!",
    text: "Zadanie Marii wykonane: 6 punktów trafiło do Twojej puli.",
    target: [tile(CURIE), '[data-points-pool="1"]'],
    ready: calm,
  },
  {
    chapter: "Żetony",
    title: "Pora na kawę",
    text: (
      <>
        <p><T text="Przeciągnij kawę na wynalazców. Obudzą się wszyscy, a tura trwa dalej." /></p>
        <p><T text="Bez kawy użyjesz przycisku „Obudź śpiących”, ale kosztuje to całą turę." /></p>
      </>
    ),
    target: [token("coffee"), ".game-me .game-inventors"],
    drag: token("coffee"),
    drop: (hover) => hover.kind === "coffee",
    done: (game) => count(game, "coffee") === 0,
  },
  {
    chapter: "Żetony",
    title: "Dwa dowolne klocki",
    text: "„Sygnały dymne” wymaga matematyki, a tej prawie nie masz. Przeciągnij na tę kartę żeton z dwoma klockami.",
    target: [token("any-points"), card("smoke-signals")],
    drag: token("any-points"),
    drop: (hover) => hover.inventionId === "smoke-signals",
    ready: calm,
    done: (game) => game.bonusOpen,
  },
  {
    chapter: "Żetony",
    title: "Wybierz pola",
    text: "Kliknij oba pola matematyki w dolnym rzędzie.",
    target: ".bonus-dialog .invention-card__row:nth-child(4)",
    allow: ".bonus-dialog .invention-card__row:nth-child(4) .invention-card__slot",
    done: () => document.querySelectorAll('.bonus-dialog [data-state="preview"]').length === 2,
  },
  {
    chapter: "Żetony",
    title: "Dołóż klocki",
    text: "Potwierdź. Tura nadal będzie trwała.",
    target: ".bonus-dialog__button--primary",
    allow: ".bonus-dialog__button--primary",
    done: (game) => !game.bonusOpen,
  },
  {
    chapter: "Żetony",
    title: "Dokończ w pojedynkę",
    text: "Brakuje tylko elektryczności i chemii, czyli specjalności Marii. Otwórz kartę.",
    target: card("smoke-signals"),
    allow: card("smoke-signals"),
    ready: calm,
    done: (game) => game.openInventionId === "smoke-signals",
  },
  {
    chapter: "Żetony",
    title: "Wybierz Marię",
    text: "Ma już po 2, ale włoży tylko tyle klocków, ile jest wolnych pól.",
    target: [inWindow(CURIE), ".invention-dialog__card"],
    allow: inWindow(CURIE),
    done: isPicked(CURIE),
  },
  {
    chapter: "Żetony",
    title: "Do dzieła",
    text: "Włóż ostatnie klocki.",
    target: PLACE,
    allow: PLACE,
    done: (game) => game.placing,
  },
  { done: (game) => game.rewardRound && !game.burst },
  {
    chapter: "Żetony",
    title: "Wszystko dla Ciebie!",
    text: "Wszystkie klocki są Twoje, więc nie ma podziału: zabierasz kartę i oba żetony.",
    target: [".rewards__list", ".rewards__take-all"],
    allow: ".rewards__take-all",
    done: (game) => !game.rewardRound,
  },
  { ready: calm, bot: true, done: (game) => game.turn === 6 },

  /* ---------- Punkty ---------- */
  {
    chapter: "Punkty",
    title: "Skąd się biorą punkty?",
    text: "Tu zawsze widać Twoją sumę. Kliknij ją.",
    target: '[data-points-pool="1"]',
    allow: '[data-points-pool="1"]',
    ready: calm,
    done: (game) => game.pointsOwnerId === 1,
  },
  {
    chapter: "Punkty",
    title: "Sekwencja i łańcuch",
    text: (
      <>
        <p><T text="Każda karta ma numer od 0 do 9. Ciąg od 0 w górę daje dwa razy tyle punktów, ile wynosi jego ostatni numer." /></p>
        <SequenceDemo />
        <p><T text="Masz 0 i 2. Łańcuch sam wskoczył za brakujące 1. Łączy tylko karty, które masz: nie przedłuży ciągu na końcu." /></p>
      </>
    ),
    target: ".points-dialog .sequence-track",
  },
  {
    chapter: "Punkty",
    title: "Cztery źródła",
    text: (
      <ul className="tutorial-list">
        <li><T text="<strong>Karty:</strong> tyle punktów, który to numer ery" /></li>
        <li><T text="<strong>Sekwencja:</strong> ostatni numer razy 2" /></li>
        <li><T text="<strong>Żetony:</strong> 1, 3 albo 5, jeśli nie są odwrócone" /></li>
        <li><T text="<strong>Zadania:</strong> 6, 12 albo 18 za Oświecenie" /></li>
      </ul>
    ),
    target: ".points-dialog__groups",
    also: ".points-dialog__close",
    allow: ".points-dialog__close",
    hint: "Kliknij „Zamknij”",
    done: (game) => game.pointsOwnerId === null,
  },
  {
    chapter: "Punkty",
    title: "Ery",
    text: (
      <>
        <p><T text="Gdy na stole zostaje jeden wynalazek, trafia do odrzuconych i zaczyna się następna era. Im dalej, tym wynalazki są trudniejsze i cenniejsze:" /></p>
        <EraLadder />
        <p><T text="Po ostatniej erze liczymy punkty." /></p>
      </>
    ),
    target: ".era-track",
  },

  /* ---------- Czas i emotki ---------- */
  {
    chapter: "Czas i emotki",
    title: "Czas tury",
    text: "Lewa tarcza odlicza czas Twojej tury. Zobaczmy, co się stanie, gdy minie. Kliknij „Dalej” i nic nie rób.",
    target: ".pocket-watch",
  },
  {
    chapter: "Czas i emotki",
    title: "Tik-tak…",
    text: "Zostało kilka sekund.",
    target: ".pocket-watch",
    clock: 6,
    done: (game) => game.turn === 7 && !game.timeUp,
  },
  {
    chapter: "Czas i emotki",
    title: "Tura przepadła",
    text: "Czas minął, więc gra przeszła do następnego gracza. Limit wybierasz przy tworzeniu gry, można go też wyłączyć.",
    target: ".pocket-watch",
  },
  { ...botTurn(8), chapter: "Czas i emotki" },
  {
    chapter: "Czas i emotki",
    title: "Pokaż emocje",
    text: "W każdej chwili możesz wysłać emotkę, którą widzą wszyscy. Naciśnij E albo kliknij uśmiech w rogu panelu.",
    target: ".emote-button",
    allow: ".emote-button",
    emote: true,
    done: (game) => game.emoteWheel,
  },
  {
    chapter: "Czas i emotki",
    title: "Wybierz emotkę",
    text: "Kliknij dowolną. W zwykłej grze środek koła je zamyka.",
    target: ".emote-wheel__gear",
    allow: ".emote-wheel__field",
    done: (game) => !game.emoteWheel,
  },
  { ready: (game) => game.emotes > 0, done: (game) => game.emotes === 0 },
  { chapter: "Gotowe", title: "Tutorial ukończony!", end: true },
];

export const TUTORIAL = {
  steps: STEPS,
  // stół: wynalazek i jego dwa żetony
  board: [
    ["wheel", "upgrade-3", "chain"],
    ["bow", "upgrade-2", "coffee"],
    ["fire", "upgrade-2", "chain"],
    ["smoke-signals", "points-3", "upgrade-3"],
    ["hand-axe", "upgrade-2", "any-points"],
    ["hut", "points-1", "upgrade-2"],
  ],
  // ruchy bota w kolejnych turach: [numer wynalazcy, wynalazek]
  botMoves: {
    1: [3, "bow"], // Hypatia: klocek elektryczności
    3: [0, "hand-axe"],
    5: [1, "fire"],
    7: [2, "hut"],
  },
};

// Ustawienia gry w tutorialu (jak z panelu tworzenia gry)
export const TUTORIAL_SETUP = {
  teams: [xxCenturyTeam, anquityTeam],
  bots: [false, true],
  eras: PLAYABLE_ERAS,
  botLevel: "easy",
  turnTime: 60,
  enlightened: [false, false],
  questCounts: true,
};
