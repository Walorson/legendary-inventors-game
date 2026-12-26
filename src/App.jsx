import { useState } from "react";
import "./App.css";
import MainMenu from "./components/MainMenu";
import SplashScreen from "./components/SplashScreen";
import Game from "./components/Game";
import { useSettings } from "./settings";
import InventionCard from "./components/InventionCard";
import Invention from "./model/Invention";
import { TUTORIAL, TUTORIAL_SETUP } from "./components/tutorialSteps";

function App() {
    // zmiana języka w opcjach rysuje od nowa całą aplikację
    useSettings();
    // "splash" (kliknij, aby wejść: odblokowuje dźwięk) → "menu" → "game"
    const [screen, setScreen] = useState("splash");
    // ustawienia rozgrywki z panelu tworzenia gry: { teams, bots, eras, botLevel, turnTime, enlightened, questCounts }
    // albo { tutorial: true }: stały stół i przewodnik krok po kroku
    const [setup, setSetup] = useState(null);

    // numer rozgrywki: "Zagraj ponownie" zaczyna nową grę od zera
    const [gameNumber, setGameNumber] = useState(0);

    const startGame = (chosen) => {
        setSetup(chosen);
        setScreen("game");
    };

    if (screen === "splash") {
        return <SplashScreen title="Legendarni Wynalazcy" onEnter={() => setScreen("menu")} />;
    }
    if (screen === "game") {
        return (
            <Game
                key={gameNumber}
                {...(setup.tutorial ? { ...TUTORIAL_SETUP, tutorial: TUTORIAL } : setup)}
                onReplay={() => setGameNumber((n) => n + 1)}
                onExit={() => setScreen("menu")}
            />
        );
    }
    return <MainMenu onPlay={startGame} />;
}

export default App;
