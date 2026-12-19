import { useState } from "react";
import "./App.css";
import MainMenu from "./components/MainMenu";
import Game from "./components/Game";
import InventionCard from "./components/InventionCard";
import Invention from "./model/Invention";

function App() {
  /*
    const [screen, setScreen] = useState("menu");

    if (screen === "game") return <Game />;
    return <MainMenu onPlay={() => setScreen("game")} />;
  */
  return (
   <>
      <InventionCard invention={new Invention()} />
      <InventionCard invention={new Invention("Boomerang")} />
      <InventionCard invention={new Invention("water-mill", 2, [4, 2, 1, 3])} />
   </>
  )
}

export default App;
