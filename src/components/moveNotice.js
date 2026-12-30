import { getContribution, getForgedValue, inventionTitle, isEnlightened, isNirvana, powerOf, upgradeInventor } from "./gameLogic";
import { forgedItem } from "./items";
import { inventorName } from "../i18n";

// Co pokazać o ruchu bota w pasku nad stołem (TurnNotice), z danymi z chwili zapowiedzi
let nextNotice = 1;

// Co wynalazca osiąga tym ulepszeniem: "nirvana", "enlightenment" albo null
function reachedBy(move, player, inventor) {
  if (move.type !== "upgrade" || !inventor) return null;
  const after = upgradeInventor([player], player.id, inventor.id, move.statIndex)[0].inventors.find(({ id }) => id === inventor.id);
  if (isNirvana(after) && !isNirvana(inventor)) return "nirvana";
  return isEnlightened(after) && !isEnlightened(inventor) ? "enlightenment" : null;
}

export function noticeOf(move, player, board, turn) {
  const invention = board.find((entry) => entry?.id === move.inventionId);
  const inventor = move.inventor ?? player.inventors.find((entry) => entry.id === move.inventorId);
  let { contribution } = move;
  if (move.type === "place") contribution = getContribution(invention, powerOf(move.inventor));
  // tego, co trafia do ukrytego wynalazku, inni nie widzą
  if (invention?.secret) contribution = undefined;
  return {
    key: `notice-${nextNotice++}`,
    turn,
    type: move.type,
    item: move.item,
    other: move.other,
    items: move.items,
    forged:
      move.type === "forge"
        ? forgedItem(getForgedValue(move.item, move.other), move.item, move.other)
        : undefined,
    inventor: inventor && inventorName(inventor.name),
    inventorId: inventor?.id,
    title: (invention ?? move.patent) && inventionTitle(invention ?? move.patent),
    contribution,
    statIndex: move.statIndex,
    from: inventor?.stats[move.statIndex],
    reached: reachedBy(move, player, inventor),
  };
}
