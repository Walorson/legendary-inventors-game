import { useEffect, useRef } from "react";
import { fitWindow } from "./fitWindow";
import { t } from "../i18n";
import "./PauseMenu.css";

// Przycisk otwierający menu gry (to samo co Esc)
export function PauseButton({ onOpen }) {
  return (
    <button
      type="button"
      className="pause-button"
      aria-label={t("Menu gry (Esc)")}
      title={t("Menu gry (Esc)")}
      aria-haspopup="dialog"
      onClick={onOpen}
    >
      <span aria-hidden="true" />
    </button>
  );
}

// Menu gry: gra stoi, można wrócić albo wyjść do menu głównego. Escape zamyka (obsługuje Game).
// tutorial: wyjście z tutorialu zamiast z gry; online: gra innych toczy się dalej; spectator: tylko ją oglądam
export default function PauseMenu({ tutorial = false, online = false, spectator = false, onResume, onExit }) {
  let title = t("Gra wstrzymana");
  let text = t("Czas tury i boty czekają. Po wyjściu ta rozgrywka przepadnie.");
  let back = t("Wróć do gry");
  let leave = t("Wyjdź do menu głównego");
  if (tutorial) {
    back = t("Wróć do tutorialu");
    leave = t("Zakończ tutorial");
    title = t("Tutorial wstrzymany");
    text = t("Możesz go zacząć od nowa w każdej chwili z menu głównego.");
  } else if (spectator) {
    title = t("Oglądasz grę");
    text = t("Gracze grają dalej. Możesz wyjść w każdej chwili.");
    back = t("Oglądaj dalej");
    leave = t("Wyjdź z trybu oglądania");
  } else if (online) {
    title = t("Menu gry");
    text = t("Gra sieciowa toczy się dalej. Po wyjściu możesz do niej wrócić z menu głównego.");
  }
  const resumeRef = useRef(null);
  useEffect(() => resumeRef.current?.focus(), []);

  return (
    <div
      className="pause-menu"
      data-overlay
      data-pause
      ref={fitWindow}
      onClick={(event) => {
        if (event.target === event.currentTarget) onResume();
      }}
    >
      <div className="pause-menu__window" role="dialog" aria-modal="true" aria-labelledby="pause-title">
        <h2 className="pause-menu__title" id="pause-title">
          {title}
        </h2>
        <p className="pause-menu__text">{text}</p>
        <button
          type="button"
          className="pause-menu__button pause-menu__button--primary"
          ref={resumeRef}
          onClick={onResume}
        >
          {back}
        </button>
        <button type="button" className="pause-menu__button" onClick={onExit}>
          {leave}
        </button>
      </div>
    </div>
  );
}
