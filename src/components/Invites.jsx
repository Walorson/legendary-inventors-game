import { useEffect, useState } from "react";
import { MenuButton } from "./MenuControls";
import MenuDialog from "./MenuDialog";
import { roomError } from "./roomError";
import { answerInvite, invitePlayer, joinRoom, useOnline, watchPeople } from "../net/connection";
import { useSettings } from "../settings";
import { t } from "../i18n";
import "./Online.css";

/* Zapraszanie do pokoju: okno z listą aktywnych graczy i zaproszenie, które widzi zaproszony */

const INVITE_PAUSE = 10000; // ms, zanim tę samą osobę można zaprosić jeszcze raz (jak w server/rooms.js)

const stateLabel = (state) =>
  ({
    free: t("w menu"),
    room: t("w innym pokoju"),
    playing: t("gra"),
    watching: t("ogląda grę"),
    penalty: t("ma karę"),
  })[state];

// roomIds: kto już jest w moim pokoju
export function InviteDialog({ roomIds, onClose }) {
  const { people } = useOnline();
  const [invited, setInvited] = useState([]); // id zaproszonych przed chwilą
  const [error, setError] = useState(null);
  useEffect(() => watchPeople(), []);

  const invite = async (id) => {
    setError(null);
    setInvited((current) => [...current, id]);
    const forget = () => setInvited((current) => current.filter((entry) => entry !== id));
    const result = await invitePlayer(id);
    if (result.error) {
      setError(result.error);
      forget();
    } else setTimeout(forget, INVITE_PAUSE);
  };

  // najpierw ci, których można zaprosić
  const listed = people
    ?.filter(({ id }) => !roomIds.includes(id))
    .sort((a, b) => (b.state === "free") - (a.state === "free") || a.name.localeCompare(b.name));

  return (
    <MenuDialog title={t("Zaproś graczy")} onClose={onClose}>
      <div className="invites">
        {listed?.length > 0 ? (
          <ul>
            {listed.map(({ id, name, state }) => (
              <li key={id}>
                <span className="invites__name">{name || t("Gracz bez pseudonimu")}</span>
                <span className="invites__state" data-state={state}>
                  {stateLabel(state)}
                </span>
                <button type="button" disabled={state !== "free" || invited.includes(id)} onClick={() => invite(id)}>
                  {invited.includes(id) ? t("Zaproszono") : t("Zaproś")}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rooms__empty" role="status">
            {people ? t("Nikogo więcej nie ma teraz w grze.") : t("Szukam graczy…")}
          </p>
        )}
      </div>
      <p className="room-error" role="alert">
        {error && roomError(error)}
      </p>
      <MenuButton autoFocus onClick={onClose}>
        {t("Zamknij")}
      </MenuButton>
    </MenuDialog>
  );
}

// Zaproszenie, które przyszło do mnie: { id, name, from }. onJoined: jestem już w pokoju
export function InviteCard({ invite, onJoined }) {
  const { nickname } = useSettings();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const accept = async () => {
    setBusy(true);
    const result = await joinRoom({ id: invite.id, nickname });
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    answerInvite(true);
    onJoined();
  };

  return (
    <MenuDialog title={t("Zaproszenie do gry")} onClose={() => answerInvite(false)}>
      <p className="menu-dialog__text">
        {t("{name} zaprasza Cię do pokoju:", { name: invite.from || t("Gracz bez pseudonimu") })}
      </p>
      <p className="menu-dialog__game">
        <strong>{invite.name}</strong>
      </p>
      <p className="room-error" role="alert">
        {error && roomError(error)}
      </p>
      <MenuButton primary autoFocus disabled={busy} onClick={accept}>
        {t("Dołącz")}
      </MenuButton>
      <MenuButton onClick={() => answerInvite(false)}>{t("Odrzuć")}</MenuButton>
    </MenuDialog>
  );
}
