import { useState } from "react";
import "./App.css";
import MainMenu from "./components/MainMenu";
import SplashScreen from "./components/SplashScreen";
import Game from "./components/Game";

function App() {

    // "splash" (kliknij, aby wejść: odblokowuje dźwięk) → "menu" → "game"
    const [screen, setScreen] = useState("splash");
    // ustawienia rozgrywki z panelu tworzenia gry: { teams, bots, eras, botLevel }
    const [setup, setSetup] = useState(null);

    const startGame = (chosen) => {
        setSetup(chosen);
        setScreen("game");
    };

    if (screen === "splash") {
        return <SplashScreen title="Legendarni Wynalazcy" onEnter={() => setScreen("menu")} />;
    }
    if (screen === "game") return <Game {...setup} />;
    return <MainMenu onPlay={startGame} />;

}

export default App;
