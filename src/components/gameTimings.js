/* Tempo gry: ile co trwa. s albo ms, jak w opisie */

// Tempo botów (ms), żeby dało się śledzić ich ruchy
export const TURN_GAP = 1200; // zanim bot zacznie swoją turę
export const AFTER_BOT = 800; // po klockach bota, zanim ruszy następny gracz
export const AFTER_BLIND = 1700; // to samo w Eurece: trzeba zdążyć przeczytać, co weszło
export const BOT_THINK = 700; // zanim bot ogłosi kolejny ruch w tej samej turze
export const BOT_ACT = 1600; // jak długo widać zapowiedź, zanim go wykona
export const BOT_UPGRADE_SHOW = 1800; // jak długo po ulepszeniu widać, kto i co ulepszył
export const BOT_PICK = 1300; // zanim wybierze nagrodę

export const BOT_EMOTE_DELAY = 1100; // ms po rozdaniu nagród, żeby emotka nie zlała się z ich lotem

export const LAST_CALL = 15; // s, dogrywka po ostatniej erze: czas każdego człowieka na ulepszenia
export const LAST_CALL_SHOW = 1000; // ms, jak długo widać ulepszenie bota w dogrywce
export const LAST_CALL_BOT = 1400; // ms przed każdym ulepszeniem bota w dogrywce
export const LAST_SPIN = 1600; // ms, jak długo widać wynik ruletki, która kręciła się jeszcze po czasie
export const LAST_CALL_END = 1800; // ms, żeby ostatnie punkty zdążyły dolecieć przed podliczeniem

export const EMOTE_PAUSE = 5000; // ms, zanim ten sam gracz wyśle następną emotkę
export const REST_SHOW = 3000; // ms, jak długo trwa pobudka kosztem tury
export const SECRET_REST = 1500; // ms, to samo, gdy pobudki nie widać (Szemrany)
export const BLIND_SHOW = 3200; // ms, jak długo widać, co weszło do ukrytego wynalazku
export const TIME_UP_SHOW = 2800; // ms, jak długo widać napis o końcu czasu
export const TURN_FLASH = 1300; // ms, zabarwienie ekranu na początku tury (tyle co turn-flash w Game.css)
export const GROWTH_TIME = 30; // s na ulepszenia po erze w szybkiej grze
export const HELP_TIME = 25; // s na wybór żetonów za ostatnie miejsce
export const HELP_BOT = 1200; // ms, zanim bot je wybierze
export const GROWTH_BOT = 350; // ms, zanim bot wybierze te ulepszenia
export const GROWTH_END = 900; // ms od ostatniego zatwierdzenia do następnej ery
// Ostatnie sekundy mojej tury: ile zostało → głośność tyknięcia
export const TICK_VOLUMES = { 5: 0.25, 4: 0.35, 3: 0.48, 2: 0.64, 1: 0.8 };

// Gra sieciowa
export const REMOTE_ACT = 450; // ms, zapowiedź ruchu innego gracza, zanim polecą jego klocki
export const CATCH_UP_FROM = 3; // tyle zaległych ruchów to już nadrabianie
export const CATCH_UP_ACT = 60; // ms na każdy krok przy nadrabianiu
export const REMOTE_NOTICE = 2600; // ms, jak długo widać, co ktoś zrobił z żetonem
export const IDLE_GRACE = 12000; // ms ponad limit, po których za nieobecnego decyduje prowadzący

export const SECRET_ACT = 450; // ms, ile trwa ruch bota, którego nie widać (Szemrany)

// Rozkładanie wynalazków na początku gry: karty spadają po kolei jak stempel.
// Czasy muszą się zgadzać z animacjami .game-board--dealing w Game.css.
// najpierw panele graczy wychodzą z ognia (.game--entering), gdy ogień zgaśnie, na środku
// pojawia się ERA i nazwa epoki (.game-era), a dopiero po niej spadają karty
const FIRE_OUT = 2.0; // s, ogień zgasł (backdrop-fire-out w GameBackdrop.css: 0.4s + 1.6s)
const ERA_AT = FIRE_OUT; // s, pojawia się napis z erą
const ERA_SHOW = 2.6; // s, jak długo widać napis
const PASSING_SHOW = 4.4; // s, a razem z listą, od kogo są nowe zestawy naukowców
export const DEAL_STEP = 0.24; // s między kolejnymi kartami
export const DEAL_FALL = 0.6; // s jednego spadania
// Kolejna era: bez ognia, napis ERA zaraz po wyrzuceniu ostatniego wynalazku
const NEXT_ERA_AT = 0.2;
export const dealTiming = (deal, cards) => {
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
export const NEXT_ERA_DELAY = 1700;
// Przed finałem dłużej, żeby ostatnie nagrody zdążyły dolecieć do graczy
export const FINALE_DELAY = 3400;
// ms dłużej, gdy ktoś dostaje żetony za ostatnie miejsce, żeby zdążyć to przeczytać
export const HELP_SHOW = 2600;
