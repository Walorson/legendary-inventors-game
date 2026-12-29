import { NOTE_SLOTS, STAT_KEYS } from "./gameLogic";

/* Eureka: notatki gracza na karcie ukrytego wynalazku. Widzi je tylko on i nigdzie nie są wysyłane.
   Notatki jednego wynalazku: dla każdej statystyki NOTE_SLOTS pól, a w nich id gracza albo null */

const noNotes = () => STAT_KEYS.map(() => Array(NOTE_SLOTS).fill(null));

// Kliknięcie pola: stawia znacznik wybranego gracza, a taki sam zdejmuje
export const toggleNote = (notes = noNotes(), stat, index, playerId) =>
  notes.map((row, i) =>
    i === stat ? row.map((mark, j) => (j === index ? (mark === playerId ? null : playerId) : mark)) : row
  );

// Pola karty (InventionCard): najpierw te, które wszyscy już widzą (puste albo z klockiem), potem notatki
export const noteSlots = (invention, notes = noNotes(), colorOf) =>
  notes.map((row, stat) =>
    row.map((mark, i) => {
      if (i < invention.known[stat]) {
        const owner = invention.filled[stat][i];
        return owner === undefined ? { known: true } : { color: colorOf(owner), known: true, block: true };
      }
      return mark === null ? { blank: true } : { color: colorOf(mark), note: true };
    })
  );

// W grze sieciowej notatki przetrwają odświeżenie strony i powrót do gry
const KEY = "eureka-notes";
export const loadNotes = (gameId) => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return gameId && saved?.gameId === gameId ? saved.notes : {};
  } catch {
    return {};
  }
};
export const saveNotes = (gameId, notes) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ gameId, notes }));
  } catch {
    // bez miejsca albo dostępu notatki są tylko do odświeżenia strony
  }
};
