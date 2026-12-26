import { getPoints } from "./gameLogic";

/* Kiedy bot pokazuje emotkę. Rzadko i losowo, zawsze w związku z własną turą. */

const FINISH_CHANCE = 0.4; // po ukończeniu wynalazku
const LOSING_CHANCE = 0.3; // na początku tury, gdy przegrywa
const LOSING_GAP = 8; // tyle punktów za liderem to już przegrywanie
const FINISH_REST = 1; // przez ile pełnych kolejek po emotce bot milczy
const LOSING_REST = 3;

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Ostatni (albo jeden z ostatnich) i wyraźnie za liderem
export function isLosing(player, players) {
  const totals = players.map((entry) => getPoints(entry).total);
  const mine = getPoints(player).total;
  return mine === Math.min(...totals) && Math.max(...totals) - mine >= LOSING_GAP;
}

// Emotka bota albo null. reason: "finished" (ukończył wynalazek) | "turn" (zaczyna turę),
// turn: numer tury, lastTurn: w której turze bot ostatnio się odezwał (undefined: jeszcze nigdy)
export function chooseBotEmote({ reason, player, players, turn, lastTurn = -Infinity }) {
  const finished = reason === "finished";
  const rest = (finished ? FINISH_REST : LOSING_REST) * players.length;
  if (turn - lastTurn < rest) return null;
  if (!finished && !isLosing(player, players)) return null;
  if (Math.random() >= (finished ? FINISH_CHANCE : LOSING_CHANCE)) return null;
  return pick(finished ? ["like", "laugh"] : ["cry", "angry"]);
}
