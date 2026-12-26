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
// tutorial: wyjście z tutorialu zamiast z gry
export default function PauseMenu({ tutorial = false, onResume, onExit }) {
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
          {tutorial ? t("Tutorial wstrzymany") : t("Gra wstrzymana")}
        </h2>
        <p className="pause-menu__text">
          {tutorial
            ? t("Możesz go zacząć od nowa w każdej chwili z menu głównego.")
            : t("Czas tury i boty czekają. Po wyjściu ta rozgrywka przepadnie.")}
        </p>
        <button
          type="button"
          className="pause-menu__button pause-menu__button--primary"
          ref={resumeRef}
          onClick={onResume}
        >
          {tutorial ? t("Wróć do tutorialu") : t("Wróć do gry")}
        </button>
        <button type="button" className="pause-menu__button" onClick={onExit}>
          {tutorial ? t("Zakończ tutorial") : t("Wyjdź do menu głównego")}
        </button>
      </div>
    </div>
  );
}
