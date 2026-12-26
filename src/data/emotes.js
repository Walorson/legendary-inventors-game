import angry from "../assets/emotes/angry.png";
import cry from "../assets/emotes/cry.png";
import laugh from "../assets/emotes/laugh.png";
import like from "../assets/emotes/like.png";

// Emotki w kolejności pól na kole: góra, prawo, dół, lewo
export const EMOTES = [
  { id: "angry", label: "Złość", image: angry },
  { id: "cry", label: "Płacz", image: cry },
  { id: "laugh", label: "Śmiech", image: laugh },
  { id: "like", label: "Super!", image: like },
];

export const emoteOf = (id) => EMOTES.find((emote) => emote.id === id);

// Skrót klawiszowy koła; kod klawisza, więc działa przy każdym układzie klawiatury
const EMOTE_KEY = "KeyE";
export const isEmoteKey = (event) =>
  event.code === EMOTE_KEY &&
  !event.repeat &&
  !event.ctrlKey &&
  !event.altKey &&
  !event.metaKey &&
  !event.target.closest?.("input, textarea, select");
