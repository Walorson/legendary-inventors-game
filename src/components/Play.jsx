import { useEffect, useState } from "react";
import MainMenu from "./MainMenu";
import Game from "./Game";
import { TUTORIAL, TUTORIAL_SETUP } from "./tutorialSteps";
import { mixTeams, resolveTeams } from "./gameLogic";
import { PROFESSION_IDS } from "../data/professions";
import { TEAMS } from "../data/teams";
import { seeded } from "../utilities/random";
import { closeGame, exitGame, reportLocalGame, stopWatching } from "../net/connection";

// Gra z serwera (server/rooms.js) jako ustawienia dla Game. Losowe drużyny i profesje wychodzą
// u wszystkich te same, bo losuje je ziarno gry.
const networkSetup = ({ id, seed, first, seat, seats, replay, elapsed, spectator, ...options }) => ({
  ...options,
  teams: seeded(`${seed}:teams`, () => {
    const teams = resolveTeams(seats.map(({ team }) => TEAMS.find(({ name }) => name === team) ?? null), TEAMS);
    return options.mixed ? mixTeams(teams, TEAMS) : teams;
  }),
  professions: options.professions
    ? seeded(`${seed}:professions`, () =>
        resolveTeams(seats.map(({ profession }) => (PROFESSION_IDS.includes(profession) ? profession : null)), PROFESSION_IDS)
      )
    : null,
  bots: seats.map(({ bot }) => bot),
  groups: seats.map(({ group }) => group ?? null),
  online: { id, seed, first, seat, names: seats.map(({ name }) => name), replay, elapsed, spectator },
});

// Menu główne i gra: co jest na ekranie i co dzieje się po wyjściu z gry
export default function Play() {
  const [screen, setScreen] = useState("menu"); // "menu" | "game"
  // ustawienia rozgrywki z panelu tworzenia gry (lista przy Game w Game.jsx) albo { tutorial: true }:
  // stały stół i przewodnik krok po kroku; w sieci jeszcze { online }
  const [setup, setSetup] = useState(null);

  // numer rozgrywki: "Zagraj ponownie" zaczyna nową grę od zera
  const [gameNumber, setGameNumber] = useState(0);

  // od czego zaczyna się menu: po grze sieciowej od pokoju
  const [startView, setStartView] = useState("main");

  const startGame = (chosen) => {
    setSetup(chosen.network ? networkSetup(chosen.network) : chosen);
    setScreen("game");
  };
  const isOnline = Boolean(setup?.online);
  const isSpectator = Boolean(setup?.online?.spectator);
  // kto gra u siebie, tego nie można teraz zaprosić do pokoju
  const isLocal = screen === "game" && !isOnline;
  useEffect(() => reportLocalGame(isLocal), [isLocal]);

  // z gry sieciowej wraca się do jej pokoju, a po oglądaniu do listy pokoi
  const replay = () => {
    if (!isOnline) {
      if (setup.mixed) setSetup({ ...setup, teams: mixTeams(setup.teams, TEAMS) });
      setGameNumber((n) => n + 1);
      return;
    }
    if (isSpectator) stopWatching();
    else closeGame();
    setStartView("online");
    setScreen("menu");
  };
  const exit = () => {
    if (isSpectator) stopWatching();
    else if (isOnline) exitGame();
    setStartView("main");
    setScreen("menu");
  };

  if (screen === "game") {
    return (
      <Game
        key={gameNumber}
        {...(setup.tutorial ? { ...TUTORIAL_SETUP, tutorial: TUTORIAL } : setup)}
        onReplay={replay}
        onExit={exit}
      />
    );
  }
  return <MainMenu startView={startView} onPlay={startGame} />;
}
