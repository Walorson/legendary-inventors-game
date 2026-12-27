import { useState } from "react";
import "./App.css";
import MainMenu from "./components/MainMenu";
import SplashScreen from "./components/SplashScreen";
import Game from "./components/Game";
import { useSettings } from "./settings";
import InventionCard from "./components/InventionCard";
import Invention from "./model/Invention";
import { TUTORIAL, TUTORIAL_SETUP } from "./components/tutorialSteps";
import { resolveTeams } from "./components/gameLogic";
import { TEAMS } from "./data/teams";
import { seeded } from "./utilities/random";
import { closeGame, exitGame } from "./net/connection";

// Gra z serwera (server/rooms.js) jako ustawienia dla Game. Losowe drużyny wychodzą
// u wszystkich te same, bo losuje je ziarno gry.
const networkSetup = ({
    id, seed, first, seat, seats, eras, botLevel, turnTime, quick, crafting, shady, eureka, shuffle, replay, elapsed,
}) => ({
    teams: seeded(`${seed}:teams`, () =>
        resolveTeams(seats.map(({ team }) => TEAMS.find(({ name }) => name === team) ?? null), TEAMS)
    ),
    bots: seats.map(({ bot }) => bot),
    eras,
    botLevel,
    turnTime,
    quick,
    crafting,
    shady,
    eureka,
    shuffle,
    groups: seats.map(({ group }) => group ?? null),
    online: { id, seed, first, seat, names: seats.map(({ name }) => name), replay, elapsed },
});

function App() {
    // zmiana języka w opcjach rysuje od nowa całą aplikację
    useSettings();
    // "splash" (kliknij, aby wejść: odblokowuje dźwięk) → "menu" → "game"
    const [screen, setScreen] = useState("splash");
    // ustawienia rozgrywki z panelu tworzenia gry: { teams, bots, eras, botLevel, turnTime, quick, crafting, shady, eureka, shuffle, groups }
    // albo { tutorial: true }: stały stół i przewodnik krok po kroku; w sieci jeszcze { online }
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
    const replay = () => {
        if (!isOnline) {
            setGameNumber((n) => n + 1);
            return;
        }
        closeGame();
        setStartView("online");
        setScreen("menu");
    };
    const exit = () => {
        if (isOnline) exitGame();
        setStartView("main");
        setScreen("menu");
    };

    if (screen === "splash") {
        return <SplashScreen title="Legendarni Wynalazcy" onEnter={() => setScreen("menu")} />;
    }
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

export default App;
