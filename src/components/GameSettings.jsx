import { useId, useState } from "react";
import { Choice } from "./MenuControls";
import { TEAM_NUMBERS, TEAM_SEATS, eraLabel, teamLabel } from "./gameLogic";
import { BOT_LEVELS } from "./botLogic";
import { ERAS, PLAYABLE_ERAS } from "../data/inventions";
import { PROFESSIONS, professionOf } from "../data/professions";
import { TEAMS, TEAM_LABELS } from "../data/teams";
import { colorLabel, teamColor } from "../data/playerColors";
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

// Ilu graczy przy stole. min: mniej się nie da, bo tylu już siedzi; only: tylko tylu może grać
function PlayerCount({ value, min = MIN_PLAYERS, only = null, onChange }) {
  return (
    <Choice
      label={t("Liczba graczy")}
      options={PLAYER_COUNTS.map((option) => ({ ...option, disabled: option.value < min || (only !== null && option.value !== only) }))}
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
// mixed: „Mieszane składy”, więc wybiera się tylko kolor drużyny, a wynalazców jeszcze nie widać
export function TeamPicker({ team, label, taken = [], mixed = false, disabled = false, onChange }) {
  const chosen = TEAMS.find(({ name }) => name === team);
  return (
    <>
      <select
        className={mixed && team ? "setup__color" : undefined}
        aria-label={`${mixed ? t("Kolor") : t("Drużyna")}: ${label}`}
        value={team ?? RANDOM}
        disabled={disabled}
        onChange={({ target }) => onChange(target.value === RANDOM ? null : target.value)}
      >
        <option value={RANDOM}>{mixed ? t("Kolor: losowy") : t("Losowa")}</option>
        {TEAMS.map(({ name }) => (
          <option
            value={name}
            disabled={taken.includes(name)}
            style={mixed && !taken.includes(name) ? { color: teamColor(name) } : undefined}
            key={name}
          >
            {mixed ? colorLabel(name) : (TEAM_LABELS[name] ?? name)}
          </option>
        ))}
      </select>
      {/* przy losowej i w mieszanych składach znaki zapytania */}
      <span className="setup__faces" aria-hidden={!chosen || mixed}>
        {chosen && !mixed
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
              <span className={`setup__face ${chosen?.color ?? ""}`} key={i}>
                ?
              </span>
            ))}
      </span>
    </>
  );
}

// Tryb drużynowy: numer drużyny gracza na danym miejscu albo null (jeszcze nie wybrał)
// full: numery drużyn, w których nie ma już miejsca
export function GroupPicker({ group, label, full = [], disabled = false, onChange }) {
  return (
    <select
      className="setup__group"
      aria-label={`${t("Numer drużyny")}: ${label}`}
      title={group === null ? t("Bez drużyny: przydzieli się sama przed startem") : teamLabel(group)}
      value={group ?? ""}
      disabled={disabled}
      onChange={({ target }) => onChange(target.value === "" ? null : Number(target.value))}
    >
      <option value="">–</option>
      {TEAM_NUMBERS.map((number) => (
        <option value={number} disabled={number !== group && full.includes(number)} key={number}>
          {number}
        </option>
      ))}
    </select>
  );
}

// Pod listą miejsc: losowanie dla wszystkich graczy (teamPlay: jest też losowanie drużyn 2 na 2)
// i zapraszanie do pokoju. Przycisk jest tylko wtedy, gdy ma co robić
function SeatButtons({ mixed, onGroups, onTeams, onInvite }) {
  return (
    <div className="setup__shuffle">
      {onGroups && (
        <button type="button" onClick={onGroups}>
          {t("Wylosuj drużyny")}
        </button>
      )}
      {onTeams && (
        <button type="button" onClick={onTeams}>
          {mixed ? t("Wylosuj kolory") : t("Wylosuj wynalazców")}
        </button>
      )}
      {onInvite && (
        <button type="button" className="setup__invite" onClick={onInvite}>
          {t("Zaproś graczy")}
        </button>
      )}
    </div>
  );
}

// Pytajnik przy opcji: po najechaniu (albo kliknięciu) krótkie wyjaśnienie.
// Dymek jest przyklejony do ekranu (fixed), więc przewijana lista opcji go nie przycina.
const TIP_SPACE = 230; // tyle miejsca nad pytajnikiem wystarcza na dymek; bez niego dymek jest pod spodem

function Hint({ label, children }) {
  const id = useId();
  const [place, setPlace] = useState();
  const locate = (event) => {
    const { top, right, bottom } = event.currentTarget.getBoundingClientRect();
    setPlace({
      right: window.innerWidth - right,
      ...(top > TIP_SPACE ? { bottom: window.innerHeight - top + 6 } : { top: bottom + 6 }),
    });
  };
  return (
    <button
      type="button"
      className="setup__hint"
      aria-label={t("Co to jest: {name}", { name: label })}
      aria-describedby={id}
      onPointerEnter={locate}
      onFocus={locate}
    >
      ?
      <span className="setup__tip" role="tooltip" id={id} style={place}>
        {children}
      </span>
    </button>
  );
}

// Tryb Profesje: profesja gracza (id albo null = losowa) i pytajnik z tym, co ona daje.
// taken: profesje, których nie można wybrać
export function ProfessionPicker({ profession, label, taken = [], disabled = false, onChange }) {
  const chosen = professionOf(profession);
  return (
    <>
      <select
        aria-label={`${t("Profesja")}: ${label}`}
        value={profession ?? RANDOM}
        disabled={disabled}
        onChange={({ target }) => onChange(target.value === RANDOM ? null : target.value)}
      >
        <option value={RANDOM}>{t("Profesja: losowa")}</option>
        {PROFESSIONS.map(({ id, name }) => (
          <option value={id} disabled={taken.includes(id)} key={id}>
            {name}
          </option>
        ))}
      </select>
      <Hint label={chosen?.name ?? t("Losowa profesja")}>
        {chosen?.about ?? t("Wylosuje się na początku gry, inna niż u pozostałych graczy.")}
      </Hint>
    </>
  );
}

// rules: jak DEFAULT_RULES w LocalGameSetup, onChange({ …zmienione });
// children: miejsca graczy (.setup__seat); locked: widać, ale nie można zmieniać.
// onShuffleGroups, onShuffleTeams: losowanie numerów drużyn i wynalazców dla wszystkich.
// onInvite: okno zapraszania (tylko w pokoju, dla każdego, kto w nim jest)
// Od lewej według ważności: drużyny, liczba graczy i czas, na końcu boty i ery.
export default function GameSettings({
  count, minCount, rules, hasBots, locked = false, onCount, onChange,
  onShuffleGroups, onShuffleTeams, onInvite, children,
}) {
  const {
    eras, botLevel, timed, turnTime, quick = false, teamPlay = false, crafting = false, shady = false, eureka = false,
    shuffle = false, mixed = false, professions = false, partialQuests = false, noStash = false, gamble = false,
  } = rules;
  const modes = [
    {
      key: "quick",
      on: quick,
      label: t("Szybka gra"),
      about: t("Na stole leży o jeden wynalazek więcej, niż jest graczy. Po każdej erze ulepszasz dwie statystyki. Zadania dają połowę punktów, a sekwencji możesz mieć kilka."),
    },
    {
      key: "teamPlay",
      on: teamPlay,
      label: t("Tryb drużynowy"),
      about: t("Dwie drużyny po dwie osoby grają na zmianę, a ich punkty się sumują. Żetony i patenty możesz wysyłać gołębiem do gracza ze swojej drużyny. Po każdej erze przegrywająca drużyna dostaje żetony."),
      // piąty gracz nie miałby drużyny
      disabled: minCount > TEAM_SEATS,
    },
    {
      key: "shady",
      on: shady,
      label: t("Szemrany"),
      about: t("Naukowcy, przedmioty i patenty innych graczy są zabite dechami. Nie wiesz, co mają, ani kiedy ulepszają albo budzą naukowców. W trybie drużynowym widzisz tylko swoją drużynę."),
    },
    {
      key: "eureka",
      on: eureka,
      label: t("Eureka"),
      about: t("Nie widać, czego wymagają wynalazki ani jakie dają żetony. Klocki wkładasz w ciemno, a te, które się nie zmieszczą, przepadają. Wszyscy widzą, kto co włożył i ile weszło, a co turę odkrywa się jedno wymagane pole. Na karcie możesz robić notatki tylko dla siebie."),
    },
    {
      key: "shuffle",
      on: shuffle,
      label: t("Przeplatanka"),
      about: t("Co erę Twój zestaw naukowców, razem z ulepszeniami, dostaje inny losowy gracz. Punkty za zadanie naukowca ma ten, kto je dokończył. Przedmioty i patenty zostają u Ciebie."),
    },
    {
      key: "mixed",
      on: mixed,
      label: t("Mieszane składy"),
      about: t("Każdy dostaje czterech wynalazców wylosowanych ze wszystkich epok, więc składy nie są równe. Zamiast drużyny wybierasz swój kolor, a Twoi wynalazcy go przejmują."),
    },
    {
      key: "professions",
      on: professions,
      label: t("Profesje"),
      about: t("Każdy gracz ma inną profesję, która zmienia dla niego zasady. Wybierasz ją przy swoim imieniu albo dostajesz losową. W grze kliknij odznakę gracza, żeby zobaczyć, co ona daje."),
    },
  ];
  const experiments = [
    {
      key: "crafting",
      on: crafting,
      label: t("Kuźnia ulepszeń"),
      about: t("Z dwóch ulepszeń możesz wykuć jedno o sumie ich wartości, najwyżej 5, i dostać za nie tyle samo punktów. Kuźnię otwiera kowadło w rogu Twojego panelu albo klawisz C."),
    },
    {
      key: "gamble",
      on: gamble,
      label: t("Hazard"),
      about: t("Postaw swój patent na ruletce. Masz 1/5 szans, że będzie wart dwa razy więcej, 1/5 na losowe ulepszenie od 2 do 4 i 3/5 na to, że Galileusz Cię wyśmieje, a patent trafi na rynek. Tam każdy może go wykupić za 2 dowolne żetony, podwojony za 3, a poczwórny za 4. Kasyno otwiera ruletka na dole Twojego panelu albo klawisz H."),
    },
    {
      key: "partialQuests",
      on: partialQuests,
      label: t("Częściowe zadanie"),
      about: t("Każda statystyka naukowca podniesiona do celu daje od razu 1/4 punktów jego zadania, w dół. Resztę dostajesz za całe zadanie. Za zadanie warte 6 punktów to 1, 1 i 1, a na końcu 3."),
    },
    {
      key: "noStash",
      on: noStash,
      label: t("Brak zmian"),
      about: t("Z końcem Twojej tury przepadają wszystkie nieużyte żetony. Zostają tylko żetony z punktami i łańcuchy, bo działają same."),
    },
  ];
  // Serwer sprzed dodania trybów nie odsyła ich w ustawieniach pokoju i pominąłby każdą zmianę
  const known = (key) => rules[key] !== undefined;
  const outdated = [...modes, ...experiments].some(({ key }) => !known(key));
  const checkboxes = (list) =>
    list.map(({ key, on, label, about, disabled = false }) => (
      <div className="setup__mode" key={key}>
        <label className="setup__era" inert={locked}>
          <input type="checkbox" checked={on} disabled={disabled || !known(key)} onChange={() => onChange({ [key]: !on })} />
          {label}
        </label>
        <Hint label={label}>{about}</Hint>
      </div>
    ));
  const toggleEra = (era) =>
    onChange({ eras: PLAYABLE_ERAS.filter((entry) => eras.includes(entry) !== (entry === era)) });

  return (
    <div className={`setup ${locked ? "setup--locked" : ""} ${teamPlay ? "setup--groups" : ""} ${professions ? "setup--professions" : ""}`}>
      <fieldset className="setup__teams">
        <legend>{teamPlay ? t("Gracze i drużyny") : t("Drużyny")}</legend>
        {children}
        {(!locked || onInvite) && (
          <SeatButtons
            mixed={mixed}
            onGroups={locked || !teamPlay ? undefined : onShuffleGroups}
            onTeams={locked ? undefined : onShuffleTeams}
            onInvite={onInvite}
          />
        )}
      </fieldset>

      {/* locked wyłącza same opcje: pytajniki działają dla wszystkich.
          Gdy opcje nie mieszczą się na ekranie, przewijają się tylko one */}
      <div className="setup__options">
        <div className="setup__column">
          <div inert={locked}>
            <PlayerCount
              value={count}
              min={minCount}
              only={teamPlay ? TEAM_SEATS : null}
              onChange={onCount}
            />
          </div>
          <fieldset className="setup__time" inert={locked}>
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
          <fieldset className="setup__modes">
            <legend className="main-menu__setting-label">{t("Tryb gry")}</legend>
            {checkboxes(modes)}
          </fieldset>
        </div>

        <div className="setup__column">
          {/* bez botów przygasa, ale zostaje na miejscu, żeby panel nie skakał */}
          <div className="setup__bot-level" inert={locked || !hasBots}>
            <Choice
              label={t("Poziom botów")}
              options={BOT_LEVELS}
              value={botLevel}
              onChange={(value) => onChange({ botLevel: value })}
            />
          </div>

          <fieldset className="setup__eras" inert={locked}>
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

          <fieldset className="setup__modes">
            <legend className="main-menu__setting-label">{t("Funkcje eksperymentalne")}</legend>
            {checkboxes(experiments)}
          </fieldset>
          {outdated && (
            <p className="setup__outdated" role="alert">
              {t("Serwer gry działa w starszej wersji, która nie zna części tych opcji. Uruchom go ponownie z najnowszą wersją gry.")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
