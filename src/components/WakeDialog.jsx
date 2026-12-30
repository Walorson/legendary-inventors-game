import { useEffect, useRef } from "react";
import ItemToken from "./ItemToken";
import { hasProfession, isEnlightened, needsWaking } from "./gameLogic";
import { fitWindow } from "./fitWindow";
import { inventorName, t } from "../i18n";
import "./WakeDialog.css";

// Pobudka śpiących wynalazców, w swojej turze:
//   kawa – budzi wszystkich, tura trwa dalej (żeton zostaje zużyty)
//   odpoczynek – budzi wszystkich, ale cała tura na to idzie
// reason: "manual" (przycisk pod wynalazcami) albo "stuck" (nikt nie może nic dołożyć)
// canRest: false, gdy w tej turze już kogoś użył (Udziałowiec)
export default function WakeDialog({ player, coffee, reason, canRest = true, onCoffee, onRest, onCancel }) {
  const dialogRef = useRef(null);
  const sleeping = player.inventors.filter(needsWaking);
  const count = { count: sleeping.length, total: player.inventors.length };
  const allAsleep = player.inventors.every(({ asleep }) => asleep);
  // Naukowiec: tym jedna pobudka nie wystarczy
  const twice = hasProfession(player, "scientist") && sleeping.some((inventor) => inventor.asleep && isEnlightened(inventor));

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
              {reason !== "stuck" && t("Pobudka w Twojej turze")}
              {reason === "stuck" &&
                (allAsleep
                  ? t("Wszyscy Twoi naukowcy śpią")
                  : t("Żaden z Twoich wynalazców nic tu nie dołoży"))}
            </p>
            <h2 className="wake-dialog__title" id="wake-dialog-title">
              {t("Obudzić śpiących naukowców?")}
            </h2>
            <p className="wake-dialog__sleepers">
              {sleeping.every(({ asleep }) => asleep)
                ? t("Śpi {count} z {total}:", count)
                : t("Śpiący i ospali, {count} z {total}:", count)}{" "}
              {sleeping.map((inventor) => inventorName(inventor.name)).join(", ")}
              {twice && `. ${t("Oświeceni po pierwszej pobudce będą jeszcze ospali.")}`}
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
              <strong>{t("Wypij kawę")}</strong>
              <span>
                {coffee
                  ? t("Wszyscy się budzą, a tura trwa dalej. Kawa zostaje zużyta.")
                  : t("Nie masz kawy w ekwipunku.")}
              </span>
            </span>
          </button>

          <button
            type="button"
            className="wake-dialog__option wake-dialog__option--rest"
            disabled={!canRest}
            onClick={onRest}
          >
            <span className="wake-dialog__icon">
              <span className="wake-dialog__sun" aria-hidden="true" />
            </span>
            <span className="wake-dialog__option-text">
              <strong>{t("Poświęć turę")}</strong>
              <span>
                {canRest
                  ? t("Wszyscy się budzą, ale Twoja tura od razu się kończy.")
                  : t("W tej turze pracował już Twój wynalazca.")}
              </span>
            </span>
          </button>
        </div>

        <footer className="wake-dialog__footer">
          <button type="button" className="wake-dialog__cancel" onClick={onCancel}>
            {t("Anuluj")}
          </button>
        </footer>
      </div>
    </div>
  );
}
