import { useState } from "react";
import "./App.css";
import MainMenu from "./components/MainMenu";
import SplashScreen from "./components/SplashScreen";
import Game from "./components/Game";
import InventionCard from "./components/InventionCard";
import Invention from "./model/Invention";

function App() {

    // "splash" (kliknij, aby wejść: odblokowuje dźwięk) → "menu" → "game"
    const [screen, setScreen] = useState("splash");

    if (screen === "splash") {
        return <SplashScreen title="Legendarni Wynalazcy" onEnter={() => setScreen("menu")} />;
    }
    if (screen === "game") return <Game />;
    return <MainMenu onPlay={() => setScreen("game")} />;

}

export default App;
