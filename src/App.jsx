import { useState } from "react";
import "./App.css";
import MainMenu from "./components/MainMenu";
import Game from "./components/Game";
import InventionCard from "./components/InventionCard";
import Invention from "./model/Invention";

function App() {

    const [screen, setScreen] = useState("menu");

    if (screen === "game") return <Game />;
    return <MainMenu onPlay={() => setScreen("game")} />;

}

export default App;
