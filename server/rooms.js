/* Pokoje gry sieciowej: lista, lobby i przekazywanie ruchów.

   Serwer nie zna zasad gry. Ustala jedną kolejność ruchów (numer n) i rozsyła je wszystkim,
   a każdy gracz wykonuje je po kolei u siebie. Rozdanie jest to samo, bo wszyscy losują
   z tego samego ziarna (seed). Boty i zegar nieobecnych prowadzi jeden z graczy (driver).

   Miejsce (seat): { kind: "open" | "bot" | "human", playerId, team, profession, ready,
     away: gracza nie ma przy grze, bot: na razie gra za niego bot, paused: gra już raz na niego
     czekała, vacated: wyszedł na dobre }

   Gdy ktoś wyjdzie z trwającej gry, jego miejsce na niego czeka. Za pierwszym razem gra stoi
   RETURN_WAIT, potem pozostali głosują: dalej z botem albo koniec (remis kończy grę). Za każdym
   następnym razem bot wchodzi od razu. Kto wróci, zastępuje swojego bota. Kto wyjdzie na dobre
   (game:abandon), dostaje karę PENALTY. Bez żadnego gracza przy stole pokój się zamyka.

   Trwającą grę można oglądać (game:watch): obserwujący dostaje to samo co gracze, ale nie ma miejsca
   przy stole, nie głosuje, niczego nie prowadzi i nikogo nie zatrzymuje. Gracza, który nic nie robi,
   można zaprosić do pokoju (room:invite); zaproszony wchodzi bez hasła.
   Drużyna (team) to nazwa zestawu wynalazców z data/teams.js albo null (losowa); w mieszanych
   składach liczy się z niej tylko kolor. Profesja (profession) to id z data/professions.js albo null
   (losowa; liczy się tylko w trybie Profesje), a group to numer drużyny graczy w trybie drużynowym (1, 2 albo null: przydzieli się przy starcie). Wtedy miejsc
   jest zawsze TEAM_SEATS, a na starcie po równo w każdej drużynie. */

import { randomInt, randomUUID, timingSafeEqual } from "node:crypto";

const MIN_SEATS = 2;
const MAX_SEATS = 5;
const DEFAULT_SEATS = 3; // nowy pokój; liczbę miejsc twórca zmienia w lobby
const NAME_LENGTH = 24;
const NICKNAME_LENGTH = 16;
const PASSWORD_LENGTH = 32;

const COUNTDOWN = 3000; // ms od gotowości wszystkich do startu
const LOBBY_GRACE = 8000; // ms na powrót po zerwaniu połączenia w lobby
const GAME_GRACE = 3000; // ms, po których zerwane połączenie liczy się jak wyjście z gry
const RETURN_WAIT = Number(process.env.RETURN_WAIT) || 30000; // ms, jak długo gra czeka na powrót
const VOTE_TIME = Number(process.env.VOTE_TIME) || 30000; // ms na głosowanie
const PENALTY = 15 * 60000; // ms bez gier sieciowych za wyjście z trwającej gry
const EMOTE_PAUSE = 4500; // ms między emotkami gracza (w grze 5 s, tu z zapasem na opóźnienia)
const MAX_LOG = 5000; // ruchów w jednej grze
const MAX_HELD = 20; // ruchów wysłanych tuż przed pauzą
const INVITE_PAUSE = 10000; // ms, zanim ten sam pokój zaprosi tego samego gracza jeszcze raz
const DECLINE_PAUSE = 60000; // ms, to samo, gdy odmówił
const PEOPLE_DELAY = 250; // ms: kilka zmian naraz to jedna nowa lista graczy

const CHAT_LENGTH = 200;
const CHAT_KEPT = 60; // wiadomości, które widzi nowy gracz
const CHAT_BURST = { count: 5, time: 5000 }; // najwyżej tyle wiadomości w tylu ms
const PASSWORD_DELAY = 600; // ms po złym haśle, żeby nie dało się go szybko zgadywać

// Ruchy, które może przysłać gracz, i pola, które wolno mu podać
const ACTIONS = new Set([
  "place", "bonus", "upgrade", "flip", "coffee", "rest", "end", "timeup", "pick", "lastDone", "lastEnd",
  "growth", "gift", "forge", "help", "spin", "buy",
]);
const ACTION_FIELDS = [
  "turn", "inventorId", "inventionId", "itemId", "statIndex", "contribution", "flipped", "reward", "reason",
  "era", "upgrades", "to", "withId", "tokens",
];

// Tryby i funkcje włączane przełącznikiem, w kolejności z listy pokoi: drużynowy, szybka gra,
// szemrany, eureka, przeplatanka, mieszane składy, profesje, hazard, kuźnia, częściowe zadanie, brak zmian
const MODES = ["teamPlay", "quick", "shady", "eureka", "shuffle", "mixed", "professions", "gamble", "crafting", "partialQuests", "noStash"];
const forModes = (value) => Object.fromEntries(MODES.map((mode) => [mode, value]));

const DEFAULT_SETTINGS = { eras: [1, 2, 3, 4, 5, 6], botLevel: "easy", turnTime: 45, timed: true, ...forModes(false) };

// Sprawdzanie tego, co przysłał gracz: poprawna wartość albo undefined
const isIn = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const toText = (value, length) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, length) : "";
const isFlag = (value) => (typeof value === "boolean" ? value : undefined);
const SETTINGS = {
  eras: (value) => {
    if (!Array.isArray(value)) return undefined;
    return [...new Set(value)].filter((era) => isIn(era, 1, 6)).sort((a, b) => a - b);
  },
  botLevel: (value) => (["easy", "hard"].includes(value) ? value : undefined),
  turnTime: (value) => (isIn(value, 5, 120) ? value : undefined),
  timed: isFlag,
  ...forModes(isFlag),
};

// Numer drużyny należy do miejsca i zostaje, gdy zmienia się gracz
const MAX_GROUP = 2;
const TEAM_SEATS = 4;
const openSeat = (group) => ({ kind: "open", playerId: null, team: null, profession: null, group, ready: false, away: false, bot: false, paused: false });
const MAX_TEAMS = 30; // najwyżej tyle nazw drużyn wynalazców przyjmuje losowanie
const groupFor = (index) => (index % 2) + 1; // na początku dwie drużyny na zmianę

// Zmienia liczbę miejsc: najpierw znikają puste, potem boty, zawsze od końca
function resize(room, size) {
  while (room.seats.length < size) room.seats.push(openSeat(groupFor(room.seats.length)));
  while (room.seats.length > size) {
    const last = room.seats.findLastIndex(({ kind }) => kind === "open");
    room.seats.splice(last >= 0 ? last : room.seats.findLastIndex(({ kind }) => kind === "bot"), 1);
  }
}

// Czy drużyny są równe albo wyrównają się, gdy gracze bez drużyny zajmą wolne miejsca
const sizeOf = (seats, number) => seats.filter(({ group }) => group === number).length;
const teamsFit = ({ seats }) =>
  seats.length === TEAM_SEATS && [1, 2].every((number) => sizeOf(seats, number) <= TEAM_SEATS / 2);

// Gracze bez drużyny ("–") losowo zajmują wolne miejsca (tak samo jak fillGroups w gameLogic.js)
function fillGroups(seats) {
  for (const seat of shuffled(seats)) {
    seat.group ??= [1, 2].find((number) => sizeOf(seats, number) < TEAM_SEATS / 2);
  }
}

// Miejsca w kolejności tur: drużyny grają na zmianę (tak samo jak alternateSeats w gameLogic.js)
function alternate(seats) {
  const first = seats.filter(({ group }) => group === seats[0].group);
  const second = seats.filter(({ group }) => group !== seats[0].group);
  return first.flatMap((seat, i) => [seat, second[i]]);
}

function shuffled(list) {
  const mixed = [...list];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
}

const samePassword = (a, b) => {
  const [left, right] = [Buffer.from(a), Buffer.from(b)];
  return left.length === right.length && timingSafeEqual(left, right);
};

export function attachRooms(io) {
  const rooms = new Map(); // id → pokój
  // token → { token, id, page, nickname, socket, room, playing, spectating, local, hidden, leaveTimer }
  // playing: jest przy trwającej grze (a nie w menu, z miejscem, które na niego czeka)
  // spectating: pokój, którego grę ogląda; local: gra u siebie na komputerze
  const players = new Map();
  const byId = new Map(); // id → ten sam gracz
  const penalties = new Map(); // token → kiedy mija kara

  /* ---------- Co widzą gracze ---------- */

  const humansOf = (room) => room.seats.filter((seat) => seat.kind === "human" && seat.playerId);
  const memberOf = (room, playerId) => {
    const player = byId.get(playerId);
    return player?.room === room ? player : undefined;
  };
  // Każdy w pokoju ma swoje miejsce
  const membersOf = (room) => room.seats.flatMap(({ playerId }) => memberOf(room, playerId) ?? []);

  // Gracze, którzy patrzą na ten pokój: w lobby wszyscy połączeni, a w grze ci, którzy przy niej są
  const watchersOf = (room) =>
    membersOf(room).filter((player) => player.socket && (room.phase === "lobby" || player.playing));
  const spectatorsOf = (room) => [...players.values()].filter((player) => player.spectating === room && player.socket);
  // Wszyscy, którzy patrzą na grę
  const sendAll = (room, event, data) => {
    for (const player of [...watchersOf(room), ...spectatorsOf(room)]) player.socket.emit(event, data);
  };
  const seatFor = (room, player) => room.seats.find(({ playerId }) => playerId === player.id);
  // Miejsca, na które czeka gra
  const missingIn = (room) => room.seats.filter((seat) => seat.kind === "human" && seat.away && !seat.bot);

  const listing = () =>
    [...rooms.values()].map((room) => ({
      id: room.id,
      name: room.name,
      host: memberOf(room, room.hostId)?.nickname ?? "",
      players: humansOf(room).length,
      taken: room.seats.filter(({ kind }) => kind !== "open").length,
      size: room.seats.length,
      locked: room.password !== "",
      playing: room.phase === "game",
      modes: MODES.filter((mode) => room.settings[mode]),
    }));
  const sendList = () => {
    io.to("browse").emit("rooms", listing());
    sendPeople();
  };

  // Aktywni gracze (okno zapraszania). Wolny jest tylko ten, kto siedzi w menu
  const stateOf = (player) => {
    if (player.room?.phase === "game" || player.local) return "playing";
    if (player.spectating) return "watching";
    if (player.room) return "room";
    return penaltyOf(player) > 0 ? "penalty" : "free";
  };
  // Wyrzuconego z pokoju może do niego zaprosić tylko twórca
  const canInvite = (player, other) =>
    !player.room?.banned.has(other.token) || player.room.hostId === player.id;
  const peopleFor = (player) =>
    [...players.values()]
      .filter((other) => other !== player && other.socket && canInvite(player, other))
      .map((other) => ({ id: other.id, name: other.nickname, state: stateOf(other) }));
  let peopleTimer = null;
  function sendPeople() {
    peopleTimer ??= setTimeout(() => {
      peopleTimer = null;
      for (const player of players.values()) {
        if (player.socket?.rooms.has("people")) player.socket.emit("people", peopleFor(player));
      }
    }, PEOPLE_DELAY);
  }

  // Kto prowadzi boty: pierwszy obecny gracz, najlepiej z widoczną kartą przeglądarki
  // (w schowanej przeglądarka spowalnia zegary)
  const driverOf = (room) => {
    const present = watchersOf(room);
    return (present.find((player) => !player.hidden) ?? present[0])?.id ?? null;
  };

  const haltView = (room, player) => {
    const { phase, endsAt, votes } = room.halt;
    const cast = [...votes.values()];
    return {
      phase,
      endsIn: Math.max(0, endsAt - Date.now()),
      seats: missingIn(room).map((seat) => room.seats.indexOf(seat)),
      bot: cast.filter((vote) => vote === "bot").length,
      end: cast.filter((vote) => vote === "end").length,
      voters: watchersOf(room).length,
      mine: votes.get(player.id) ?? null,
    };
  };

  const viewFor = (room, player) => ({
    id: room.id,
    name: room.name,
    locked: room.password !== "",
    phase: room.phase,
    startsIn: room.startAt ? Math.max(0, room.startAt - Date.now()) : null,
    settings: room.settings,
    seats: room.seats.map((seat) => ({
      id: seat.playerId,
      kind: seat.kind,
      name: seat.kind === "human" ? (memberOf(room, seat.playerId)?.nickname ?? "") : "",
      team: seat.team,
      profession: seat.profession,
      group: seat.group,
      ready: seat.kind === "bot" || seat.ready,
      away: seat.away,
      host: seat.playerId !== null && seat.playerId === room.hostId,
    })),
    seat: room.seats.findIndex((seat) => seat.playerId === player.id),
    host: room.hostId === player.id,
    driver: driverOf(room) === player.id,
    halt: room.halt && haltView(room, player),
  });

  const sendRoom = (room) => {
    for (const player of [...watchersOf(room), ...spectatorsOf(room)]) player.socket.emit("room", viewFor(room, player));
  };
  // Gra, do której gracz może wrócić z menu, albo null
  const sendResume = (player) => {
    const { room } = player;
    const waiting = room?.phase === "game" && !player.playing;
    player.socket?.emit("resume", waiting ? { id: room.id, name: room.name, era: room.era } : null);
  };
  const penaltyOf = ({ token }) => {
    const left = (penalties.get(token) ?? 0) - Date.now();
    if (left <= 0) penalties.delete(token);
    return Math.max(0, left);
  };
  const update = (room) => {
    sendRoom(room);
    sendList();
  };

  /* ---------- Gra ---------- */

  // Każdy ruch dostaje kolejny numer i trafia do dziennika, z którego dogania ten,
  // komu na chwilę zerwało połączenie
  const addAction = (room, action) => {
    const entry = { ...action, n: room.log.length };
    room.log.push(entry);
    sendAll(room, "game:act", entry);
  };

  const gameFor = (room, player) => ({
    ...room.game,
    seat: room.seats.indexOf(seatFor(room, player)),
    elapsed: Date.now() - room.startedAt,
  });

  const actsFrom = (room, from) => room.log.slice(isIn(from, 0, room.log.length) ? from : 0);

  const startGame = (room) => {
    room.startTimer = null;
    room.startAt = null;
    room.phase = "game";
    room.startedAt = Date.now();
    room.log = [];
    const { timed, turnTime, teamPlay, ...rules } = room.settings;
    if (teamPlay) {
      fillGroups(room.seats);
      room.seats = alternate(room.seats);
    }
    room.game = {
      ...rules,
      turnTime: timed ? turnTime : null,
      id: randomUUID(),
      seed: randomUUID(),
      first: randomInt(room.seats.length),
      seats: room.seats.map((seat) => ({
        bot: seat.kind === "bot",
        name: seat.kind === "human" ? (memberOf(room, seat.playerId)?.nickname ?? "") : "",
        team: seat.team,
        profession: seat.profession,
        group: teamPlay ? seat.group : null,
      })),
    };
    room.era = rules.eras[0];
    for (const player of membersOf(room)) player.playing = Boolean(player.socket);
    sendRoom(room);
    for (const player of watchersOf(room)) player.socket.emit("game:start", gameFor(room, player));
    sendList();
  };

  /* ---------- Pauza, głosowanie, bot w zastępstwie ---------- */

  const setHalt = (room, phase, time) => {
    clearTimeout(room.halt?.timer);
    room.halt = {
      phase, // "wait": czekamy na powrót, "vote": pozostali głosują
      endsAt: Date.now() + time,
      votes: new Map(), // id gracza → "bot" | "end"
      timer: setTimeout(() => {
        if (watchersOf(room).length === 0) closeRoom(room);
        else if (phase === "wait") setHalt(room, "vote", VOTE_TIME);
        else finishVote(room);
        sendRoom(room);
        sendList();
      }, time),
    };
  };

  // Gra rusza dalej: najpierw ruchy wysłane tuż przed pauzą, a za tych, których nie ma, boty
  const resume = (room) => {
    clearTimeout(room.halt?.timer);
    room.halt = null;
    room.held.splice(0).forEach((action) => addAction(room, action));
    for (const seat of missingIn(room)) {
      seat.bot = true;
      if (seat.vacated) seat.kind = "bot";
      addAction(room, { type: "takeover", seat: room.seats.indexOf(seat) });
    }
  };

  function finishVote(room) {
    const votes = [...room.halt.votes.values()];
    const forBot = votes.filter((vote) => vote === "bot").length;
    if (forBot > votes.length - forBot) {
      resume(room);
      return;
    }
    addAction(room, { type: "stop" });
    backToLobby(room);
  }

  // Po każdej zmianie obecnych i głosów: czy pauza może się już skończyć
  const checkHalt = (room) => {
    if (!room.halt || watchersOf(room).length === 0) return;
    const missing = missingIn(room);
    if (missing.length === 0) resume(room);
    // nikt z nich już nie wróci, nie ma na co czekać
    else if (room.halt.phase === "wait") {
      if (missing.every((seat) => seat.vacated)) setHalt(room, "vote", VOTE_TIME);
    } else if (watchersOf(room).every(({ id }) => room.halt.votes.has(id))) finishVote(room);
  };

  // Gracz odszedł od trwającej gry, ale może do niej wrócić
  const stepAway = (player) => {
    const { room } = player;
    clearTimeout(player.leaveTimer);
    player.playing = false;
    const seat = seatFor(room, player);
    const first = !seat.paused;
    seat.away = true;
    seat.paused = true;
    room.halt?.votes.delete(player.id);
    if (watchersOf(room).length === 0) setHalt(room, "wait", RETURN_WAIT);
    else if (!room.halt && !first) resume(room);
    else if (!room.halt || (room.halt.phase === "wait" && first)) setHalt(room, "wait", RETURN_WAIT);
    checkHalt(room);
    sendResume(player);
    update(room);
  };

  const comeBack = (player) => {
    const { room } = player;
    clearTimeout(player.leaveTimer);
    player.playing = true;
    const seat = seatFor(room, player);
    seat.away = false;
    if (seat.bot) {
      seat.bot = false;
      addAction(room, { type: "return", seat: room.seats.indexOf(seat) });
    }
    checkHalt(room);
  };

  // Wszystkie miejsca zajęte i wszyscy gotowi: krótkie odliczanie do startu
  const checkReady = (room) => {
    const ready =
      room.phase === "lobby" &&
      room.settings.eras.length > 0 &&
      (!room.settings.teamPlay || teamsFit(room)) &&
      room.seats.every((seat) => seat.kind === "bot" || (seat.kind === "human" && seat.ready && !seat.away));
    if (ready === Boolean(room.startTimer)) return;
    clearTimeout(room.startTimer);
    room.startTimer = ready ? setTimeout(() => startGame(room), COUNTDOWN) : null;
    room.startAt = ready ? Date.now() + COUNTDOWN : null;
  };

  const unreadyAll = (room) => room.seats.forEach((seat) => (seat.ready = false));

  function backToLobby(room) {
    // gra i dziennik zostają do następnego startu: ktoś może jeszcze oglądać finał
    room.phase = "lobby";
    clearTimeout(room.halt?.timer);
    room.halt = null;
    room.held = [];
    unreadyAll(room);
    // obserwujący kończą oglądać u siebie
    spectatorsOf(room).forEach((player) => {
      player.spectating = null;
      player.socket.emit("room", null);
    });
    // kogo nie ma przy grze, nie ma już do czego wracać: jego miejsce jest wolne
    for (const player of membersOf(room).filter(({ playing }) => !playing)) release(player);
    room.seats = room.seats.map((seat) => {
      const isEmpty = seat.kind === "human" && !memberOf(room, seat.playerId);
      if (isEmpty || seat.vacated) return openSeat(seat.group);
      return { ...seat, bot: false, paused: false };
    });
    const present = humansOf(room);
    if (!present.some(({ playerId }) => playerId === room.hostId)) room.hostId = present[0]?.playerId;
  }

  /* ---------- Wchodzenie i wychodzenie ---------- */

  function drop(player) {
    clearTimeout(player.leaveTimer);
    players.delete(player.token);
    byId.delete(player.id);
  }

  // Pokój już nie trzyma miejsca tego gracza
  function release(player) {
    clearTimeout(player.leaveTimer);
    player.room = null;
    player.playing = false;
    if (player.socket) {
      player.socket.emit("room", null);
      sendResume(player);
    } else drop(player);
  }

  function closeRoom(room) {
    clearTimeout(room.startTimer);
    clearTimeout(room.halt?.timer);
    room.halt = null;
    membersOf(room).forEach(release);
    spectatorsOf(room).forEach((player) => {
      player.spectating = null;
      player.socket.emit("game:gone");
    });
    rooms.delete(room.id);
  }

  // Gracz bez połączenia, na którego już nie czekamy
  function forget(player) {
    leaveRoom(player);
    drop(player);
  }

  const enterRoom = (player, room) => {
    const seat = room.seats.find(({ kind }) => kind === "open");
    const { group, team, profession } = seat;
    Object.assign(seat, { ...openSeat(group), kind: "human", playerId: player.id, team, profession });
    player.room = room;
    player.spectating = null;
    player.socket.leave("browse");
    player.socket.emit("chat", room.chat);
  };

  // Wyjście na dobre: z lobby albo z trwającej gry
  function leaveRoom(player) {
    const { room } = player;
    if (!room) return;
    const index = room.seats.indexOf(seatFor(room, player));
    release(player);
    const seat = room.seats[index];
    if (seat && room.phase === "game") {
      // miejsce zostaje w grze i nikt już do niego nie wróci
      Object.assign(seat, { playerId: null, away: true, vacated: true });
      if (seat.bot) seat.kind = "bot";
    } else if (seat) room.seats[index] = openSeat(seat.group);
    const next = humansOf(room)[0];
    if (!next) {
      closeRoom(room);
      sendList();
      return;
    }
    if (room.hostId === player.id) room.hostId = next.playerId;
    checkReady(room);
    checkHalt(room);
    update(room);
  }

  /* ---------- Połączenia ---------- */

  io.on("connection", (socket) => {
    const token = toText(socket.handshake.auth?.token, 64);
    if (token.length < 16) {
      socket.disconnect(true);
      return;
    }
    let player = players.get(token);
    if (!player) {
      player = { token, id: randomUUID(), nickname: "", socket: null, room: null, playing: false, spectating: null, local: false, hidden: false, leaveTimer: null, chatTimes: [] };
      players.set(token, player);
      byId.set(player.id, player);
    }
    // nowe połączenie zastępuje stare (np. po zmianie sieci)
    const old = player.socket;
    player.socket = socket;
    if (old && old !== socket) {
      old.emit("replaced");
      old.disconnect(true);
    }
    clearTimeout(player.leaveTimer);
    // odświeżona strona nie jest już w lobby ani przy grze, a po zerwanym połączeniu jest
    const { page } = socket.handshake.auth;
    const samePage = player.page === page;
    player.page = page;
    if (player.room?.phase === "game") {
      // przy grze jest dopiero, gdy o nią poprosi (game:return)
      player.playing = false;
      if (!seatFor(player.room, player).away) {
        player.leaveTimer = setTimeout(() => stepAway(player), GAME_GRACE);
      }
    } else if (player.room && samePage) {
      seatFor(player.room, player).away = false;
      update(player.room);
    } else if (player.room) leaveRoom(player);
    else socket.emit("room", null);
    sendResume(player);
    socket.emit("penalty", penaltyOf(player), PENALTY);
    sendPeople();

    // Obsługa zdarzenia: dane zawsze są obiektem, a odpowiedź idzie, gdy ktoś na nią czeka
    const on = (event, handler) =>
      socket.on(event, (data, reply) => {
        const answer = typeof reply === "function" ? reply : () => {};
        try {
          handler(data !== null && typeof data === "object" ? data : {}, answer);
        } catch (error) {
          console.error(event, error);
          answer({ error: "server" });
        }
      });
    // Zdarzenia w lobby: tylko dla gracza w pokoju, przed startem gry
    const onLobby = (event, handler) =>
      on(event, (data) => {
        const { room } = player;
        if (!room || room.phase !== "lobby") return;
        handler(room, data);
        checkReady(room);
        update(room);
      });
    const onHost = (event, handler) =>
      onLobby(event, (room, data) => {
        if (room.hostId === player.id) handler(room, data);
      });

    on("rooms:watch", () => {
      socket.join("browse");
      socket.emit("rooms", listing());
    });
    on("rooms:unwatch", () => socket.leave("browse"));
    on("people:watch", () => {
      socket.join("people");
      socket.emit("people", peopleFor(player));
    });
    on("people:unwatch", () => socket.leave("people"));

    // Kto ma niedokończoną grę albo karę, nie zacznie innej
    const cannotPlay = () => {
      if (player.room?.phase === "game") return "busy";
      if (penaltyOf(player) === 0) return null;
      socket.emit("penalty", penaltyOf(player), PENALTY);
      return "penalty";
    };

    const knowsPassword = (room, password) => {
      if (!room.password || samePassword(room.password, typeof password === "string" ? password : "")) return true;
      player.triedAt = Date.now();
      return false;
    };

    on("room:create", ({ name, password, nickname }, reply) => {
      const roomName = toText(name, NAME_LENGTH);
      if (!roomName) return reply({ error: "invalid" });
      const banned = cannotPlay();
      if (banned) return reply({ error: banned });
      leaveRoom(player);
      player.nickname = toText(nickname, NICKNAME_LENGTH);
      const room = {
        id: randomUUID(),
        name: roomName,
        password: typeof password === "string" ? password.slice(0, PASSWORD_LENGTH) : "",
        hostId: player.id,
        phase: "lobby", // "lobby" | "game"
        settings: { ...DEFAULT_SETTINGS },
        seats: Array.from({ length: DEFAULT_SEATS }, (_, i) => openSeat(groupFor(i))),
        game: null,
        era: null, // epoka, w której jest gra
        startedAt: null,
        log: [],
        halt: null, // pauza, patrz setHalt
        held: [], // ruchy, które przyszły w czasie pauzy
        chat: [],
        banned: new Set(), // tokeny graczy wyrzuconych przez twórcę
        invited: new Map(), // token zaproszonego → od kiedy można go zaprosić jeszcze raz
        startTimer: null,
        startAt: null,
      };
      rooms.set(room.id, room);
      enterRoom(player, room);
      update(room);
      return reply({ ok: true });
    });

    on("room:join", ({ id, password, nickname }, reply) => {
      if (player.triedAt && Date.now() - player.triedAt < PASSWORD_DELAY) return reply({ error: "wait" });
      const room = rooms.get(id);
      if (!room) return reply({ error: "gone" });
      if (player.room === room && room.phase === "lobby") return reply({ ok: true });
      const banned = cannotPlay();
      if (banned) return reply({ error: banned });
      if (room.banned.has(token)) return reply({ error: "banned" });
      if (room.phase === "game") return reply({ error: "playing" });
      if (!room.invited.has(token) && !knowsPassword(room, password)) return reply({ error: "password" });
      if (!room.seats.some(({ kind }) => kind === "open")) return reply({ error: "full" });
      leaveRoom(player);
      player.nickname = toText(nickname, NICKNAME_LENGTH);
      enterRoom(player, room);
      checkReady(room);
      update(room);
      return reply({ ok: true });
    });

    on("room:leave", (_data, reply) => {
      if (player.room?.phase === "lobby") leaveRoom(player);
      reply({ ok: true });
    });

    // Zaprasza każdy z pokoju, ale tylko kogoś, kto akurat nic nie robi
    on("room:invite", ({ player: id }, reply) => {
      const { room } = player;
      const guest = byId.get(id);
      if (room?.phase !== "lobby") return reply({ error: "gone" });
      if (!guest?.socket || stateOf(guest) !== "free") return reply({ error: "away" });
      if (!canInvite(player, guest)) return reply({ error: "banned" });
      if (!room.seats.some(({ kind }) => kind === "open")) return reply({ error: "full" });
      if (Date.now() < (room.invited.get(guest.token) ?? 0)) return reply({ error: "wait" });
      room.banned.delete(guest.token);
      room.invited.set(guest.token, Date.now() + INVITE_PAUSE);
      guest.socket.emit("invite", { id: room.id, name: room.name, from: player.nickname });
      return reply({ ok: true });
    });
    on("invite:decline", ({ id }) => {
      const room = rooms.get(id);
      if (room?.invited.has(token)) room.invited.set(token, Date.now() + DECLINE_PAUSE);
    });

    on("room:chat", ({ text }) => {
      const { room } = player;
      const message = toText(text, CHAT_LENGTH);
      const now = Date.now();
      player.chatTimes = player.chatTimes.filter((time) => now - time < CHAT_BURST.time);
      if (!room || !message || player.chatTimes.length >= CHAT_BURST.count) return;
      player.chatTimes.push(now);
      const entry = {
        id: randomUUID(),
        playerId: player.id,
        name: player.nickname,
        // numer gracza, gdy nie ma pseudonimu
        number: humansOf(room).indexOf(seatFor(room, player)) + 1,
        text: message,
      };
      room.chat = [...room.chat, entry].slice(-CHAT_KEPT);
      for (const member of membersOf(room)) member.socket?.emit("chat", [entry], member === player);
    });

    onHost("room:settings", (room, data) => {
      let changed = false;
      for (const [key, check] of Object.entries(SETTINGS)) {
        const value = key in data ? check(data[key]) : undefined;
        if (value === undefined) continue;
        // drużyny są dwie po dwie osoby, więc piąty gracz nie miałby gdzie grać
        if (key === "teamPlay" && value && humansOf(room).length > TEAM_SEATS) continue;
        room.settings = { ...room.settings, [key]: value };
        changed = true;
      }
      // zmienione zasady każdy zatwierdza od nowa
      if (changed) unreadyAll(room);
      if (!room.settings.teamPlay || teamsFit(room)) return;
      resize(room, TEAM_SEATS);
      if (!teamsFit(room)) room.seats.forEach((seat, i) => (seat.group = groupFor(i)));
    });

    onHost("room:size", (room, { size }) => {
      if (room.settings.teamPlay) return;
      if (!isIn(size, Math.max(MIN_SEATS, humansOf(room).length), MAX_SEATS)) return;
      resize(room, size);
      unreadyAll(room);
    });

    onHost("room:bot", (room, { seat: index, bot }) => {
      const seat = room.seats[index];
      if (!seat || seat.kind === "human") return;
      seat.kind = bot ? "bot" : "open";
      seat.team = null;
      seat.profession = null;
    });

    // Wyrzucony gracz nie wejdzie już do tego pokoju
    onHost("room:kick", (room, { player: id }) => {
      const kicked = memberOf(room, id);
      if (!kicked || kicked === player) return;
      room.banned.add(kicked.token);
      room.invited.delete(kicked.token);
      kicked.socket?.emit("kicked");
      leaveRoom(kicked);
    });

    // Drużyna i profesja: każdy wybiera swoją, a twórca pokoju także za boty. Zajętej nie można wziąć
    for (const key of ["team", "profession"]) {
      onLobby(`room:${key}`, (room, data) => {
        const seat = room.seats[data.seat];
        if (!seat) return;
        const allowed = seat.playerId === player.id || (seat.kind === "bot" && room.hostId === player.id);
        const name = data[key] === null ? null : toText(data[key], 40);
        if (!allowed || name === "" || (name && room.seats.some((other) => other !== seat && other[key] === name))) return;
        seat[key] = name;
      });
    }

    // Numer drużyny: każdy ustawia tylko swój, twórca pokoju też; null to na razie bez drużyny.
    // Z pełnej drużyny na jego miejsce przechodzi puste miejsce albo bot, a gdy są w niej sami
    // gracze, nie ma wolnego. Zmienia się skład, więc każdy zatwierdza od nowa
    onLobby("room:group", (room, { seat: index, group }) => {
      const seat = room.seats[index];
      if (!seat || !(group === null || isIn(group, 1, MAX_GROUP)) || seat.group === group) return;
      if (seat.playerId !== player.id) return;
      const others = room.seats.filter((other) => other.group === group);
      if (group !== null && others.length >= TEAM_SEATS / 2) {
        const partner =
          others.findLast(({ kind }) => kind === "open") ?? others.findLast(({ kind }) => kind === "bot");
        if (!partner) return;
        partner.group = seat.group;
      }
      seat.group = group;
      unreadyAll(room);
    });

    // Losowanie dla wszystkich naraz; potem każdy może jeszcze zmienić swój wybór
    onHost("room:shuffle-groups", (room) => {
      if (!room.settings.teamPlay) return;
      const numbers = shuffled(room.seats.map((_, i) => groupFor(i)));
      room.seats.forEach((seat, i) => (seat.group = numbers[i]));
      unreadyAll(room);
    });
    // teams: nazwy wszystkich drużyn wynalazców (serwer ich nie zna)
    onHost("room:shuffle-teams", (room, { teams }) => {
      if (!Array.isArray(teams)) return;
      const names = [...new Set(teams.slice(0, MAX_TEAMS).map((team) => toText(team, 40)))].filter(Boolean);
      if (names.length < room.seats.length) return;
      const drawn = shuffled(names);
      room.seats.forEach((seat, i) => (seat.team = drawn[i]));
      unreadyAll(room);
    });

    onLobby("room:ready", (room, { ready }) => {
      seatFor(room, player).ready = Boolean(ready);
    });

    on("game:act", (data) => {
      const { room } = player;
      if (room?.phase !== "game" || !ACTIONS.has(data.type)) return;
      const seat = room.seats[data.seat];
      if (!seat || !player.playing || room.log.length >= MAX_LOG) return;
      const own = seat.playerId === player.id;
      // za gracza, który nic nie robi, prowadzący może tylko zamknąć czas (także ulepszeń i żetonów po erze) i wybrać nagrodę
      const forBot = seat.kind === "bot" || seat.bot || ["timeup", "pick", "lastDone", "lastEnd", "growth", "help"].includes(data.type);
      if (!own && !(forBot && driverOf(room) === player.id)) return;
      const action = { type: data.type, seat: data.seat };
      for (const key of ACTION_FIELDS) if (data[key] !== undefined) action[key] = data[key];
      // wysłane, zanim gracz zobaczył pauzę: poczeka na jej koniec
      if (!room.halt) addAction(room, action);
      else if (room.held.length < MAX_HELD) room.held.push(action);
    });

    on("game:emote", ({ seat: index, emote }) => {
      const { room } = player;
      const seat = room?.phase === "game" && room.seats[index];
      if (!seat) return;
      if (seat.playerId === player.id) {
        if (Date.now() - (player.emotedAt ?? 0) < EMOTE_PAUSE) return;
        player.emotedAt = Date.now();
      } else if (!(seat.kind === "bot" || seat.bot) || driverOf(room) !== player.id) return;
      for (const other of [...watchersOf(room), ...spectatorsOf(room)]) {
        if (other !== player) other.socket.emit("game:emote", { seat: index, emote: toText(emote, 20) });
      }
    });

    // Wejście do trwającej gry: z menu (od początku, from: 0) albo po zerwanym połączeniu.
    // Odpowiedź: ustawienia gry i ruchy od podanego numeru.
    on("game:return", ({ game, from = 0 }, reply) => {
      const { room } = player;
      if (!room?.game || (game && room.game.id !== game)) return reply({ error: "gone" });
      reply({ game: gameFor(room, player), acts: actsFrom(room, from) });
      if (room.phase !== "game" || player.playing) return undefined;
      comeBack(player);
      sendResume(player);
      update(room);
      return undefined;
    });

    // Oglądanie trwającej gry: od początku albo (from) po zerwanym połączeniu
    on("game:watch", ({ id, password, nickname, from = 0 }, reply) => {
      if (player.triedAt && Date.now() - player.triedAt < PASSWORD_DELAY) return reply({ error: "wait" });
      const room = rooms.get(id);
      if (!room) return reply({ error: "gone" });
      if (room.phase !== "game") return reply({ error: "over" });
      if (player.room?.phase === "game") return reply({ error: "busy" });
      if (room.banned.has(token)) return reply({ error: "banned" });
      if (!knowsPassword(room, password)) return reply({ error: "password" });
      leaveRoom(player);
      player.nickname = toText(nickname, NICKNAME_LENGTH);
      player.spectating = room;
      socket.leave("browse");
      reply({
        game: { ...gameFor(room, player), spectator: true },
        acts: actsFrom(room, from),
      });
      socket.emit("room", viewFor(room, player));
      sendPeople();
      return undefined;
    });
    on("game:unwatch", () => {
      player.spectating = null;
      sendPeople();
    });

    // Wyjście do menu z możliwością powrotu
    on("game:exit", () => {
      if (player.room?.phase === "game") {
        if (player.playing) stepAway(player);
      } else leaveRoom(player);
    });

    // Wyjście na dobre: kara i koniec możliwości powrotu
    on("game:abandon", (_data, reply) => {
      if (player.room?.phase === "game") {
        const now = Date.now();
        for (const [punished, end] of penalties) if (end <= now) penalties.delete(punished);
        penalties.set(token, now + PENALTY);
        leaveRoom(player);
        socket.emit("penalty", penaltyOf(player), PENALTY);
      }
      reply({ ok: true });
    });

    on("game:vote", ({ choice }) => {
      const { room } = player;
      if (room?.halt?.phase !== "vote" || !player.playing || !["bot", "end"].includes(choice)) return;
      room.halt.votes.set(player.id, choice);
      checkHalt(room);
      update(room);
    });

    on("game:era", ({ era }) => {
      const { room } = player;
      if (room?.phase === "game" && player.playing && room.game.eras.includes(era)) room.era = era;
    });

    // Pierwszy, kto doszedł do finału; pozostali kończą oglądać u siebie
    on("game:finished", ({ game }) => {
      const { room } = player;
      if (room?.phase !== "game" || room.game.id !== game) return;
      backToLobby(room);
      if (rooms.has(room.id)) update(room);
    });

    // Pseudonim z menu widać na liście aktywnych; w pokoju zostaje ten, z którym ktoś wszedł
    on("presence", ({ hidden, nickname, local }) => {
      player.hidden = Boolean(hidden);
      player.local = Boolean(local);
      if (player.room) sendRoom(player.room);
      else if (!player.spectating) player.nickname = toText(nickname, NICKNAME_LENGTH);
      sendPeople();
    });

    socket.on("disconnect", () => {
      if (player.socket !== socket) return;
      player.socket = null;
      player.spectating = null;
      sendPeople();
      const { room } = player;
      if (!room) {
        forget(player);
        return;
      }
      if (room.phase === "game") {
        if (!player.playing) {
          clearTimeout(player.leaveTimer);
          if (!seatFor(room, player).away) stepAway(player);
          return;
        }
        player.playing = false;
        player.leaveTimer = setTimeout(() => stepAway(player), GAME_GRACE);
      } else player.leaveTimer = setTimeout(() => forget(player), LOBBY_GRACE);
      sendRoom(room);
    });
  });

  return { listRooms: listing };
}
