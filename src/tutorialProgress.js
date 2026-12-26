/* Czy tutorial był już ukończony (zapisane w przeglądarce, do znaczka w menu) */

const KEY = "tutorial-done";

export function isTutorialDone() {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function markTutorialDone() {
  try {
    localStorage.setItem(KEY, "on");
  } catch {
    // brak dostępu do localStorage: znaczek się nie pojawi
  }
}
