import { useState } from "react";
import { Choice, MenuButton } from "./MenuControls";
import { eraLabel, resolveTeams } from "./gameLogic";
import { BOT_LEVELS } from "./botLogic";
import { ERAS, PLAYABLE_ERAS } from "../data/inventions";
import { TEAMS, TEAM_LABELS } from "../data/teams";
import { quality } from "../images";
import "./team-themes.css";
import "./LocalGameSetup.css";

/* Panel tworzenia gry lokalnej: liczba graczy, drużyna każdego z nich, poziom botów i ery.
   Drużyny się nie powtarzają, więc graczy może być najwyżej tyle, ile drużyn. */

const MIN_PLAYERS = 2;
const DEFAULT_PLAYERS = 3;
const PLAYER_COUNTS = Array.from({ length: TEAMS.length - MIN_PLAYERS + 1 }, (_, i) => ({
  value: MIN_PLAYERS + i,
  label: String(MIN_PLAYERS + i),
}));

const RANDOM = "random";

const portraits = import.meta.glob("../assets/inventors/**/*.jpg", {
  eager: true,
  import: "default",
});
const portraitOf = (name) =>
  portraits[Object.keys(portraits).find((path) => path.endsWith(`/${name.toLowerCase()}.jpg`))];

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
          alt={name}
          title={name}
          key={name}
        />
      ))}
    </span>
  );
}

// onStart({ teams, eras, botLevel }): drużyny w kolejności graczy (pierwszy to ja), ery rosnąco
export default function LocalGameSetup({ disabled, onStart, onBack }) {
  const [count, setCount] = useState(DEFAULT_PLAYERS);
  // drużyna każdego miejsca przy stole, null = losowa
  const [choices, setChoices] = useState(() => TEAMS.map(() => null));
  const [eras, setEras] = useState(PLAYABLE_ERAS);
  const [botLevel, setBotLevel] = useState("easy");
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
      <h2 className="main-menu__heading">Gra lokalna</h2>

      <div className="setup">
        <div className="setup__column">
          <Choice
            label="Liczba graczy"
            options={PLAYER_COUNTS}
            value={count}
            onChange={changeCount}
          />
          <Choice
            label="Poziom botów"
            options={BOT_LEVELS}
            value={botLevel}
            onChange={setBotLevel}
          />

          <fieldset className="setup__eras">
            <legend className="main-menu__setting-label">Ery w rozgrywce</legend>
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
                  {!playable && <small>wkrótce</small>}
                </label>
              );
            })}
          </fieldset>
        </div>

        <fieldset className="setup__teams">
          <legend className="main-menu__setting-label">Drużyny</legend>
          {active.map((team, seat) => (
            <label className="setup__seat" key={seat}>
              <span className="setup__who">{seat === 0 ? "Ty" : `Bot ${seat}`}</span>
              <select
                value={team?.name ?? RANDOM}
                onChange={(event) => chooseTeam(seat, event.target.value)}
              >
                <option value={RANDOM}>Losowa</option>
                {TEAMS.map(({ name }) => (
                  <option value={name} key={name}>
                    {TEAM_LABELS[name] ?? name}
                  </option>
                ))}
              </select>
              <TeamFaces team={team} />
            </label>
          ))}
        </fieldset>
      </div>

      <div className="setup__actions">
        <MenuButton onClick={onBack} disabled={disabled}>
          Wróć
        </MenuButton>
        <MenuButton
          primary
          disabled={disabled || eras.length === 0}
          onClick={() => onStart({ teams: resolveTeams(active, TEAMS), eras, botLevel })}
        >
          {eras.length === 0 ? "Wybierz erę" : "Rozpocznij grę"}
        </MenuButton>
      </div>
    </section>
  );
}
