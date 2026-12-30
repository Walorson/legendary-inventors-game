import { useState } from "react";
import { MenuButton } from "./MenuControls";
import GameSettings, { GroupPicker, ProfessionPicker, TeamPicker } from "./GameSettings";
import { seatStyle } from "../data/playerColors";
import { TEAM_SEATS, alternateSeats, drawRandom, fillGroups, mixTeams, resolveTeams, seatName, swapGroups } from "./gameLogic";
import { PLAYABLE_ERAS } from "../data/inventions";
import { PROFESSION_IDS } from "../data/professions";
import { TEAMS } from "../data/teams";
import { useSettings } from "../settings";
import { t } from "../i18n";

/* Panel tworzenia gry: liczba graczy, drużyna każdego z nich, poziom botów, ery i czas na turę.
   Pierwsze miejsce to zawsze człowiek; każde następne to bot albo kolejny gracz przy tym
   samym ekranie (hotseat), zmienia się je kliknięciem w nazwę.
   Drużyny się nie powtarzają, więc graczy może być najwyżej tyle, ile drużyn. */

const DEFAULT_PLAYERS = 3;
const DEFAULT_RULES = {
  eras: PLAYABLE_ERAS,
  botLevel: "easy",
  timed: true,
  turnTime: 45,
  quick: false,
  teamPlay: false,
  crafting: false,
  shady: false,
  eureka: false,
  shuffle: false,
  mixed: false,
  professions: false,
  partialQuests: false,
  noStash: false,
  gamble: false,
};

// onStart({ teams, bots, eras, botLevel, turnTime, quick, crafting, shady, eureka, shuffle, partialQuests, noStash, gamble, groups, professions, mixed }):
// drużyny w kolejności graczy, bots: czy na danym miejscu gra bot, ery rosnąco, turnTime: sekundy na turę albo null (bez limitu),
// groups: numery drużyn w trybie drużynowym albo null, professions: profesje graczy albo null (bez tego trybu),
// mixed: składy są mieszane, więc następna gra losuje je od nowa
export default function LocalGameSetup({ disabled, onStart, onBack }) {
  const [count, setCount] = useState(DEFAULT_PLAYERS);
  // drużyna każdego miejsca przy stole (nazwa), null = losowa
  const [choices, setChoices] = useState(() => TEAMS.map(() => null));
  const [professionChoices, setProfessionChoices] = useState(() => TEAMS.map(() => null)); // null = losowa
  const [rules, setRules] = useState(DEFAULT_RULES);
  // na których miejscach grają boty
  const [bots, setBots] = useState(() => TEAMS.map((_, seat) => seat > 0));
  const [groups, setGroups] = useState(() => TEAMS.map((_, seat) => (seat % 2) + 1));
  const { nickname } = useSettings();
  const seatLabel = (seat) => seatName(seat, bots, nickname);
  const activeBots = bots.slice(0, count);
  const toggleBot = (seat) =>
    setBots((current) => current.map((bot, i) => (i === seat ? !bot : bot)));
  const active = choices.slice(0, count);
  const { eras, botLevel, timed, turnTime, quick, teamPlay, crafting, shady, eureka, shuffle, mixed, professions, partialQuests, noStash, gamble } =
    rules;
  // z pełnej drużyny ktoś zamienia się z nim numerem
  const chooseGroup = (seat, group) =>
    setGroups((current) => [
      ...swapGroups(current.slice(0, TEAM_SEATS), seat, group, bots),
      ...current.slice(TEAM_SEATS),
    ]);

  // Mniej graczy: ci, którzy odpadli, oddają swoje drużyny i profesje
  const changeCount = (next) => {
    const keepSeated = (current) => current.map((entry, i) => (i < next ? entry : null));
    setCount(next);
    setChoices(keepSeated);
    setProfessionChoices(keepSeated);
  };

  const changeRules = (patch) => {
    setRules((current) => ({ ...current, ...patch }));
    if (patch.teamPlay) changeCount(TEAM_SEATS);
  };

  const start = () => {
    const chosen = resolveTeams(
      active.map((name) => TEAMS.find((team) => team.name === name) ?? null),
      TEAMS
    );
    // w trybie drużynowym drużyny grają na zmianę; kto nie ma drużyny, zajmuje wolne miejsce
    const numbers = teamPlay ? fillGroups(groups.slice(0, count)) : null;
    const order = teamPlay ? alternateSeats(numbers) : active.map((_, seat) => seat);
    const jobs = professions ? resolveTeams(professionChoices.slice(0, count), PROFESSION_IDS) : null;
    const teams = order.map((seat) => chosen[seat]);
    onStart({
      teams: mixed ? mixTeams(teams, TEAMS) : teams,
      mixed,
      bots: order.map((seat) => bots[seat]),
      eras,
      botLevel,
      turnTime: timed ? turnTime : null,
      quick,
      crafting,
      shady,
      eureka,
      shuffle,
      partialQuests,
      noStash,
      gamble,
      groups: teamPlay ? order.map((seat) => numbers[seat]) : null,
      professions: jobs && order.map((seat) => jobs[seat]),
    });
  };

  // Drużyna (albo profesja) zajęta przez innego gracza: zamieniają się
  const choose = (seat, choice) => (current) =>
    current.map((entry, i) => {
      if (i === seat) return choice;
      return choice && entry === choice ? current[seat] : entry;
    });

  return (
    <section className="main-menu__view">
      <h2 className="main-menu__heading">{t("Gra lokalna")}</h2>

      <GameSettings
        count={count}
        rules={rules}
        hasBots={activeBots.includes(true)}
        onCount={changeCount}
        onChange={changeRules}
        onShuffleGroups={() =>
          setGroups((current) => [
            ...drawRandom(current.slice(0, TEAM_SEATS).map((_, i) => (i % 2) + 1), TEAM_SEATS),
            ...current.slice(TEAM_SEATS),
          ])
        }
        onShuffleTeams={() => {
          const drawn = drawRandom(TEAMS, count);
          setChoices((current) => current.map((_, i) => drawn[i]?.name ?? null));
        }}
      >
        {active.map((team, seat) => (
          <div className="setup__seat" style={seatStyle(team)} key={seat}>
            {seat === 0 ? (
              <span className="setup__who setup__who--human">{seatLabel(seat)}</span>
            ) : (
              <button
                type="button"
                className={`setup__who setup__who--toggle ${bots[seat] ? "" : "setup__who--human"}`}
                title={bots[seat] ? t("Zamień bota na gracza") : t("Zamień gracza na bota")}
                onClick={() => toggleBot(seat)}
              >
                {seatLabel(seat)}
              </button>
            )}
            {teamPlay && (
              <GroupPicker
                group={groups[seat]}
                label={seatLabel(seat)}
                onChange={(group) => chooseGroup(seat, group)}
              />
            )}
            <TeamPicker
              team={team}
              label={seatLabel(seat)}
              mixed={mixed}
              onChange={(name) => setChoices(choose(seat, name))}
            />
            {professions && (
              <ProfessionPicker
                profession={professionChoices[seat]}
                label={seatLabel(seat)}
                onChange={(id) => setProfessionChoices(choose(seat, id))}
              />
            )}
          </div>
        ))}
      </GameSettings>

      <div className="setup__actions">
        <MenuButton onClick={onBack} disabled={disabled}>
          {t("Wróć")}
        </MenuButton>
        <MenuButton
          primary
          disabled={disabled || eras.length === 0}
          onClick={start}
        >
          {eras.length === 0 ? t("Wybierz erę") : t("Rozpocznij grę")}
        </MenuButton>
      </div>
    </section>
  );
}
