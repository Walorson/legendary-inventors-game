import { useState } from "react";
import "./Jumpscare.css";

// Pula twarzy: każdy obraz z assets/jumpscare/ bierze udział w losowaniu
const FACES = Object.values(
  import.meta.glob("../assets/jumpscare/*.webp", { eager: true, import: "default" })
);

// Losowa twarz wyskakująca na ekran po kliknięciu ekranu startowego, na koniec glitch i "ERROR".
// Jest w drzewie od początku (niewidoczna), żeby obraz był wczytany, zanim ma wyskoczyć.
// Całość trwa `duration` ms; w jakim momencie co się dzieje, mówią procenty w Jumpscare.css.
export default function Jumpscare({ playing, duration }) {
  const [face] = useState(() => FACES[Math.floor(Math.random() * FACES.length)]);

  return (
    <div
      className={`jumpscare ${playing ? "jumpscare--playing" : ""}`}
      style={{ "--face": `url(${face})`, "--scare": `${duration}ms` }}
      aria-hidden="true"
    >
      <div className="jumpscare__leap">
        <span className="jumpscare__face" />
        {/* rozjechane kanały koloru i poszarpane paski obrazu */}
        <div className="jumpscare__glitch">
          <span className="jumpscare__face jumpscare__face--red" />
          <span className="jumpscare__face jumpscare__face--cyan" />
          <span className="jumpscare__face jumpscare__face--slice" />
          <span className="jumpscare__face jumpscare__face--slice jumpscare__face--slice-2" />
        </div>
      </div>
      <span className="jumpscare__lines" />
      <span className="jumpscare__error">
        <span>ERROR</span>
      </span>
    </div>
  );
}
