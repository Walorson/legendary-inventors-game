import { useEffect, useRef, useState } from "react";
import { MenuButton } from "./MenuControls";
import { clockLabel } from "./clockLabel";
import { useSecondsTo } from "./useSecondsTo";
import { createRoom, joinRoom, watchGame, watchRooms } from "../net/connection";
import { useSettings } from "../settings";
import { roomError } from "./roomError";
import { t } from "../i18n";
import "./Online.css";

/* Gra sieciowa przed wejściem do pokoju: lista pokoi, okno hasła i panel hostowania */

const NAME_LENGTH = 24; // tyle samo co w server/rooms.js
const PASSWORD_LENGTH = 32;

function PasswordDialog({ room, onClose, onJoin }) {
  const dialogRef = useRef(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => dialogRef.current.showModal(), []);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const result = await onJoin(password);
    setBusy(false);
    setError(result.error ?? null);
  };

  return (
    <dialog className="room-password" ref={dialogRef} onClose={onClose} aria-labelledby="room-password-title">
      <form className="main-menu__view" onSubmit={submit}>
        <h3 className="main-menu__heading" id="room-password-title">
          {room.name}
        </h3>
        <label className="room-field">
          <span className="main-menu__setting-label">{t("Hasło do pokoju")}</span>
          <input
            type="password"
            autoComplete="off"
            autoFocus
            maxLength={PASSWORD_LENGTH}
            value={password}
            aria-invalid={error !== null}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {/* miejsce na błąd jest zawsze, żeby okno nie skakało */}
        <p className="room-error" role="alert">
          {error && roomError(error)}
        </p>
        <div className="setup__actions">
          <MenuButton onClick={() => dialogRef.current.close()}>{t("Anuluj")}</MenuButton>
          <MenuButton primary type="submit" disabled={busy || !password}>
            {t("Wejdź")}
          </MenuButton>
        </div>
      </form>
    </dialog>
  );
}

// Panel hostowania: nazwa i hasło; resztę ustawia się już w pokoju
export function HostForm({ onBack }) {
  const { nickname } = useSettings();
  const [name, setName] = useState(() =>
    (nickname ? t("Pokój: {name}", { name: nickname }) : t("Mój pokój")).slice(0, NAME_LENGTH)
  );
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const result = await createRoom({ name, password, nickname });
    setBusy(false);
    setError(result.error ?? null);
  };

  return (
    <form className="main-menu__view" onSubmit={submit}>
      <h2 className="main-menu__heading">{t("Hostuj grę")}</h2>
      <label className="room-field">
        <span className="main-menu__setting-label">{t("Nazwa pokoju")}</span>
        <input
          autoFocus
          autoComplete="off"
          maxLength={NAME_LENGTH}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label className="room-field">
        <span className="main-menu__setting-label">{t("Hasło (opcjonalne)")}</span>
        <input
          type="password"
          autoComplete="new-password"
          maxLength={PASSWORD_LENGTH}
          placeholder={t("bez hasła")}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      <p className="room-error" role="alert">
        {error && roomError(error)}
      </p>
      <div className="setup__actions">
        <MenuButton onClick={onBack}>{t("Wróć")}</MenuButton>
        <MenuButton primary type="submit" disabled={busy || !name.trim()}>
          {t("Stwórz pokój")}
        </MenuButton>
      </div>
    </form>
  );
}

// rooms: lista z serwera albo null, gdy jeszcze jej nie ma; busy: mam niedokończoną grę,
// penaltyUntil: kiedy mija kara za wyjście z gry albo null. W obu przypadkach nie zacznę innej.
// kicked: właśnie wyrzucono mnie z lobby
export default function RoomList({ rooms, connected, busy, penaltyUntil, kicked, onHost, onBack }) {
  const { nickname } = useSettings();
  const [asking, setAsking] = useState(null); // pokój, który pyta o hasło: { room, action }
  const [error, setError] = useState(kicked ? "kicked" : null);
  const penalty = useSecondsTo(penaltyUntil);
  const blocked = busy || penalty > 0;
  useEffect(() => watchRooms(), []);

  // action: joinRoom (wejście do lobby) albo watchGame (oglądanie trwającej gry)
  const enter = async (room, action) => {
    setError(null);
    if (room.locked) {
      setAsking({ room, action });
      return;
    }
    const result = await action({ id: room.id, nickname });
    setError(result.error ?? null);
  };

  const stateOf = (room) => {
    if (room.playing) return t("gra trwa");
    return room.taken >= room.size ? t("pełny") : "";
  };

  // Włączone tryby: serwer podaje je w stałej kolejności
  const modeNames = {
    teamPlay: t("Drużynowy"),
    quick: t("Szybka gra"),
    shady: t("Szemrany"),
    eureka: t("Eureka"),
    shuffle: t("Przeplatanka"),
    mixed: t("Mieszane składy"),
    professions: t("Profesje"),
    gamble: t("Hazard"),
    crafting: t("Kuźnia"),
    partialQuests: t("Częściowe zadanie"),
    noStash: t("Brak zmian"),
  };

  let empty = null;
  if (!connected) empty = t("Łączę z serwerem gry… Gdy dawno nikt nie grał, serwer budzi się do minuty.");
  else if (rooms?.length === 0) empty = t("Nie ma jeszcze żadnego pokoju. Załóż pierwszy!");

  return (
    <section className="main-menu__view">
      <h2 className="main-menu__heading">{t("Gra sieciowa")}</h2>
      <div className="rooms">
        <div className="rooms__side">
          <MenuButton primary disabled={!connected || blocked} onClick={onHost}>
            {t("Hostuj grę")}
          </MenuButton>
          <MenuButton onClick={onBack}>{t("Wróć")}</MenuButton>
          {blocked && (
            <p className="rooms__blocked" role="status">
              {busy
                ? roomError("busy")
                : t("Kara za wyjście z gry. Zagrasz za {time}.", { time: clockLabel(penalty) })}
            </p>
          )}
          <p className="room-error" role="alert">
            {!blocked && error && roomError(error)}
          </p>
        </div>
        <div className="rooms__list">
          {empty ? (
            <p className="rooms__empty" role="status">
              {empty}
            </p>
          ) : (
            <ul>
              {rooms?.map((room) => (
                <li className={room.playing ? "rooms__playing" : undefined} key={room.id}>
                  <button
                    type="button"
                    className="rooms__room"
                    disabled={blocked || room.playing || room.taken >= room.size}
                    onClick={() => enter(room, joinRoom)}
                  >
                    <span className="rooms__name">{room.name}</span>
                    <span className="rooms__host">{room.host}</span>
                    {room.modes?.length > 0 && (
                      <span className="rooms__modes">
                        {room.modes.map((mode) => (
                          <span className="rooms__mode" key={mode}>
                            {modeNames[mode]}
                          </span>
                        ))}
                      </span>
                    )}
                    <span className="rooms__state">{stateOf(room)}</span>
                    {room.locked && (
                      <svg className="rooms__lock" viewBox="0 0 24 24" role="img" aria-label={t("Pokój z hasłem")}>
                        <path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" />
                        <rect x="4" y="10" width="16" height="11" rx="2" fill="currentColor" />
                      </svg>
                    )}
                    <span className="rooms__count">
                      {room.taken}/{room.size}
                    </span>
                  </button>
                  {/* oglądać można także w czasie kary, byle nie w trakcie własnej gry */}
                  {room.playing && (
                    <button
                      type="button"
                      className="rooms__watch"
                      disabled={busy}
                      onClick={() => enter(room, watchGame)}
                    >
                      {t("Obserwuj grę")}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {asking && (
        <PasswordDialog
          room={asking.room}
          onClose={() => setAsking(null)}
          onJoin={(password) => asking.action({ id: asking.room.id, password, nickname })}
        />
      )}
    </section>
  );
}
