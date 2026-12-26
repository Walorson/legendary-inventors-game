import { useState } from "react";
import { MenuButton } from "./MenuControls";
import GameSettings, { TeamPicker } from "./GameSettings";
import { resolveTeams, seatName } from "./gameLogic";
import { PLAYABLE_ERAS } from "../data/inventions";
import { TEAMS } from "../data/teams";
import { useSettings } from "../settings";
import { t } from "../i18n";

/* Panel tworzenia gry: liczba graczy, drużyna każdego z nich, poziom botów, ery i zasady
   (czas na turę, start z oświeconymi wynalazcami).
   Pierwsze miejsce to zawsze człowiek; każde następne to bot albo kolejny gracz przy tym
   samym ekranie (hotseat), zmienia się je kliknięciem w nazwę.
   Drużyny się nie powtarzają, więc graczy może być najwyżej tyle, ile drużyn. */

const DEFAULT_PLAYERS = 3;
const DEFAULT_RULES = {
  eras: PLAYABLE_ERAS,
  botLevel: "easy",
  timed: false,
  turnTime: 60,
  headStart: false, // start z oświeconymi: czy w ogóle
  questCounts: false, // i czy z punktami
};

// onStart({ teams, bots, eras, botLevel, turnTime, enlightened, questCounts }):
// drużyny w kolejności graczy, bots: czy na danym miejscu gra bot, ery rosnąco, turnTime: sekundy na turę albo null (bez limitu),
// enlightened: które miejsca zaczynają z oświeconymi wynalazcami, questCounts: czy są za to punkty
export default function LocalGameSetup({ disabled, onStart, onBack }) {
  const [count, setCount] = useState(DEFAULT_PLAYERS);
  // drużyna każdego miejsca przy stole (nazwa), null = losowa
  const [choices, setChoices] = useState(() => TEAMS.map(() => null));
  const [rules, setRules] = useState(DEFAULT_RULES);
  // które miejsca zaczynają z oświeconymi
  const [enlightened, setEnlightened] = useState(() => TEAMS.map(() => true));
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
  const { eras, botLevel, timed, turnTime, headStart, questCounts } = rules;

  // Mniej graczy: ci, którzy odpadli, oddają swoje drużyny
  const changeCount = (next) => {
    setCount(next);
    setChoices((current) => current.map((team, i) => (i < next ? team : null)));
  };

  // Drużyna zajęta przez innego gracza: zamieniają się
  const chooseTeam = (seat, team) =>
    setChoices((current) =>
      current.map((entry, i) => {
        if (i === seat) return team;
        return team && entry === team ? current[seat] : entry;
      })
    );

  return (
    <section className="main-menu__view">
      <h2 className="main-menu__heading">{t("Gra lokalna")}</h2>

      <GameSettings
        count={count}
        rules={rules}
        seats={TEAMS.map((_, seat) => ({ label: seatLabel(seat), enlightened: enlightened[seat] }))}
        hasBots={activeBots.includes(true)}
        onCount={changeCount}
        onChange={(patch) => setRules((current) => ({ ...current, ...patch }))}
        onEnlightened={toggleEnlightened}
      >
        {active.map((team, seat) => (
          <div className="setup__seat" key={seat}>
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
            <TeamPicker
              team={team}
              label={seatLabel(seat)}
              onChange={(name) => chooseTeam(seat, name)}
            />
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
          onClick={() =>
            onStart({
              teams: resolveTeams(
                active.map((name) => TEAMS.find((team) => team.name === name) ?? null),
                TEAMS
              ),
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
