import { useState } from "react";
import { MenuButton } from "./MenuControls";
import MenuDialog from "./MenuDialog";
import { eraLabel } from "./gameLogic";
import { abandonGame, returnToGame } from "../net/connection";
import { t } from "../i18n";
import "./ReturnToGame.css";

/* Niedokończona gra sieciowa w menu głównym: najpierw okno z pytaniem o powrót, a po kliknięciu
   obok zostaje karta w prawym górnym rogu. Wyjście na dobre trzeba potwierdzić (kara czasowa). */

const PENALTY_MINUTES = 15; // tyle samo co PENALTY w server/rooms.js

// game: { name, era }, connected: czy jest połączenie z serwerem
export default function ReturnToGame({ game, connected }) {
  const [view, setView] = useState("ask"); // "ask" | "leave" (na pewno?) | null (sama karta)
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const run = async (request) => {
    setBusy(true);
    const { error } = await request();
    setBusy(false);
    setFailed(Boolean(error));
  };
  const disabled = busy || !connected;
  const error = failed && t("Serwer nie odpowiada, spróbuj ponownie");

  return (
    <>
      <aside className="return-card" aria-label={t("Niedokończona gra")}>
        <span className="return-card__name">{game.name}</span>
        <span className="return-card__era">
          {t("Epoka")}: {eraLabel(game.era)}
        </span>
        <div className="return-card__actions">
          <button type="button" disabled={disabled} onClick={() => run(returnToGame)}>
            {t("Połącz ponownie")}
          </button>
          <button type="button" disabled={disabled} onClick={() => setView("leave")}>
            {t("Wyjdź")}
          </button>
        </div>
      </aside>

      {view === "ask" && (
        <MenuDialog title={t("Wrócić do gry?")} onClose={() => setView(null)}>
          <p className="menu-dialog__text">
            {t("Masz niedokończoną grę sieciową. Dopóki trwa, nie zaczniesz innej.")}
          </p>
          <p className="menu-dialog__game">
            <strong>{game.name}</strong>
            <span>
              {t("Epoka")}: {eraLabel(game.era)}
            </span>
          </p>
          <MenuButton primary autoFocus disabled={disabled} onClick={() => run(returnToGame)}>
            {t("Połącz ponownie")}
          </MenuButton>
          <MenuButton disabled={disabled} onClick={() => setView("leave")}>
            {t("Wyjdź")}
          </MenuButton>
          <p className="room-error" role="alert">
            {error}
          </p>
        </MenuDialog>
      )}

      {view === "leave" && (
        <MenuDialog key="leave" title={t("Na pewno wyjść?")} onClose={() => setView(null)}>
          <p className="menu-dialog__text">
            {t("Nie wrócisz już do tej gry, a następną grę sieciową zaczniesz dopiero za {count} minut.", {
              count: PENALTY_MINUTES,
            })}
          </p>
          <MenuButton primary autoFocus onClick={() => setView(null)}>
            {t("Zostaję")}
          </MenuButton>
          <MenuButton disabled={disabled} onClick={() => run(abandonGame)}>
            {t("Tak, wychodzę")}
          </MenuButton>
          <p className="room-error" role="alert">
            {error}
          </p>
        </MenuDialog>
      )}
    </>
  );
}
