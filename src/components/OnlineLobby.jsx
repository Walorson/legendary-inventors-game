import { useEffect, useState } from "react";
import { MenuButton } from "./MenuControls";
import MenuDialog from "./MenuDialog";
import GameSettings, { TeamPicker } from "./GameSettings";
import RoomChat from "./RoomChat";
import { seatName } from "./gameLogic";
import { changeRoom, leaveRoom } from "../net/connection";
import { t } from "../i18n";

/* Pokój gry sieciowej przed startem: ten sam panel co w grze lokalnej. Zasady i boty zmienia
   tylko twórca pokoju, a każdy gracz wybiera swoją drużynę i zgłasza gotowość.
   Gdy wszystkie miejsca są zajęte i wszyscy gotowi, serwer odlicza i zaczyna grę. */

// Sekundy do startu (startsAt: performance.now() startu)
function Countdown({ startsAt }) {
  const [left, setLeft] = useState(() => startsAt - performance.now());
  useEffect(() => {
    const timer = setInterval(() => setLeft(startsAt - performance.now()), 200);
    return () => clearInterval(timer);
  }, [startsAt]);
  return t("Start za {count}…", { count: Math.max(1, Math.ceil(left / 1000)) });
}

export default function OnlineLobby({ room, chat, disabled, onLeave }) {
  const { seats, settings, host, seat: mySeat } = room;
  const me = seats[mySeat];
  const [kicking, setKicking] = useState(null); // id gracza, którego twórca chce wyrzucić
  const kickedSeat = seats.findIndex(({ id }) => id && id === kicking);
  const humans = seats.filter(({ kind }) => kind === "human");
  const bots = seats.map(({ kind }) => kind === "bot");
  const seatLabel = (seat, i) => {
    if (seat.kind === "open") return t("wolne miejsce");
    return seat.name || seatName(i, bots); // tak samo jak potem w grze
  };

  const statusOf = ({ away, ready }) => {
    if (away) return t("rozłączony");
    return ready ? t("gotowy") : t("czeka");
  };

  let status = t("Czekamy, aż wszyscy będą gotowi");
  if (room.startsAt !== null) status = <Countdown key={room.startsAt} startsAt={room.startsAt} />;
  else if (settings.eras.length === 0) status = t("Wybierz erę");
  else if (seats.some(({ kind }) => kind === "open")) {
    status = host
      ? t("Czekamy na graczy. Wolne miejsce możesz oddać botowi.")
      : t("Czekamy na graczy");
  }

  return (
    <>
      <section className="main-menu__view">
        <h2 className="main-menu__heading lobby__heading">
          <span>{room.name}</span>
          {!host && <small>{t("Zasady ustala twórca pokoju")}</small>}
        </h2>

        <GameSettings
          count={seats.length}
          minCount={Math.max(2, humans.length)}
          rules={settings}
          seats={seats.map((seat, i) => ({ label: seatLabel(seat, i), enlightened: seat.enlightened }))}
          hasBots={seats.some(({ kind }) => kind === "bot")}
          locked={!host}
          onCount={(size) => changeRoom("size", { size })}
          onChange={(patch) => changeRoom("settings", patch)}
          onEnlightened={(seat) => changeRoom("enlightened", { seat, enlightened: !seats[seat].enlightened })}
        >
          {seats.map((seat, i) => {
            const label = seatLabel(seat, i);
            const mine = i === mySeat;
            return (
              <div className={`setup__seat lobby__seat ${mine ? "lobby__seat--mine" : ""}`} key={i}>
                <div className="lobby__who">
                  {host && seat.kind !== "human" ? (
                    <button
                      type="button"
                      className="setup__who setup__who--toggle"
                      title={seat.kind === "bot" ? t("Zwolnij miejsce dla gracza") : t("Oddaj miejsce botowi")}
                      onClick={() => changeRoom("bot", { seat: i, bot: seat.kind !== "bot" })}
                    >
                      {label}
                    </button>
                  ) : (
                    <span className={`setup__who ${seat.kind === "human" ? "setup__who--human" : ""}`}>
                      {label}
                    </span>
                  )}
                  {seat.kind === "human" && (
                    <span className={`lobby__ready ${seat.ready && !seat.away ? "lobby__ready--on" : ""}`}>
                      {statusOf(seat)}
                    </span>
                  )}
                  {host && !mine && seat.kind === "human" && (
                    <button
                      type="button"
                      className="lobby__kick"
                      aria-label={t("Wyrzuć gracza: {name}", { name: label })}
                      title={t("Wyrzuć gracza: {name}", { name: label })}
                      onClick={() => setKicking(seat.id)}
                    >
                      ✕
                    </button>
                  )}
                </div>
                <TeamPicker
                  team={seat.team}
                  label={label}
                  taken={seats.filter((other) => other !== seat && other.team).map(({ team }) => team)}
                  disabled={!mine && !(host && seat.kind === "bot")}
                  onChange={(team) => changeRoom("team", { seat: i, team })}
                />
              </div>
            );
          })}
          <p className="lobby__status" role="status">
            {status}
          </p>
        </GameSettings>

        <div className="setup__actions">
          <MenuButton
            onClick={() => {
              onLeave();
              leaveRoom();
            }}
            disabled={disabled}
          >
            {t("Opuść pokój")}
          </MenuButton>
          <MenuButton
            primary={!me?.ready}
            aria-pressed={Boolean(me?.ready)}
            disabled={disabled}
            onClick={() => changeRoom("ready", { ready: !me?.ready })}
          >
            {me?.ready ? t("Cofnij gotowość") : t("Gotowy")}
          </MenuButton>
        </div>
      </section>
      <RoomChat messages={chat} />
      {kickedSeat >= 0 && (
        <MenuDialog title={t("Wyrzucić gracza?")} onClose={() => setKicking(null)}>
          <p className="menu-dialog__text">
            {t("{name} nie wejdzie już do tego pokoju.", {
              name: seatLabel(seats[kickedSeat], kickedSeat),
            })}
          </p>
          <MenuButton
            primary
            onClick={() => {
              changeRoom("kick", { player: kicking });
              setKicking(null);
            }}
          >
            {t("Wyrzuć")}
          </MenuButton>
          <MenuButton autoFocus onClick={() => setKicking(null)}>
            {t("Anuluj")}
          </MenuButton>
        </MenuDialog>
      )}
    </>
  );
}
