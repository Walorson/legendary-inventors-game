import { useState } from "react";
import SplashScreen from "./components/SplashScreen";
import { useSettings } from "./settings";

// Menu i cała gra pobierają się w tle, gdy na ekranie jest już "Kliknij, aby wejść"
const rest = import("./components/Play");

export default function App() {
  // zmiana języka w opcjach rysuje od nowa całą aplikację
  useSettings();
  const [Play, setPlay] = useState(null);

  // kliknięcie na starcie odblokowuje też dźwięk; gdy reszty nie da się pobrać
  // (np. wyszła właśnie nowa wersja gry), strona wczytuje się od nowa
  const enter = () =>
    rest.then((module) => setPlay(() => module.default), () => window.location.reload());
  return Play ? <Play /> : <SplashScreen title="Legendarni Wynalazcy" onEnter={enter} />;
}
