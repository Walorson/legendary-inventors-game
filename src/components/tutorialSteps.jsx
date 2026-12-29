import { PLAYABLE_ERAS } from "../data/inventions";
import { anquityTeam, xxCenturyTeam } from "../data/teams";
import { EraLadder, PatentLegend, SequenceDemo, StatLegend, TokenLegend } from "./TutorialParts";

import upgradeIcon from "../assets/items/upgrade.svg";
import chainIcon from "../assets/items/chain.svg";
import { T } from "../i18n";

/* Scenariusz tutorialu: jedna cała era i rozdanie następnej. Toczy się w prawdziwej grze (Game.jsx),
   tylko stół, żetony i ruchy bota są ustalone, a dymki (Tutorial.jsx) prowadzą gracza krok po kroku.
   Dymek mówi jedną rzecz, najwyżej w dwóch zdaniach: dłuższych nikt nie czyta.

   Krok:
     chapter, title, text  – treść dymka (bez title dymka nie ma, krok tylko czeka)
     target                – co podświetlić: selektor albo kilka (też okolica, której dymek nie zasłania)
     allow                 – selektor tego, co można kliknąć; reszta ekranu nie reaguje
     drag                  – selektor żetonu, który można przeciągnąć; drop(hover): dokąd
     ready(game)           – kiedy krok się pokazuje (domyślnie od razu)
     done(game)            – kiedy przejść dalej; bez tego dymek ma przycisk "Dalej"
     bot                   – w tym kroku bot może grać
     hold                  – skończona era czeka z rozdaniem następnej
     end                   – ostatni krok: gratulacje
   game: to, co Game przekazuje w `tutorialView`. */

/* Moja drużyna to XX wiek: id wynalazców to "gracz-numer" (createInventors) */
const EINSTEIN = "1-2";
const EDISON = "1-3";
const CURIE = "1-4";
const MATH = 3; // numer statystyki (STAT_KEYS)

const tile = (id) => `.game-me [data-drop-inventor="${id}"]`;
const token = (type) => `.game-me .game-equipment [data-item="${type}"]`;
const slot = (id) => `[data-drop-invention="${id}"]`; // całe miejsce na stole
const card = (id) => `${slot(id)} .game-board__card`; // karta z nagrodami
const inWindow = (id) => `.invention-dialog [data-inventor="${id}"]`;
const POOL = '[data-points-pool="1"]';

const calm = (game) => game.effects === 0;

// Trzy kroki jednego ruchu: karta, wynalazca, klocki. texts: po jednym zdaniu do każdego
const move = (chapter, inventionId, inventorId, texts) => [
  {
    ...texts.open,
    chapter,
    target: card(inventionId),
    allow: slot(inventionId),
    ready: calm,
    done: (game) => game.openInventionId === inventionId,
  },
  {
    ...texts.choose,
    chapter,
    target: [inWindow(inventorId), ".invention-dialog__card"],
    allow: inWindow(inventorId),
    done: () => document.querySelector(`${inWindow(inventorId)}[aria-pressed="true"]`) !== null,
  },
  {
    ...texts.place,
    chapter,
    target: [".invention-dialog__button--primary", ".invention-dialog__card"],
    allow: ".invention-dialog__button--primary",
    done: (game) => game.placing,
  },
];

const STEPS = [
  /* ---------- Ruch ---------- */
  {
    chapter: "Ruch",
    title: "Zbierz najwięcej punktów",
    text: "Buduj wynalazki i zbieraj ich karty. Klikaj to, co jest podświetlone.",
    ready: (game) => !game.dealing,
  },
  {
    chapter: "Ruch",
    title: "Wynalazek",
    text: (
      <>
        <p><T text="Puste pola to klocki, których potrzebuje:" /></p>
        <StatLegend />
        <p><T text="Pod kartą leżą nagrody." /></p>
      </>
    ),
    target: card("spear"),
  },
  ...move("Ruch", "spear", EDISON, {
    open: { title: "Twoja tura", text: "W turze wysyłasz jednego wynalazcę. Kliknij „Włócznię”." },
    choose: { title: "Wybierz Edisona", text: "Wkłada tyle klocków, ile ma: 1 elektryczności i 1 mechaniki." },
    place: { title: "Włóż klocki", text: "To kończy Twoją turę." },
  }),
  { done: (game) => game.turn === 1 },
  {
    chapter: "Ruch",
    title: "Edison zasnął",
    text: "Kto pracował, ten śpi. Budzi go kawa albo przycisk „Obudź śpiących”, który kosztuje całą turę.",
    target: [tile(EDISON), ".game-me__action"],
    ready: calm,
  },
  {
    chapter: "Ruch",
    title: "Teraz gra bot",
    text: "Budujecie te same wynalazki, na zmianę.",
    target: ".game-board",
    dim: false,
    bot: true,
    done: (game) => game.turn === 2,
  },
  ...move("Ruch", "spear", CURIE, {
    open: { title: "Dokończ włócznię", text: "Brakuje 1 elektryczności i 1 chemii." },
    choose: { title: "Wybierz Marię", text: "Ma dokładnie to, czego brakuje." },
    place: { title: "Ostatnie klocki", text: "Włóż je, a wynalazek będzie gotowy." },
  }),
  { done: (game) => game.rewardRound && !game.burst },

  /* ---------- Nagrody ---------- */
  {
    chapter: "Nagrody",
    title: "Wszystko dla Ciebie",
    text: "Wszystkie klocki są Twoje, więc zabierasz kartę i oba żetony.",
    target: [".rewards__list", ".rewards__take-all"],
    allow: ".rewards__take-all",
    done: (game) => !game.rewardRound,
  },
  {
    chapter: "Nagrody",
    title: "Karta to teraz Twój patent",
    text: <PatentLegend name="spear" inventedBy="Marie Skłodowska-Curie" />,
    target: '[data-loot-target="me-patents"]',
    ready: calm,
  },
  {
    chapter: "Nagrody",
    title: "Żetony pomagają",
    text: (
      <TokenLegend
        rows={[
          {
            item: { type: "upgrade-2", name: "Ulepszenie 2", icon: upgradeIcon, value: 2 },
            name: "Ulepszenie",
            text: "podnosi statystykę o 1, tutaj z 1 na 2.",
          },
          {
            item: { type: "chain", name: "Łańcuch", icon: chainIcon },
            name: "Łańcuch",
            text: "zastępuje brakujący numer karty. Zaraz się przyda.",
          },
        ]}
      />
    ),
    target: ".game-me__equipment",
  },
  { ready: calm, bot: true, done: (game) => game.turn === 4 },
  {
    chapter: "Nagrody",
    title: "Ulepsz Einsteina",
    text: "Przeciągnij ulepszenie na jego matematykę. To nie kończy tury.",
    target: [token("upgrade-2"), tile(EINSTEIN)],
    drag: token("upgrade-2"),
    drop: (hover) => hover.inventorId === EINSTEIN && (hover.target === null || hover.target === MATH),
    ready: calm,
    done: (game) => game.me.inventors.find(({ id }) => id === EINSTEIN).stats[MATH] === 2,
  },
  ...move("Nagrody", "smoke-signals", EINSTEIN, {
    open: { title: "Dokończ „Sygnały dymne”", text: "Bot włożył tu 1 klocek. Brakuje 3." },
    choose: { title: "Wybierz Einsteina", text: "Po ulepszeniu ma wszystkie 3." },
    place: { title: "Włóż klocki", text: "I drugi wynalazek gotowy." },
  }),
  { done: (game) => game.rewardRound && !game.burst },
  {
    chapter: "Nagrody",
    title: "Podział nagród",
    text: "Bot też tu budował, więc każdy bierze jedną. Pierwszy wybiera ten, kto włożył więcej klocków, czyli Ty. Weź kartę.",
    target: [".rewards__slot--invention", ".rewards__queue"],
    allow: ".rewards__slot--invention button",
    hold: true,
    done: (game) => !game.rewardRound || Object.keys(game.rewardRound.picks).length > 0,
  },
  { bot: true, hold: true, done: (game) => !game.rewardRound },

  /* ---------- Punkty ---------- */
  {
    chapter: "Punkty",
    title: "Zobacz swoje punkty",
    text: "Masz już 6. Kliknij je, żeby zobaczyć, skąd są.",
    target: POOL,
    allow: POOL,
    hold: true,
    ready: calm,
    done: (game) => game.pointsOwnerId === 1,
  },
  {
    chapter: "Punkty",
    title: "Sekwencja i łańcuch",
    text: (
      <>
        <p><T text="Karty z numerami po kolei od 0 to sekwencja. Daje <strong>ostatni numer × 2</strong> punktów." /></p>
        <SequenceDemo />
        <p><T text="Masz 0 i 2. Brakujące 1 zastąpił łańcuch." /></p>
      </>
    ),
    target: ".points-dialog .sequence-track",
    hold: true,
  },
  {
    chapter: "Punkty",
    title: "Reszta punktów",
    text: (
      <ul className="tutorial-list">
        <li><T text="<strong>Karty:</strong> 1 punkt w pierwszej erze, w każdej kolejnej o 1 więcej" /></li>
        <li><T text="<strong>Żetony punktów:</strong> 1, 3 albo 5" /></li>
        <li><T text="<strong>Zadania wynalazców:</strong> 6, 12 albo 18 za ulepszenie wszystkich kolorowych statystyk" /></li>
      </ul>
    ),
    target: ".points-dialog__groups",
    also: ".points-dialog__close",
    allow: ".points-dialog__close",
    hint: "Kliknij „Zamknij”",
    hold: true,
    done: (game) => game.pointsOwnerId === null,
  },

  /* ---------- Nowa era ---------- */
  {
    chapter: "Nowa era",
    title: "Koniec ery",
    text: "Na stole został jeden wynalazek, więc przepadł i era się skończyła. Teraz rozdamy nowe karty i nagrody.",
    target: ".game-board",
    hold: true,
  },
  {
    chapter: "Nowa era",
    title: "Era 2: patent wart 2 punkty",
    text: (
      <>
        <p><T text="Z każdą erą wynalazki są trudniejsze, ale karta daje więcej:" /></p>
        <EraLadder />
      </>
    ),
    target: ".era-track",
    ready: (game) => game.eraIndex === 1 && !game.dealing,
  },
  {
    chapter: "Nowa era",
    title: "Co przechodzi dalej?",
    text: "Karty, żetony i ulepszenia zostają. Kto spał, śpi dalej.",
    target: ".game-me",
  },
  {
    chapter: "Nowa era",
    title: "Przedłuż sekwencję",
    text: "„Kości do gry” mają numer 3. Z tą kartą Twoja sekwencja da 6 punktów zamiast 4.",
    target: card("dices"),
  },
  { chapter: "Gotowe", title: "Tutorial ukończony!", end: true },
];

export const TUTORIAL = {
  steps: STEPS,
  // stół w kolejnych erach: wynalazek i jego dwa żetony
  boards: [
    [
      ["spear", "upgrade-2", "chain"],
      ["smoke-signals", "coffee", "points-1"],
      ["fire", "upgrade-3", "any-points"],
    ],
    [
      ["hourglass", "upgrade-3", "coffee"],
      ["dices", "upgrade-2", "points-3"],
      ["water-mill", "chain", "upgrade-2"],
    ],
  ],
  // ruchy bota w kolejnych turach: [numer wynalazcy, wynalazek]
  botMoves: {
    1: [2, "smoke-signals"], // Hipokrates: 1 klocek chemii
    3: [1, "fire"],
  },
};

// Ustawienia gry w tutorialu (jak z panelu tworzenia gry)
export const TUTORIAL_SETUP = {
  teams: [xxCenturyTeam, anquityTeam],
  bots: [false, true],
  eras: PLAYABLE_ERAS,
  botLevel: "easy",
  turnTime: null,
};
