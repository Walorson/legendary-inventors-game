/* Po czym serwer poznaje gracza: tajny token w localStorage, więc po odświeżeniu strony albo
   zamknięciu przeglądarki można wrócić do rozpoczętej gry.

   Każda karta przeglądarki to osobny gracz: karty pytają się nawzajem (BroadcastChannel),
   które miejsca (slot) są zajęte, i biorą pierwsze wolne. Odświeżona karta wraca na swoje. */

const ANSWER_TIME = 150; // ms na odpowiedź innych kart
const TOKEN = "online-player-";
const PLAYING = "online-game-";
const TAB = "online-slot";

const randomToken = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => n.toString(36)).join("");

// Zmienia się przy każdym wczytaniu strony
export const pageId = randomToken();

const read = (storage, key) => {
  try {
    return window[storage].getItem(key);
  } catch {
    return null; // przeglądarka blokuje pamięć strony: gracz będzie nowy po odświeżeniu
  }
};
const write = (storage, key, value) => {
  try {
    if (value === null) window[storage].removeItem(key);
    else window[storage].setItem(key, value);
  } catch {
    // jak wyżej
  }
};

let slot = null;
const taken = new Set();
const channel = "BroadcastChannel" in window ? new BroadcastChannel("online-players") : null;
channel?.addEventListener("message", ({ data }) => {
  if (data.ask && slot !== null) channel.postMessage({ slot });
  if (data.slot !== undefined) taken.add(data.slot);
});

async function claimSlot() {
  channel?.postMessage({ ask: true });
  await new Promise((resolve) => setTimeout(resolve, channel ? ANSWER_TIME : 0));
  const saved = read("sessionStorage", TAB);
  let free = 0;
  while (taken.has(free)) free += 1;
  slot = saved !== null && !taken.has(Number(saved)) ? Number(saved) : free;
  channel?.postMessage({ slot });
  write("sessionStorage", TAB, String(slot));

  const token = read("localStorage", TOKEN + slot) ?? randomToken();
  write("localStorage", TOKEN + slot, token);
  return { token, wasPlaying: read("localStorage", PLAYING + slot) !== null };
}

let claimed = null;
// { token, wasPlaying }: wasPlaying – ostatnio był w trwającej grze, więc warto zapytać serwer
export const claimIdentity = () => (claimed ??= claimSlot());

export const rememberGame = (on) => {
  if (slot !== null) write("localStorage", PLAYING + slot, on ? "1" : null);
};
