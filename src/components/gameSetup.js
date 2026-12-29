import { createInventors, dealBoard, boardSize, layBoard, makeSecret, seatName } from "./gameLogic";
import { itemOf } from "./items";
import { eraPool } from "../data/inventions";
import { teamColor } from "../data/playerColors";
import { eraTokens } from "../data/tokenPool";
import { getSettings } from "../settings";

/* Gracze na początku gry i wynalazki kładzione na stole */

export const DISCARD_SLOTS = 5; // ile ostatnio odrzuconych elementów widać

// Kolejność w tablicy = kolejność tur.
// Drużyny (po jednej na gracza) są wybrane w menu, w panelu tworzenia gry,
// a statystyki wynalazców pochodzą z modelu Inventor.
// bots: na których miejscach grają boty
// names: pseudonimy w grze sieciowej ("" = bez pseudonimu)
// groups: numery drużyn w trybie drużynowym albo null
// quick: szybka gra (tańsze zadania i kilka sekwencji od dowolnego numeru)
// partialQuests: „Częściowe zadanie” (patrz questEarned)
export const createPlayers = (teams, bots, names, groups, quick, partialQuests) =>
  teams.map((team, i) => ({
    id: i + 1,
    name: names?.[i] || seatName(i, bots, names ? "" : getSettings().nickname),
    isBot: bots[i],
    color: teamColor(team.name),
    team: team.name,
    group: groups?.[i] ?? null,
    inventors: createInventors(team, i + 1, quick, partialQuests),
    equipment: [], // przedmioty: na start pusto
    inventions: [], // ukończone wynalazki (patenty)
    flexSequences: quick,
    doneQuests: [], // przeplatanka: oświeceni naukowcy, którzy przeszli już do kogoś innego
    forged: [], // kuźnia: wartości wykutych żetonów (tyle samo punktów)
    spins: 0, // kasyno: ile razy już kręcił
    gifts: {}, // tryb drużynowy: ile żetonów wysłał w każdej erze
  }));

// Na stole leżą tylko wynalazki z bieżącej ery, tyle, ile wynika z liczby graczy (boardSize)
// eureka: z ukrytymi wymaganiami i żetonami (makeSecret w gameLogic)
export const dealEra = (era, playerCount, quick, eureka) => {
  const size = boardSize(playerCount, quick);
  const board = dealBoard(eraPool(era), size, eraTokens(era, size).map(itemOf));
  return eureka ? makeSecret(board) : board;
};

// Stół w tutorialu jest zawsze taki sam (tutorialSteps.jsx)
export const layTutorialBoard = (rows, era) =>
  layBoard(
    rows.map(([name]) => eraPool(era).find((invention) => invention.name === name)),
    rows.flatMap(([, ...tokens]) => tokens.map(itemOf))
  );
