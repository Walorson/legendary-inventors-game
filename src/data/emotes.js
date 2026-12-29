import angry from "../assets/emotes/angry.png";
import cry from "../assets/emotes/cry.png";
import disagree from "../assets/emotes/disagree.png";
import laugh from "../assets/emotes/laugh.png";
import like from "../assets/emotes/like.png";
import question from "../assets/emotes/question.png";
import rude from "../assets/emotes/rude.png";
import { isShortcut } from "../utilities/shortcut";
import { t } from "../i18n";

// Emotki w kolejności pól na kole: od góry, zgodnie z zegarem. Koło samo dzieli się na tyle
// równych pól, ile jest emotek. Dźwięki: EMOTE_SOUNDS w sounds.js
export const EMOTES = [
  { id: "angry", get label() { return t("Złość"); }, image: angry },
  { id: "cry", get label() { return t("Płacz"); }, image: cry },
  { id: "question", get label() { return t("Nie rozumiem"); }, image: question },
  { id: "laugh", get label() { return t("Śmiech"); }, image: laugh },
  { id: "like", get label() { return t("Super!"); }, image: like },
  { id: "disagree", get label() { return t("Słabo!"); }, image: disagree },
  { id: "rude", get label() { return t("Wal się!"); }, image: rude },
];

export const emoteOf = (id) => EMOTES.find((emote) => emote.id === id);

// Skrót klawiszowy koła
const EMOTE_KEY = "KeyE";
export const isEmoteKey = (event) => isShortcut(event, EMOTE_KEY);
