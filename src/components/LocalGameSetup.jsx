import { useState } from "react";
import { Choice, MenuButton } from "./MenuControls";
import { eraLabel, resolveTeams, seatName } from "./gameLogic";
import { BOT_LEVELS } from "./botLogic";
import { ERAS, PLAYABLE_ERAS } from "../data/inventions";
import { TEAMS, TEAM_LABELS } from "../data/teams";
import { portraitOf, quality } from "../images";
import { useSettings } from "../settings";
import { inventorName, t } from "../i18n";
import "./team-themes.css";
import "./LocalGameSetup.css";

/* Panel tworzenia gry: liczba graczy, drużyna każdego z nich, poziom botów, ery i zasady
   (czas na turę, start z oświeconymi wynalazcami).
   Pierwsze miejsce to zawsze człowiek; każde następne to bot albo kolejny gracz przy tym
   samym ekranie (hotseat), zmienia się je kliknięciem w nazwę.
   Drużyny się nie powtarzają, więc graczy może być najwyżej tyle, ile drużyn. */

const MIN_PLAYERS = 2;
const DEFAULT_PLAYERS = 3;
const PLAYER_COUNTS = Array.from({ length: TEAMS.length - MIN_PLAYERS + 1 }, (_, i) => ({
  value: MIN_PLAYERS + i,
  label: String(MIN_PLAYERS + i),
}));

// Czas na turę w sekundach
const TURN_TIME = { min: 5, max: 120, step: 5, initial: 60 };

// 45 → "45 s", 90 → "1 min 30 s"
const timeLabel = (seconds) =>
  [
    seconds >= 60 && t("{count} min", { count: Math.floor(seconds / 60) }),
    seconds % 60 > 0 && t("{count} s", { count: seconds % 60 }),
  ]
    .filter(Boolean)
    .join(" ");

const RANDOM = "random";

// Kto należy do drużyny: cztery małe portrety, a przy losowej znaki zapytania
function TeamFaces({ team }) {
  if (!team) {
    return (
      <span className="setup__faces" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span className="setup__face" key={i}>
            ?
          </span>
        ))}
      </span>
    );
  }
  return (
    <span className="setup__faces">
      {team.inventors.map(({ name }) => (
        <img
          className={`setup__face ${team.color}`}
          src={quality(portraitOf(name))}
          alt={inventorName(name)}
          title={inventorName(name)}
          key={name}
        />
      ))}
    </span>
  );
}

// onStart({ teams, bots, eras, botLevel, turnTime, enlightened, questCounts }):
// drużyny w kolejności graczy, bots: czy na danym miejscu gra bot, ery rosnąco, turnTime: sekundy na turę albo null (bez limitu),
// enlightened: które miejsca zaczynają z oświeconymi wynalazcami, questCounts: czy są za to punkty
export default function LocalGameSetup({ disabled, onStart, onBack }) {
  const [count, setCount] = useState(DEFAULT_PLAYERS);
  // drużyna każdego miejsca przy stole, null = losowa
  const [choices, setChoices] = useState(() => TEAMS.map(() => null));
  const [eras, setEras] = useState(PLAYABLE_ERAS);
  const [botLevel, setBotLevel] = useState("easy");
  const [timed, setTimed] = useState(false);
  const [turnTime, setTurnTime] = useState(TURN_TIME.initial);
  // start z oświeconymi: czy w ogóle, które miejsca i czy z punktami
  const [headStart, setHeadStart] = useState(false);
  const [enlightened, setEnlightened] = useState(() => TEAMS.map(() => true));
  const [questCounts, setQuestCounts] = useState(false);
  const toggleEnlightened = (seat) =>
    setEnlightened((current) => current.map((on, i) => (i === seat ? !on : on)));
  // na których miejscach grają boty
  const [bots, setBots] = useState(() => TEAMS.map((_, seat) => seat > 0));
  const { nickname } = useSettings();
  const seatLabel = (seat) => seatName(seat, bots, nickname);
  const activeBots = bots.slice(0, count);
  const toggleBot = (seat) =>
    setBots((current) => current.map((bot, i) => (i === seat ? !bot : bot)));
  const active = choices.slice(0, count);

  // Mniej graczy: ci, którzy odpadli, oddają swoje drużyny
  const changeCount = (next) => {
    setCount(next);
    setChoices((current) => current.map((team, i) => (i < next ? team : null)));
  };

  // Drużyna zajęta przez innego gracza: zamieniają się
  const chooseTeam = (seat, name) => {
    const team = TEAMS.find((entry) => entry.name === name) ?? null;
    setChoices((current) =>
      current.map((entry, i) => {
        if (i === seat) return team;
        return team && entry === team ? current[seat] : entry;
      })
    );
  };

  const toggleEra = (era) =>
    setEras((current) =>
      PLAYABLE_ERAS.filter((entry) => current.includes(entry) !== (entry === era))
    );

  return (
    <section className="main-menu__view">
      <h2 className="main-menu__heading">{t("Gra lokalna")}</h2>

      <div className="setup">
        <div className="setup__column">
          <Choice
            label={t("Liczba graczy")}
            options={PLAYER_COUNTS}
            value={count}
            onChange={changeCount}
          />
          {/* bez botów przygasa, ale zostaje na miejscu, żeby panel nie skakał */}
          <div className="setup__bot-level" inert={!activeBots.includes(true)}>
            <Choice
              label={t("Poziom botów")}
              options={BOT_LEVELS}
              value={botLevel}
              onChange={setBotLevel}
            />
          </div>

          <fieldset className="setup__eras">
            <legend className="main-menu__setting-label">{t("Ery w rozgrywce")}</legend>
            {ERAS.map((era) => {
              const playable = PLAYABLE_ERAS.includes(era);
              return (
                <label className="setup__era" key={era}>
                  <input
                    type="checkbox"
                    checked={eras.includes(era)}
                    disabled={!playable}
                    onChange={() => toggleEra(era)}
                  />
                  {eraLabel(era)}
                  {!playable && <small>{t("wkrótce")}</small>}
                </label>
              );
            })}
          </fieldset>
        </div>

        <div className="setup__column">
          <fieldset className="setup__teams">
            <legend className="main-menu__setting-label">{t("Drużyny")}</legend>
            {active.map((team, seat) => (
              <div className="setup__seat" key={seat}>
                {seat === 0 ? (
                  <span className="setup__who setup__who--human">{seatLabel(seat)}</span>
                ) : (
                  <button
                    type="button"
                    className={`setup__who setup__who--toggle ${
                      bots[seat] ? "" : "setup__who--human"
                    }`}
                    title={bots[seat] ? t("Zamień bota na gracza") : t("Zamień gracza na bota")}
                    onClick={() => toggleBot(seat)}
                  >
                    {seatLabel(seat)}
                  </button>
                )}
                <select
                  aria-label={`${t("Drużyna")}: ${seatLabel(seat)}`}
                  value={team?.name ?? RANDOM}
                  onChange={(event) => chooseTeam(seat, event.target.value)}
                >
                  <option value={RANDOM}>{t("Losowa")}</option>
                  {TEAMS.map(({ name }) => (
                    <option value={name} key={name}>
                      {TEAM_LABELS[name] ?? name}
                    </option>
                  ))}
                </select>
                <TeamFaces team={team} />
              </div>
            ))}
          </fieldset>
        </div>

        <div className="setup__column">
          <fieldset className="setup__time">
            <legend className="main-menu__setting-label">{t("Czas na turę")}</legend>
            <label className="setup__era">
              <input type="checkbox" checked={timed} onChange={() => setTimed(!timed)} />
              {t("Limit czasu")}
              <output>{timed ? timeLabel(turnTime) : t("bez limitu")}</output>
            </label>
            <div className="main-menu__slider">
              <input
                type="range"
                aria-label={t("Czas na turę")}
                aria-valuetext={timeLabel(turnTime)}
                min={TURN_TIME.min}
                max={TURN_TIME.max}
                step={TURN_TIME.step}
                value={turnTime}
                disabled={!timed}
                onChange={(event) => setTurnTime(Number(event.target.value))}
              />
            </div>
          </fieldset>

          <fieldset className="setup__head-start">
            <legend className="main-menu__setting-label">{t("Oświecenie")}</legend>
            <label className="setup__era">
              <input
                type="checkbox"
                checked={headStart}
                onChange={() => setHeadStart(!headStart)}
              />
              {t("Start z oświeconymi wynalazcami")}
            </label>
            {/* wyłączone przygasa, ale zostaje na miejscu, żeby panel nie skakał */}
            <div className="setup__head-start-options" inert={!headStart}>
              <label className="setup__era">
                <input
                  type="checkbox"
                  checked={questCounts}
                  onChange={() => setQuestCounts(!questCounts)}
                />
                {t("Licz za to punkty")}
              </label>
              <p className="setup__hint" id="setup-enlightened">
                {t("Kto tak zaczyna:")}
              </p>
              <div role="group" aria-labelledby="setup-enlightened">
                {/* zawsze pięć wierszy, wolne miejsca są niewidoczne: panel nie skacze */}
                {TEAMS.map((_, seat) => (
                  <label
                    className="setup__era"
                    key={seat}
                    style={{ visibility: seat < count ? "visible" : "hidden" }}
                  >
                    <input
                      type="checkbox"
                      checked={enlightened[seat]}
                      onChange={() => toggleEnlightened(seat)}
                    />
                    {seatLabel(seat)}
                  </label>
                ))}
              </div>
            </div>
          </fieldset>
        </div>
      </div>

      <div className="setup__actions">
        <MenuButton onClick={onBack} disabled={disabled}>
          {t("Wróć")}
        </MenuButton>
        <MenuButton
          primary
          disabled={disabled || eras.length === 0}
          onClick={() =>
            onStart({
              teams: resolveTeams(active, TEAMS),
              bots: activeBots,
              eras,
              botLevel,
              turnTime: timed ? turnTime : null,
              enlightened: active.map((_, seat) => headStart && enlightened[seat]),
              questCounts,
            })
          }
        >
          {eras.length === 0 ? t("Wybierz erę") : t("Rozpocznij grę")}
        </MenuButton>
      </div>
    </section>
  );
}
