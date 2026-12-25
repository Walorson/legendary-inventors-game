import { useEffect, useRef } from "react";
import ItemToken from "./ItemToken";
import { fitWindow } from "./fitWindow";
import "./WakeDialog.css";

// Pobudka śpiących wynalazców, w swojej turze:
//   kawa – budzi wszystkich, tura trwa dalej (żeton zostaje zużyty)
//   odpoczynek – budzi wszystkich, ale cała tura na to idzie
// reason: "manual" (przycisk pod wynalazcami) albo "stuck" (nikt nie może nic dołożyć)
export default function WakeDialog({ player, coffee, reason, onCoffee, onRest, onCancel }) {
  const dialogRef = useRef(null);
  const sleeping = player.inventors.filter((inventor) => inventor.asleep);

  useEffect(() => {
    dialogRef.current?.querySelector("button:not(:disabled)")?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      className="wake-dialog"
      data-overlay
      ref={fitWindow}
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        className="wake-dialog__window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wake-dialog-title"
        ref={dialogRef}
        style={{ "--player": player.color }}
      >
        <header className="wake-dialog__header">
          <span className="wake-dialog__moon" aria-hidden="true" />
          <div>
            {/* w każdym przypadku jakiś napis, żeby okno miało stały rozmiar */}
            <p className="wake-dialog__kicker">
              {reason !== "stuck" && "Pobudka w Twojej turze"}
              {reason === "stuck" &&
                (sleeping.length === player.inventors.length
                  ? "Wszyscy Twoi naukowcy śpią"
                  : "Żaden z Twoich wynalazców nic tu nie dołoży")}
            </p>
            <h2 className="wake-dialog__title" id="wake-dialog-title">
              Obudzić śpiących naukowców?
            </h2>
            <p className="wake-dialog__sleepers">
              Śpi {sleeping.length} z {player.inventors.length}:{" "}
              {sleeping.map((inventor) => inventor.name).join(", ")}
            </p>
          </div>
        </header>

        <div className="wake-dialog__options">
          <button
            type="button"
            className="wake-dialog__option wake-dialog__option--coffee"
            disabled={!coffee}
            onClick={onCoffee}
          >
            <span className="wake-dialog__icon">
              {coffee ? (
                <ItemToken item={coffee} as="span" />
              ) : (
                <span className="wake-dialog__empty-cup" aria-hidden="true">☕</span>
              )}
            </span>
            <span className="wake-dialog__option-text">
              <strong>Wypij kawę</strong>
              <span>
                {coffee
                  ? "Wszyscy się budzą, a tura trwa dalej. Kawa zostaje zużyta."
                  : "Nie masz kawy w ekwipunku."}
              </span>
            </span>
          </button>

          <button
            type="button"
            className="wake-dialog__option wake-dialog__option--rest"
            onClick={onRest}
          >
            <span className="wake-dialog__icon">
              <span className="wake-dialog__sun" aria-hidden="true" />
            </span>
            <span className="wake-dialog__option-text">
              <strong>Poświęć turę</strong>
              <span>Wszyscy się budzą, ale Twoja tura od razu się kończy.</span>
            </span>
          </button>
        </div>

        <footer className="wake-dialog__footer">
          <button type="button" className="wake-dialog__cancel" onClick={onCancel}>
            Anuluj
          </button>
        </footer>
      </div>
    </div>
  );
}
