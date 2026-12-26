import { Choice } from "./MenuControls";
import { eraLabel } from "./gameLogic";
import { BOT_LEVELS } from "./botLogic";
import { ERAS, PLAYABLE_ERAS } from "../data/inventions";
import { TEAMS, TEAM_LABELS } from "../data/teams";
import { portraitOf, quality } from "../images";
import { inventorName, t } from "../i18n";
import "./team-themes.css";
import "./LocalGameSetup.css";

/* Panel zasad i drużyn wspólny dla gry lokalnej (LocalGameSetup) i pokoju w sieci (OnlineLobby) */

const MIN_PLAYERS = 2;
const PLAYER_COUNTS = Array.from({ length: TEAMS.length - MIN_PLAYERS + 1 }, (_, i) => ({
  value: MIN_PLAYERS + i,
  label: String(MIN_PLAYERS + i),
}));

// Ilu graczy przy stole. min: mniej się nie da, bo tylu już siedzi
export function PlayerCount({ value, min = MIN_PLAYERS, onChange }) {
  return (
    <Choice
      label={t("Liczba graczy")}
      options={PLAYER_COUNTS.map((option) => ({ ...option, disabled: option.value < min }))}
      value={value}
      onChange={onChange}
    />
  );
}

// Czas na turę w sekundach
const TURN_TIME = { min: 5, max: 120, step: 5 };

// 45 → "45 s", 90 → "1 min 30 s"
const timeLabel = (seconds) =>
  [
    seconds >= 60 && t("{count} min", { count: Math.floor(seconds / 60) }),
    seconds % 60 > 0 && t("{count} s", { count: seconds % 60 }),
  ]
    .filter(Boolean)
    .join(" ");

const RANDOM = "random";

// Wybór drużyny (nazwa albo null = losowa) i portrety jej wynalazców.
// taken: nazwy drużyn, których nie można wybrać
export function TeamPicker({ team, label, taken = [], disabled = false, onChange }) {
  const chosen = TEAMS.find(({ name }) => name === team);
  return (
    <>
      <select
        aria-label={`${t("Drużyna")}: ${label}`}
        value={team ?? RANDOM}
        disabled={disabled}
        onChange={({ target }) => onChange(target.value === RANDOM ? null : target.value)}
      >
        <option value={RANDOM}>{t("Losowa")}</option>
        {TEAMS.map(({ name }) => (
          <option value={name} disabled={taken.includes(name)} key={name}>
            {TEAM_LABELS[name] ?? name}
          </option>
        ))}
      </select>
      {/* przy losowej znaki zapytania */}
      <span className="setup__faces" aria-hidden={!chosen}>
        {chosen
          ? chosen.inventors.map(({ name }) => (
              <img
                className={`setup__face ${chosen.color}`}
                src={quality(portraitOf(name))}
                alt={inventorName(name)}
                title={inventorName(name)}
                key={name}
              />
            ))
          : [0, 1, 2, 3].map((i) => (
              <span className="setup__face" key={i}>
                ?
              </span>
            ))}
      </span>
    </>
  );
}

// rules: jak DEFAULT_RULES w LocalGameSetup, onChange({ …zmienione }); seats: [{ label, enlightened }];
// children: miejsca graczy (.setup__seat); locked: widać, ale nie można zmieniać
export default function GameSettings({
  count, minCount, rules, seats, hasBots, locked = false,
  onCount, onChange, onEnlightened, children,
}) {
  const { eras, botLevel, timed, turnTime, headStart, questCounts } = rules;
  const toggleEra = (era) =>
    onChange({ eras: PLAYABLE_ERAS.filter((entry) => eras.includes(entry) !== (entry === era)) });

  return (
    <div className={`setup ${locked ? "setup--locked" : ""}`}>
      <div className="setup__column" inert={locked}>
        <PlayerCount value={count} min={minCount} onChange={onCount} />
        {/* bez botów przygasa, ale zostaje na miejscu, żeby panel nie skakał */}
        <div className="setup__bot-level" inert={!hasBots}>
          <Choice
            label={t("Poziom botów")}
            options={BOT_LEVELS}
            value={botLevel}
            onChange={(value) => onChange({ botLevel: value })}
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
          {children}
        </fieldset>
      </div>

      <div className="setup__column" inert={locked}>
        <fieldset className="setup__time">
          <legend className="main-menu__setting-label">{t("Czas na turę")}</legend>
          <label className="setup__era">
            <input type="checkbox" checked={timed} onChange={() => onChange({ timed: !timed })} />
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
              onChange={(event) => onChange({ turnTime: Number(event.target.value) })}
            />
          </div>
        </fieldset>

        <fieldset className="setup__head-start">
          <legend className="main-menu__setting-label">{t("Oświecenie")}</legend>
          <label className="setup__era">
            <input
              type="checkbox"
              checked={headStart}
              onChange={() => onChange({ headStart: !headStart })}
            />
            {t("Start z oświeconymi wynalazcami")}
          </label>
          {/* wyłączone przygasa, ale zostaje na miejscu, żeby panel nie skakał */}
          <div className="setup__head-start-options" inert={!headStart}>
            <label className="setup__era">
              <input
                type="checkbox"
                checked={questCounts}
                onChange={() => onChange({ questCounts: !questCounts })}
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
                    checked={seats[seat]?.enlightened ?? true}
                    onChange={() => onEnlightened(seat)}
                  />
                  <span className="setup__name">{seats[seat]?.label}</span>
                </label>
              ))}
            </div>
          </div>
        </fieldset>
      </div>
    </div>
  );
}
