/* Testowe rozgrywki samych botów, do balansu kart. Bez ekranu i animacji, ale na tych samych
   zasadach co gra: gameLogic.js, botLogic.js, inventions.js i tokenPool.js są wczytywane wprost.
   Przebieg tury, ery i dogrywki odwzorowuje Game.jsx (advanceTurn, finishRound, closeEra);
   po zmianie zasad tam trzeba poprawić też tutaj.

   Uruchom z katalogu projektu:
     node scripts/simulate-games.mjs [liczba gier = 50] [easy|hard = hard] [liczba graczy = 2,3,4,5]
   np. node scripts/simulate-games.mjs 200 hard 3
   Dopisek --json wypisuje surowe wyniki zamiast tabel, a --seed=7 rozdaje inne gry.
   Trudne boty liczą długo, więc gry rozkładają się na kilka procesów (połowa rdzeni).
   Ta sama gra (numer i ziarno) wychodzi zawsze tak samo, więc dwa zestawy kart
   porównuje się na tych samych rozdaniach. */

import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const args = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const asJson = process.argv.includes("--json");
const GAMES = Number(args[0] ?? 50);
const LEVEL = args[1] ?? "hard";
const COUNTS = (args[2] ?? "2,3,4,5").split(",").map(Number);
const SEED = Number(process.argv.find((arg) => arg.startsWith("--seed="))?.slice(7) ?? 1);
const MAX_TURNS = 3000; // bezpiecznik: gra, która się zacięła

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
  // bez pakowania zależności: nie rusza node_modules/.vite, z którego korzysta npm run dev
  optimizeDeps: { noDiscovery: true, include: [] },
  logLevel: "error",
});
const load = (path) => server.ssrLoadModule(path);
const logic = await load("/src/components/gameLogic.js");
const bot = await load("/src/components/botLogic.js");
const { ERAS, eraPool } = await load("/src/data/inventions.js");
const { eraTokens } = await load("/src/data/tokenPool.js");
const { TEAMS } = await load("/src/data/teams.js");

const sum = (list) => list.reduce((total, value) => total + value, 0);
const mean = (list) => (list.length ? sum(list) / list.length : 0);
const deviation = (list) => {
  const average = mean(list);
  return Math.sqrt(mean(list.map((value) => (value - average) ** 2)));
};

// "upgrade-3" → value: 3, "points-2" → points: 2 (jak ITEMS w Game.jsx)
const toItem = (type) => {
  const number = Number(type.split("-")[1]);
  return {
    type,
    name: type,
    ...(type.startsWith("upgrade") && { value: number }),
    ...(type.startsWith("points") && { points: number }),
  };
};
const dealEra = (era, playerCount) =>
  logic.dealBoard(eraPool(era), logic.boardSize(playerCount), eraTokens(era, logic.boardSize(playerCount)).map(toItem));

/* ---------- Jedna gra ---------- */

function playGame(teams) {
  let players = teams.map((team, i) => ({
    id: i + 1,
    name: `Bot ${i + 1}`,
    team: team.name,
    inventors: logic.createInventors(team, i + 1),
    equipment: [],
    inventions: [],
  }));
  let turn = 0;
  let turns = 0;
  const eras = [];
  const cards = [];
  const tokensUsed = {};
  const spend = (player, item) => {
    const key = item.flipped ? "flipped" : item.type;
    tokensUsed[key] = (tokensUsed[key] ?? 0) + 1;
    players = logic.spendItem(players, player.id, item.id);
  };
  const upgrade = (player, move) => {
    players = logic.upgradeInventor(players, player.id, move.inventorId, move.statIndex);
    spend(player, move.item);
  };

  for (const era of ERAS) {
    let board = dealEra(era, players.length);
    const stat = {
      era,
      cards: board.length,
      needed: mean(board.map(({ requirements }) => sum(requirements))),
      // siła wynalazców na wejściu do ery: suma statystyk jednego, średnio
      power: mean(players.flatMap(({ inventors }) => inventors.map(({ stats }) => sum(stats)))),
      turns: 0,
      places: 0,
      rests: 0,
      idle: 0,
      blocks: 0,
      wasted: 0,
      created: 0,
    };
    const placesOn = new Map();

    // Podział nagród za ukończony wynalazek; zwraca true, gdy era się skończyła
    const complete = (invention, finisherId) => {
      let round = logic.startRewardRound(invention, finisherId, players);
      if (round.pickOrder.length === 1) round = logic.takeAllRewards(round, finisherId);
      while (!logic.isRoundFinished(round)) {
        const pickerId = logic.getCurrentPicker(round);
        const reward = bot.chooseBotReward({
          player: players.find(({ id }) => id === pickerId),
          round,
          board,
          eraInventions: eraPool(era),
          level: LEVEL,
        });
        round = logic.pickReward(round, pickerId, reward);
      }
      players = logic.giveRewards(players, round);
      board = logic.removeFromBoard(board, invention.id);
      stat.created++;
      cards.push({
        name: invention.name,
        era,
        places: placesOn.get(invention.id) ?? 0,
        builders: round.pickOrder.length,
      });
      return board.filter(Boolean).length <= 1;
    };

    let eraOver = false;
    while (!eraOver) {
      if (++turns > MAX_TURNS) throw new Error(`Gra się zacięła w erze ${era}`);
      stat.turns++;
      let player = players[turn];

      // śpią wszyscy, a kawy nie ma: tura idzie na pobudkę
      if (
        logic.allAsleep(player) &&
        !player.equipment.some((item) => logic.getItemAction(item) === "coffee")
      ) {
        players = logic.wakeAll(players, player.id);
        stat.rests++;
        turn = (turn + 1) % players.length;
        continue;
      }

      for (let turnOver = false; !turnOver && !eraOver; ) {
        player = players[turn];
        const move = bot.decideBotMove({
          player,
          players,
          board,
          eraInventions: eraPool(era),
          level: LEVEL,
        });
        if (move.type === "place" || move.type === "bonus") {
          const stats = move.type === "place" ? move.inventor.stats : move.contribution;
          const before = board.find((entry) => entry?.id === move.inventionId);
          const size = logic.contributionSize(logic.getContribution(before, stats));
          board = logic.placeBlocks(board, move.inventionId, player.id, stats);
          stat.blocks += size;
          if (move.type === "place") {
            stat.places++;
            stat.wasted += sum(stats) - size;
            placesOn.set(move.inventionId, (placesOn.get(move.inventionId) ?? 0) + 1);
            players = logic.putToSleep(players, player.id, move.inventor.id);
            turnOver = true;
          } else spend(player, move.item);
          const after = board.find((entry) => entry?.id === move.inventionId);
          if (logic.isInventionComplete(after)) eraOver = complete(after, player.id);
        } else if (move.type === "upgrade") upgrade(player, move);
        else if (move.type === "flip") players = logic.flipItem(players, player.id, move.item.id);
        else if (move.type === "coffee") {
          players = logic.wakeAll(players, player.id);
          spend(player, move.item);
        } else {
          if (move.type === "rest") {
            players = logic.wakeAll(players, player.id);
            stat.rests++;
          } else stat.idle++;
          turnOver = true;
        }
        if (turnOver) turn = (turn + 1) % players.length;
      }
    }
    eras.push({ ...stat, points: players.map((player) => logic.getPoints(player).total) });
  }

  // Dogrywka: ostatnie ulepszenia przed podliczeniem
  for (const { id } of players) {
    for (;;) {
      const player = players.find((entry) => entry.id === id);
      const move = bot.decideLastUpgrade(player, LEVEL);
      if (!move) break;
      if (move.type === "flip") players = logic.flipItem(players, id, move.item.id);
      else upgrade(player, move);
    }
  }

  const results = players.map((player, seat) => ({
    seat: seat + 1,
    team: player.team,
    points: logic.getPoints(player),
    patents: player.inventions.length,
    enlightened: player.inventors.filter(logic.isEnlightened).map(({ name }) => name),
    left: player.equipment.length,
  }));
  const top = Math.max(...results.map(({ points }) => points.total));
  const winners = results.filter(({ points }) => points.total === top).length;
  return {
    playerCount: players.length,
    turns,
    eras,
    cards,
    tokensUsed,
    results: results.map((row) => ({
      ...row,
      win: row.points.total === top ? 1 / winners : 0, // remis: dzielona wygrana
    })),
  };
}

/* ---------- Rozgrywki ---------- */

// Losowość z ziarna (mulberry32) zamiast Math.random
const seededRandom = (seed) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Drużyny i miejsca po kolei, żeby każda zagrała podobnie często i z każdego miejsca
const runGame = (i) => {
  Math.random = seededRandom(SEED * 1_000_003 + i * 7919);
  const count = COUNTS[i % COUNTS.length];
  const round = Math.floor(i / COUNTS.length);
  const teams = Array.from({ length: count }, (_, seat) => {
    const step = 1 + (Math.floor(round / TEAMS.length) % (TEAMS.length - 1));
    return TEAMS[(round + seat * step) % TEAMS.length];
  });
  return playGame(teams);
};

// Proces pomocniczy: dostaje numery gier i odsyła wyniki
if (process.send) {
  process.on("message", (i) => process.send({ i, game: runGame(i) }));
  process.on("disconnect", () => process.exit());
  await new Promise(() => {});
}
await server.close();

const games = [];
let nextGame = 0;
await Promise.all(
  Array.from(
    { length: Math.min(GAMES, Math.max(1, Math.floor(availableParallelism() / 2))) },
    () =>
      new Promise((resolve, reject) => {
        const child = fork(fileURLToPath(import.meta.url), process.argv.slice(2));
        const give = () => {
          if (nextGame < GAMES) child.send(nextGame++);
          else {
            child.off("exit", reject);
            child.disconnect();
            resolve();
          }
        };
        child.on("exit", reject);
        child.on("message", ({ i, game }) => {
          games[i] = game;
          give();
        });
        give();
      })
  )
);

/* ---------- Podsumowanie ---------- */

const round = (value, digits = 2) => Number(value.toFixed(digits));
const percent = (value) => `${Math.round(value * 100)}%`;
const groupBy = (list, key) => {
  const groups = new Map();
  for (const entry of list) groups.set(key(entry), [...(groups.get(key(entry)) ?? []), entry]);
  return groups;
};

if (asJson) console.log(JSON.stringify(games));
else {
  console.log(`${GAMES} gier, boty: ${LEVEL}, graczy: ${COUNTS.join(", ")}\n`);

  console.log("Ery (tempo: ruchy na wynalazek = włożenia klocków / ukończone wynalazki)");
  console.table(
    ERAS.map((era, i) => {
      const rows = games.map((game) => ({ ...game.eras[i], players: game.playerCount }));
      const all = (key) => sum(rows.map((row) => row[key]));
      return {
        era,
        "klocki na kartę": round(mean(rows.map(({ needed }) => needed))),
        "siła wynalazcy": round(mean(rows.map(({ power }) => power))),
        "klocki na ruch": round((all("blocks") / all("places"))),
        "zmarnowane %": percent(all("wasted") / (all("blocks") + all("wasted"))),
        "ruchy na wynalazek": round(all("places") / all("created")),
        "tury na wynalazek": round(all("turns") / all("created")),
        "rundy w erze": round(mean(rows.map((row) => row.turns / row.players))),
        "pobudki %": percent(all("rests") / all("turns")),
        "bez ruchu": all("idle"),
      };
    })
  );

  console.log("Liczba graczy");
  console.table(
    [...groupBy(games, ({ playerCount }) => playerCount)].map(([count, group]) => {
      const sorted = group.map(({ results }) =>
        results.map(({ points }) => points.total).sort((a, b) => b - a)
      );
      return {
        graczy: count,
        gier: group.length,
        "kart na stole": group[0].eras[0].cards,
        "tur w grze": round(mean(group.map(({ turns }) => turns)), 0),
        "tur na gracza": round(mean(group.map(({ turns }) => turns / count)), 1),
        "punkty średnio": round(mean(sorted.flat()), 1),
        zwycięzca: round(mean(sorted.map(([first]) => first)), 1),
        "przewaga nad 2.": round(mean(sorted.map(([first, second]) => first - second)), 1),
      };
    })
  );

  const seats = games.flatMap(({ results, playerCount }) =>
    results.map((row) => ({ ...row, playerCount }))
  );
  // wygrane względem uczciwego udziału (1 / liczba graczy): 100% = tyle, ile wypada
  const luck = (rows) => percent(sum(rows.map(({ win }) => win)) / sum(rows.map((r) => 1 / r.playerCount)));

  console.log("Za co są punkty (średnio na gracza)");
  console.table(
    ["inventions", "sequence", "tokens", "quests", "total"].map((key) => ({
      za: key,
      punkty: round(mean(seats.map(({ points }) => points[key]))),
      udział: percent(sum(seats.map(({ points }) => points[key])) / sum(seats.map(({ points }) => points.total))),
    }))
  );

  const table = (title, key) => {
    console.log(title);
    console.table(
      [...groupBy(seats, key)]
        .sort(([a], [b]) => (a > b ? 1 : -1))
        .map(([name, rows]) => ({
          nazwa: name,
          gier: rows.length,
          "wygrane wobec średniej": luck(rows),
          punkty: round(mean(rows.map(({ points }) => points.total)), 1),
          zadania: round(mean(rows.map(({ points }) => points.quests)), 1),
          oświeceni: round(mean(rows.map(({ enlightened }) => enlightened.length))),
        }))
    );
  };
  table("Drużyny (100% = tyle wygranych, ile wypada)", ({ team }) => team);
  table("Miejsca przy stole", ({ seat }) => seat);

  console.log("Oświecenia wynalazców (w ilu grach swojej drużyny)");
  console.table(
    TEAMS.flatMap((team) => {
      const rows = seats.filter((row) => row.team === team.name);
      return team.inventors.map(({ name, questReward }) => ({
        wynalazca: name,
        nagroda: questReward,
        oświecony: percent(rows.filter((r) => r.enlightened.includes(name)).length / (rows.length || 1)),
      }));
    })
  );

  console.log("Karty: ile ruchów zajmuje ukończenie");
  const made = groupBy(games.flatMap(({ cards }) => cards), ({ name }) => name);
  console.table(
    ERAS.flatMap(eraPool).map(({ name, era, requirements }) => {
      const rows = made.get(name) ?? [];
      return {
        karta: name,
        era,
        przepis: requirements.join(" "),
        klocki: sum(requirements),
        ukończona: rows.length,
        ruchy: round(mean(rows.map(({ places }) => places))),
        odchylenie: round(deviation(rows.map(({ places }) => places))),
        budujących: round(mean(rows.map(({ builders }) => builders))),
      };
    })
  );

  const used = {};
  for (const { tokensUsed } of games) {
    for (const [type, count] of Object.entries(tokensUsed)) used[type] = (used[type] ?? 0) + count;
  }
  console.log("Użyte żetony na grę");
  console.table(Object.fromEntries(Object.entries(used).map(([k, v]) => [k, round(v / GAMES)])));
}
