import { useEffect, useState } from "react";
import { MenuButton } from "./MenuControls";
import MenuDialog from "./MenuDialog";
import GameSettings, { GroupPicker, ProfessionPicker, TeamPicker } from "./GameSettings";
import { seatStyle } from "../data/playerColors";
import { InviteDialog } from "./Invites";
import RoomChat from "./RoomChat";
import { TEAM_NUMBERS, TEAM_SEATS, seatName } from "./gameLogic";
import { TEAMS } from "../data/teams";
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
  const [inviting, setInviting] = useState(false);
  const kickedSeat = seats.findIndex(({ id }) => id && id === kicking);
  const humans = seats.filter(({ kind }) => kind === "human");
  const bots = seats.map(({ kind }) => kind === "bot");
  const seatLabel = (seat, i) => {
    if (seat.kind === "open") return t("wolne miejsce");
    return seat.name || seatName(i, bots); // tak samo jak potem w grze
  };

  // Drużynę każdy wybiera sobie sam. Pełna jest ta, w której siedzą już sami gracze
  const fullGroups = TEAM_NUMBERS.filter(
    (number) => humans.filter(({ group }) => group === number).length >= TEAM_SEATS / 2
  );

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
        <header className="lobby__header">
          <h2 className="lobby__name">{room.name}</h2>
          <div className="lobby__info">
            <p
              className={`lobby__status ${room.startsAt !== null ? "lobby__status--starting" : ""}`}
              role="status"
            >
              {status}
            </p>
            {!host && <small>{t("Zasady ustala twórca pokoju")}</small>}
          </div>
        </header>

        <GameSettings
          count={seats.length}
          minCount={Math.max(2, humans.length)}
          rules={settings}
          hasBots={seats.some(({ kind }) => kind === "bot")}
          locked={!host}
          onCount={(size) => changeRoom("size", { size })}
          onChange={(patch) => changeRoom("settings", patch)}
          onShuffleGroups={() => changeRoom("shuffle-groups", {})}
          onShuffleTeams={() => changeRoom("shuffle-teams", { teams: TEAMS.map(({ name }) => name) })}
          onInvite={() => setInviting(true)}
        >
          {seats.map((seat, i) => {
            const label = seatLabel(seat, i);
            const mine = i === mySeat;
            return (
              <div
                className={[
                  "setup__seat lobby__seat",
                  mine && "lobby__seat--mine",
                  host && "lobby__seat--host",
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={seatStyle(seat.team)}
                key={i}
              >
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
                </div>
                {settings.teamPlay && (
                  <GroupPicker
                    group={seat.group}
                    label={label}
                    full={fullGroups}
                    disabled={!mine}
                    onChange={(group) => changeRoom("group", { seat: i, group })}
                  />
                )}
                <TeamPicker
                  team={seat.team}
                  label={label}
                  mixed={settings.mixed}
                  taken={seats.filter((other) => other !== seat && other.team).map(({ team }) => team)}
                  disabled={!mine && !(host && seat.kind === "bot")}
                  onChange={(team) => changeRoom("team", { seat: i, team })}
                />
                {settings.professions && (
                  <ProfessionPicker
                    profession={seat.profession}
                    label={label}
                    taken={seats.filter((other) => other !== seat && other.profession).map(({ profession }) => profession)}
                    disabled={!mine && !(host && seat.kind === "bot")}
                    onChange={(profession) => changeRoom("profession", { seat: i, profession })}
                  />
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
            );
          })}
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
      {inviting && (
        <InviteDialog roomIds={humans.map(({ id }) => id)} onClose={() => setInviting(false)} />
      )}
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
