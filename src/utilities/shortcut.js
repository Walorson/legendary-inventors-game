// Czy to wciśnięcie samego klawisza `code` (np. "KeyE"), a nie pisanie w polu ani skrót przeglądarki.
// Kod klawisza, więc działa przy każdym układzie klawiatury
export const isShortcut = (event, code) =>
  event.code === code &&
  !event.repeat &&
  !event.ctrlKey &&
  !event.altKey &&
  !event.metaKey &&
  !event.target.closest?.("input, textarea, select");
