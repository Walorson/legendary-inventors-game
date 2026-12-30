import { effectsVolumeFactor } from "./settings";
import wakingUp from "./assets/sounds/waking-up.m4a";
import puttingBlocks from "./assets/sounds/putting-blocks.m4a";
import menuHover from "./assets/sounds/menu-hover.m4a";
import itemGet from "./assets/sounds/item-get.m4a";
import inventorUpgrade from "./assets/sounds/inventor-upgrade.m4a";
import inventorSleep from "./assets/sounds/inventor-sleep.m4a";
import inventionOpening from "./assets/sounds/invention-opening.m4a";
import inventionFinish from "./assets/sounds/invention-finish.m4a";
import gameButton from "./assets/sounds/game-button.m4a";
import cardSlam from "./assets/sounds/card-slam.m4a";
import fireIntro from "./assets/sounds/fire-intro.m4a";
import eraStart from "./assets/sounds/era-start.m4a";
import discardToken from "./assets/sounds/discard-token.m4a";
import tick from "./assets/sounds/turn/tick.m4a";
import forge from "./assets/sounds/turn/forge.m4a";
import roulette from "./assets/sounds/turn/roulette.m4a";
import nirvana from "./assets/sounds/turn/nirvana.m4a";
import yourTurn from "./assets/sounds/turn/your-turn.m4a";
import fanfare from "./assets/sounds/finale/fanfare.m4a";
import drumRoll from "./assets/sounds/finale/drum-roll.m4a";
import scoreCount from "./assets/sounds/finale/score-count.m4a";
import firework1 from "./assets/sounds/finale/firework-1.m4a";
import firework2 from "./assets/sounds/finale/firework-2.m4a";
import firework3 from "./assets/sounds/finale/firework-3.m4a";
import scream1 from "./assets/sounds/screams/scream1.m4a";
import scream2 from "./assets/sounds/screams/scream2.m4a";
import scream3 from "./assets/sounds/screams/scream3.m4a";
import emoteAngry from "./assets/sounds/emotes/angry.m4a";
import emoteCry from "./assets/sounds/emotes/cry.m4a";
import emoteDisagree from "./assets/sounds/emotes/disagree.m4a";
import emoteLaugh from "./assets/sounds/emotes/laugh.m4a";
import emoteLike from "./assets/sounds/emotes/like.m4a";
import emoteRude from "./assets/sounds/emotes/rude.m4a";
import emoteQuestion from "./assets/sounds/voices/female/hm2.m4a";
import { FEMALE_INVENTORS } from "./data/teams";

/* Dźwięki gry, z głośnością z Opcje → Efekty. Muzyka w trakcie gry: music.js.
   Pliki .m4a robi scripts/compress-media.mjs z nagrań w originals/sounds/. */

// Ustawienia każdego efektu:
//   volume: względna głośność, start: od której sekundy nagrania (pomija ciszę na początku),
//   maxDuration: najdłużej ile ms gra (potem cichnie przez `fade` ms i milknie). Plik jest przycięty
//   niewiele dalej: żeby grał dłużej, trzeba też zmienić LENGTH w compress-media.mjs
export const SOUNDS = {
  wakingUp: { url: wakingUp, volume: 0.5, maxDuration: 2000, fade: 700 },
  // dźwięk narasta: najgłośniej jest 0,7 s od początku nagrania
  puttingBlocks: { url: puttingBlocks, peak: 0.7 },
  menuHover: { url: menuHover, volume: 0.6 },
  itemGet: { url: itemGet },
  inventorUpgrade: { url: inventorUpgrade },
  inventorSleep: { url: inventorSleep, volume: 0.5 },
  inventionOpening: { url: inventionOpening },
  // uderzenie (impact) zaczyna się 0,12 s od początku nagrania: tyle przed wybuchem startuje
  inventionFinish: { url: inventionFinish, peak: 0.12 },
  // nagranie ma kilka zgnieceń po kolei; gra tylko pierwsze (ok. 2 s)
  discardToken: { url: discardToken, maxDuration: 2100, fade: 350 },
  gameButton: { url: gameButton, volume: 0.7 },
  // początek gry: karta uderza o stół (uderzenie 0,1 s od początku), ogień, wejście ery
  cardSlam: { url: cardSlam, peak: 0.1, volume: 0.8 },
  fireIntro: { url: fireIntro },
  // nagranie ma prawie 7 s: gra przez napis i pierwsze karty, potem cichnie
  eraStart: { url: eraStart, maxDuration: 4200, fade: 1500 },
  // tura (pliki robi scripts/make-turn-sounds.mjs): dzwonek na jej początku i tykanie pod koniec
  yourTurn: { url: yourTurn, volume: 0.3 },
  tick: { url: tick },
  // kuźnia: trzy uderzenia młota równo z animacją (ForgeDialog.css)
  forge: { url: forge, volume: 0.6 },
  // kasyno: piłka toczy się i wpada do przegródki, tak długo jak w animacji (SPIN_TIME w casino.js)
  roulette: { url: roulette, volume: 0.5 },
  // Naukowiec: wynalazca osiąga Nirwanę (misa dźwiękowa)
  nirvana: { url: nirvana, volume: 0.7 },
  // finał gry (pliki robi scripts/make-finale-sounds.mjs, można je podmienić na nagrania):
  // podliczanie punktów, werbel (uderzenie 2,2 s od początku) i fanfary zwycięzcy
  scoreCount: { url: scoreCount, volume: 0.7 },
  drumRoll: { url: drumRoll, peak: 2.2 },
  fanfare: { url: fanfare },
};

// Dźwięki emotek; klucz to id emotki z data/emotes.js
export const EMOTE_SOUNDS = {
  angry: { url: emoteAngry },
  cry: { url: emoteCry },
  laugh: { url: emoteLaugh },
  like: { url: emoteLike },
  // nagrania nierówno głośne: volume wyrównuje je do pozostałych emotek
  disagree: { url: emoteDisagree, volume: 2 },
  question: { url: emoteQuestion, volume: 1.4 },
  rude: { url: emoteRude, volume: 0.35 },
};

// Wybuchy fajerwerków (losowany jeden), cichsze od fanfar
export const FIREWORKS = [firework1, firework2, firework3].map((url) => ({ url, volume: 0.45 }));

// Krzyki do jumpscare'u przed menu (losowany jeden). start pomija ciszę na początku,
// żeby krzyk zaczynał się równo ze skokiem twarzy
export const SCREAMS = [
  // to nagranie jest ok. 4 razy cichsze od pozostałych: wyrównane do nich
  { url: scream1, start: 0.14, volume: 4 },
  { url: scream2, start: 0.04 },
  { url: scream3, start: 0.05 },
];

// Wczytuje dźwięk zawczasu i ustawia go na początku, żeby potem ruszył bez opóźnienia.
// Zwrócony element podaje się do playEffect jako options.audio
export function prepareEffect({ url, start = 0 }) {
  const audio = new Audio();
  audio.preload = "auto";
  audio.src = url;
  if (start) audio.currentTime = start;
  return audio;
}

// Odtwarzanie rozpoczętej gry po powrocie jest ciche
let muted = false;
export const muteEffects = (on) => {
  muted = on;
};

// Gra efekt i zwraca jego element Audio (null, gdy efekty są wyciszone). sound: wpis z SOUNDS; options nadpisują jego ustawienia (np. { maxDuration: 1200 })
export function playEffect(sound, options = {}) {
  const { url, volume = 1, start = 0, maxDuration, fade = 400 } = { ...sound, ...options };
  const level = Math.min(1, volume * effectsVolumeFactor());
  if (muted || level <= 0) return null;

  const audio = options.audio ?? new Audio(url);
  audio.volume = level;
  if (start && !options.audio) audio.currentTime = start;
  audio.play().catch(() => {
    // przeglądarka nie pozwoliła zagrać: gra idzie dalej bez dźwięku
  });
  if (!maxDuration) return audio;

  // ściszanie od (maxDuration - fade) do maxDuration, potem stop
  const fadeStart = performance.now() + Math.max(0, maxDuration - fade);
  const step = (now) => {
    if (audio.paused || audio.ended) return;
    const progress = (now - fadeStart) / fade;
    if (progress >= 1) {
      audio.pause();
      return;
    }
    if (progress > 0) audio.volume = level * (1 - progress);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  // zapas, gdy karta jest w tle i klatki animacji nie przychodzą
  setTimeout(() => audio.pause(), maxDuration + 100);
  return audio;
}

/* ---------- Głosy wynalazców ("hmm") ---------- */

const voices = (files) => Object.values(files);
const VOICES = {
  male: voices(import.meta.glob("./assets/sounds/voices/male/*.m4a", { eager: true, import: "default" })),
  female: voices(import.meta.glob("./assets/sounds/voices/female/*.m4a", { eager: true, import: "default" })),
};

const voiceGroup = (name) => (FEMALE_INVENTORS.has(name) ? "female" : "male");

export const shuffled = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// Losowe "hmm" z bazy męskiej albo damskiej, zależnie od wynalazcy (po nazwisku)
export function playVoice(name, options) {
  const list = VOICES[voiceGroup(name)];
  const url = list[Math.floor(Math.random() * list.length)];
  playEffect({ url }, options);
}

// Kilka postaci naraz (np. przy budziku): każda swoje "hmm", z małym rozstrzałem w czasie,
// żeby nie brzmiało jak chór. Każda postać dostaje inne nagranie (losowa kolejność bez
// powtórzeń w swojej bazie; powtórka dopiero, gdy postaci jest więcej niż nagrań).
// start: po ilu ms pierwszy głos
export function playVoices(names, { start = 0, gap = 260, jitter = 140 } = {}) {
  const decks = { male: [], female: [] };
  const nextUrl = (group) => {
    if (decks[group].length === 0) decks[group] = shuffled(VOICES[group]);
    return decks[group].pop();
  };
  names.forEach((name, i) => {
    const url = nextUrl(voiceGroup(name));
    const delay = start + i * gap + Math.random() * jitter;
    setTimeout(() => playEffect({ url }), delay);
  });
}
