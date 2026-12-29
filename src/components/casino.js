import { WHEEL } from "./gameLogic";
import { isShortcut } from "../utilities/shortcut";

/* Kasyno (funkcja eksperymentalna Hazard): stałe wspólne dla okna i gry oraz lot piłki.
   Zasady i kolejność przegródek: WHEEL w gameLogic. */

const CASINO_KEY = "KeyH";
export const isCasinoKey = (event) => isShortcut(event, CASINO_KEY);

// Od zakręcenia do wyniku (ms). Tyle samo trwa dźwięk (scripts/make-turn-sounds.mjs)
export const SPIN_TIME = 6200;

export const POCKET_ANGLE = 360 / WHEEL.length;
export const TRACK = 44.5; // promień toru, po którym krąży piłka (koło ma promień 50)
const POCKET = 26.5; // promień, na którym leży w przegródce

const LANDING = 0.8; // część czasu, po której piłka wpada do przegródki (tak samo w dźwięku)
const FALLING = 0.68; // część lotu, po której schodzi z toru
const WHEEL_TURNS = 1.5; // ile obrotów robi koło, a ile piłka w przeciwną stronę
const BALL_TURNS = 6;

const wheelAt = (part) => WHEEL_TURNS * 360 * (1 - (1 - part) ** 2);

// Gdzie są koło i piłka w danej chwili (part: 0–1), licząc od kąta koła przed zakręceniem (from):
// { wheel, ball: kąt na ekranie, radius }
export function flightAt(part, pocket, from) {
  const wheel = from + wheelAt(part);
  const inPocket = (pocket + 0.5) * POCKET_ANGLE;
  if (part >= LANDING) {
    // kołysze się jeszcze między ściankami
    const rest = (part - LANDING) / (1 - LANDING);
    return { wheel, ball: wheel + inPocket + Math.sin(rest * 22) * 3.2 * (1 - rest) ** 3, radius: POCKET };
  }
  const flight = part / LANDING;
  const ball = from + wheelAt(LANDING) + inPocket + BALL_TURNS * 360 * (1 - flight) ** 1.75;
  if (flight < FALLING) return { wheel, ball, radius: TRACK };
  // spada z toru i podskakuje na ściankach przegródek
  const fall = (flight - FALLING) / (1 - FALLING);
  const hop = Math.abs(Math.sin(fall * Math.PI * 3.5)) * (1 - fall) * 5;
  return { wheel, ball, radius: TRACK + (POCKET - TRACK) * fall ** 1.6 + hop };
}
