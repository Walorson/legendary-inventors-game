import { memo } from "react";
import "./GameBackdrop.css";
import { useSettings } from "../settings";

// Ile drobinek żaru przy danej jakości grafiki
const EMBERS = { low: 0, high: 18 };

/* Tło gry pod panelami: rozmyte, wolno obracające się koła zębate z żarzącymi się
   krawędziami, rozgrzane nity i rury, unoszący się żar.
   Osobno EntranceFire: na początku gry od dołu buchają płomienie, z których wychodzą panele. */

// [lewo %, góra %, rozmiar vmin, czas obrotu s, kierunek, rozmycie px]
const GEARS = [
  [-6, -10, 46, 70, 1, 3],
  [30, -14, 22, 40, -1, 4],
  [84, -8, 34, 55, -1, 3],
  [94, 32, 24, 36, 1, 5],
  [-4, 58, 30, 48, -1, 4],
  [60, 70, 40, 80, 1, 5],
  [40, 38, 16, 30, 1, 6],
];

// rozgrzane punkty: nity / zawory / końce rur [lewo %, góra %, rozmiar px]
const HOT_SPOTS = [
  [12, 22, 60],
  [47, 8, 40],
  [78, 46, 70],
  [22, 78, 50],
  [88, 84, 46],
  [56, 52, 34],
];

// Obraz pod całym tłem, także na ekranie końcowym (style w Game.css)
export const GameScene = () => <div className="game-scene" aria-hidden="true" />;

export default memo(function GameBackdrop() {
  const { graphics } = useSettings();
  return (
    <div className="game-backdrop" aria-hidden="true">
      {GEARS.map(([left, top, size, period, dir, blur], i) => (
        <span
          key={i}
          className="game-backdrop__gear"
          style={{
            left: `${left}%`,
            top: `${top}%`,
            "--size": `${size}vmin`,
            "--period": `${period}s`,
            "--dir": dir === 1 ? "normal" : "reverse",
            "--blur": `${blur}px`,
            "--glow-delay": `${i * -0.9}s`,
          }}
        />
      ))}

      {HOT_SPOTS.map(([left, top, size], i) => (
        <span
          key={i}
          className="game-backdrop__hot"
          style={{ left: `${left}%`, top: `${top}%`, "--size": `${size}px`, "--i": i }}
        />
      ))}

      {/* żar unoszący się z dołu */}
      {Array.from({ length: EMBERS[graphics] }, (_, i) => (
        <span
          key={i}
          className="game-backdrop__ember"
          style={{ left: `${(i * 37) % 100}%`, "--i": i, "--drift": `${((i * 13) % 9) - 4}vw` }}
        />
      ))}

    </div>
  );
});

// Płomienie nad panelami na wejście do gry; same opadają i gasną
export function EntranceFire() {
  return (
    <div className="game-backdrop__fire" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => (
        <span key={i} style={{ "--i": i, left: `${i * 6.6 - 3}%` }} />
      ))}
    </div>
  );
}
