import { useSyncExternalStore } from "react";
import { io } from "socket.io-client";
import { claimIdentity, pageId } from "./identity";
import { getSettings, subscribeSettings } from "../settings";

/* Połączenie z serwerem gry (server/rooms.js), otwarte od wejścia do menu, żeby inni mogli nas
   zaprosić. Stan leży poza Reactem, więc przeżywa przejście z menu do gry i z powrotem; komponenty
   czytają go przez useOnline().

   status: "off" | "connecting" | "on"
   rooms: lista pokoi, room: mój pokój albo null (widok z serwera, viewFor), chat: rozmowa w nim
   resume: gra, do której mogę wrócić z menu { id, name, era }, albo null
   penaltyUntil: kiedy (performance.now()) mija kara za wyjście z gry, albo null,
     penaltyTotal: ile ms trwa cała; kicked: twórca wyrzucił mnie z ostatniego lobby
   people: aktywni gracze [{ id, name, state }] albo null, invite: zaproszenie { id, name, from } albo null
   game: ustawienia trwającej gry sieciowej { id, seed, first, seats, seat, spectator, … } albo null
   acts: ruchy tej gry po kolei (Game wykonuje je u siebie)
   synced: mam wszystkie ruchy i serwer wie, że jestem przy grze; session: rośnie z każdym powrotem
   lost: null | "gone" (gry już nie ma) | "replaced" (grę otworzyła inna karta) */

// Serwer działa na tym samym komputerze co strona, na porcie 3000 (inny adres: VITE_SERVER_URL)
const SERVER = import.meta.env.VITE_SERVER_URL || `${location.protocol}//${location.hostname}:3000`;

const NO_GAME = { game: null, acts: [], synced: false, lost: null };
let state = {
  status: "off", rooms: null, room: null, chat: [], resume: null, penaltyUntil: null,
  penaltyTotal: 0, kicked: false, people: null, invite: null, session: 0, ...NO_GAME,
};
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useOnline = () => useSyncExternalStore(subscribe, () => state);

const emoteListeners = new Set();
export const onRemoteEmote = (listener) => {
  emoteListeners.add(listener);
  return () => emoteListeners.delete(listener);
};

let socket = null;
let wanted = false; // połączenie jest potrzebne (token przychodzi z opóźnieniem)

// Prośba, na którą serwer odpowiada { ok } albo { error }
const ask = (event, data) =>
  new Promise((resolve) => {
    if (!socket?.connected) resolve({ error: "offline" });
    else socket.timeout(5000).emit(event, data, (error, reply) => resolve(error ? { error: "offline" } : reply));
  });

// Dopisuje ruchy z serwera; numery pilnują, żeby żadnego nie zgubić ani nie powtórzyć
function addActs(entries) {
  const acts = [...state.acts];
  for (const entry of entries) if (entry.n === acts.length) acts.push(entry);
  if (acts.length > state.acts.length) set({ acts });
}

// Dogania grę, którą mam otwartą: po zerwanym połączeniu albo gdy brakuje któregoś ruchu
async function sync() {
  if (!state.game) return;
  const { id, spectator } = state.game;
  const from = state.acts.length;
  const { error, game, acts } = spectator
    ? await ask("game:watch", { ...watched, from })
    : await ask("game:return", { game: id, from });
  if (state.game?.id !== id) return;
  // w oglądanym pokoju mogła się już zacząć następna gra
  if (["gone", "over", "banned"].includes(error) || (game && game.id !== id)) set({ lost: "gone" });
  else if (error) setTimeout(() => socket?.connected && !state.synced && sync(), 1000);
  else {
    addActs(acts);
    if (!state.synced) set({ synced: true, session: state.session + 1 });
  }
}

const startsAt = (left) => (left === null ? null : performance.now() + left);

// Co widzą inni na liście aktywnych: mój pseudonim i czy gram właśnie u siebie
let local = false;
let reportedName = null;
let nameTimer = null;
const reportPresence = () => {
  reportedName = getSettings().nickname;
  socket?.emit("presence", { hidden: document.hidden, nickname: reportedName, local });
};
subscribeSettings(() => {
  if (getSettings().nickname === reportedName) return;
  // przy pisaniu w opcjach dopiero całość
  clearTimeout(nameTimer);
  nameTimer = setTimeout(reportPresence, 500);
});
export function reportLocalGame(on) {
  if (local === on) return;
  local = on;
  reportPresence();
}

function open(token) {
  set({ status: "connecting" });
  socket = io(SERVER, { auth: { token, page: pageId } });
  socket.on("connect", () => {
    set({ status: "on" });
    if (watching) socket.emit("rooms:watch");
    if (inviting) socket.emit("people:watch");
    reportPresence();
    sync();
  });
  socket.on("disconnect", () => set({ status: "connecting", synced: false }));
  // ta sama gra w drugiej karcie: ta karta przestaje grać
  socket.on("replaced", () => {
    set({ status: "off", rooms: null, room: null, resume: null, invite: null, lost: state.game ? "replaced" : null });
    socket.disconnect();
    socket = null;
    wanted = false;
  });
  socket.on("rooms", (rooms) => set({ rooms }));
  socket.on("people", (people) => set({ people }));
  socket.on("invite", (invite) => set({ invite }));
  socket.on("room", (room) =>
    set({
      room: room && {
        ...room,
        startsAt: startsAt(room.startsIn),
        halt: room.halt && { ...room.halt, endsAt: startsAt(room.halt.endsIn) },
      },
      chat: room ? state.chat : [],
      kicked: room ? false : state.kicked,
    })
  );
  // przy wejściu do pokoju przychodzi cała dotychczasowa rozmowa, potem po jednej wiadomości
  socket.on("chat", (entries, mine) => {
    const known = new Set(state.chat.map(({ id }) => id));
    const added = entries.filter(({ id }) => !known.has(id)).map((entry) => ({ ...entry, mine: Boolean(mine) }));
    set({ chat: [...state.chat, ...added].slice(-100) });
  });
  socket.on("resume", (resume) => set({ resume }));
  socket.on("penalty", (left, total) =>
    set({ penaltyUntil: left > 0 ? performance.now() + left : null, penaltyTotal: total })
  );
  socket.on("kicked", () => set({ kicked: true }));
  socket.on("game:start", (game) => set({ ...NO_GAME, game, invite: null, synced: true }));
  // pokój, którego grę oglądam, został zamknięty
  socket.on("game:gone", () => state.game?.spectator && set({ lost: "gone", room: null }));
  socket.on("game:act", (entry) => {
    if (!state.game) return;
    if (entry.n > state.acts.length) sync();
    else addActs([entry]);
  });
  socket.on("game:emote", (emote) => emoteListeners.forEach((listener) => listener(emote)));
  document.addEventListener("visibilitychange", reportPresence);
}

export async function connect() {
  if (socket || wanted) return;
  wanted = true;
  set({ status: "connecting" });
  const { token } = await claimIdentity();
  if (wanted && !socket) open(token);
}

// Wyjście z listy pokoi: komunikat o wyrzuceniu z lobby już nie wraca
export const forgetKick = () => set({ kicked: false });

// Lista pokoi przychodzi tylko wtedy, gdy ktoś na nią patrzy
let watching = false;
export function watchRooms() {
  watching = true;
  socket?.emit("rooms:watch");
  return () => {
    watching = false;
    socket?.emit("rooms:unwatch");
  };
}

// Lista aktywnych graczy, tak samo
let inviting = false;
export function watchPeople() {
  inviting = true;
  socket?.emit("people:watch");
  return () => {
    inviting = false;
    socket?.emit("people:unwatch");
    set({ people: null });
  };
}
export const invitePlayer = (player) => ask("room:invite", { player });
export function answerInvite(accepted) {
  if (!accepted) socket?.emit("invite:decline", { id: state.invite?.id });
  set({ invite: null });
}

export const createRoom = (data) => ask("room:create", data);
export const joinRoom = (data) => ask("room:join", data);
export const leaveRoom = () => ask("room:leave", {});
export const sendChat = (text) => socket?.emit("room:chat", { text });

// Zmiany w lobby: "settings", "size", "bot", "kick", "team", "group", "ready",
// "shuffle-groups", "shuffle-teams"
export function changeRoom(what, data) {
  socket?.emit(`room:${what}`, data);
  // zasady widać od razu, bez czekania na serwer (suwak nie skacze pod palcem)
  if (what === "settings" && state.room) {
    set({ room: { ...state.room, settings: { ...state.room.settings, ...data } } });
  }
}

/* ---------- Gra ---------- */

// Bez połączenia nic nie czeka w kolejce: po powrocie Game sam zrobi, co trzeba
const send = (event, data) => {
  if (socket?.connected && state.synced) socket.emit(event, data);
};
export const sendAct = (action) => send("game:act", action);
export const sendEmote = (seat, emote) => send("game:emote", { seat, emote });
export const sendVote = (choice) => send("game:vote", { choice });
export const reportEra = (era) => send("game:era", { era });
export const reportFinished = (game) => send("game:finished", { game });

// Powrót z ekranu końcowego do lobby
export const closeGame = () => set(NO_GAME);

// Wyjście do menu; do trwającej gry można stamtąd wrócić (resume)
export function exitGame() {
  socket?.emit("game:exit");
  set({ ...NO_GAME, room: null, chat: [] });
}

// Powrót do gry z menu. replay: Game odtwarza ją od początku z dziennika, bez animacji
export async function returnToGame() {
  const { error, game, acts } = await ask("game:return", {});
  if (error) return { error };
  set({ ...NO_GAME, game: { ...game, replay: true }, acts, synced: true, resume: null });
  return { ok: true };
}

// Wyjście na dobre: kara czasowa zamiast możliwości powrotu
export const abandonGame = () => ask("game:abandon", {});

/* ---------- Oglądanie cudzej gry ---------- */

// data: { id, password, nickname } pokoju; zostają, żeby po zerwanym połączeniu wejść jeszcze raz
let watched = null;
export async function watchGame(data) {
  const { error, game, acts } = await ask("game:watch", data);
  if (error) return { error };
  watched = data;
  set({ ...NO_GAME, game: { ...game, replay: true }, acts, synced: true });
  return { ok: true };
}
export function stopWatching() {
  socket?.emit("game:unwatch");
  watched = null;
  set({ ...NO_GAME, room: null });
}
