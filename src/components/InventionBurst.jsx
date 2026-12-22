import { useEffect, useState } from "react";
import FitBox from "./FitBox";
import InventionCard from "./InventionCard";
import "./InventionBurst.css";
import { particleFactor } from "../settings";
import { SOUNDS, playEffect } from "../sounds";

// Czasy (ms); muszą się zgadzać z animacjami w InventionBurst.css
const INFLATE = 1700; // pojawienie się + nadymanie
const EXPLODE = 1150; // wybuch, odłamki i błysk

const COLS = 5;
const ROWS = 3;
const SPARKS = 44;

// Kawałki karty: siatka z lekko przesuniętymi wierzchołkami,
// każda kratka przecięta po przekątnej na dwa trójkąty
function makeShards() {
  const jitter = (edge) => (edge ? 0 : (Math.random() - 0.5) * 14);
  const points = Array.from({ length: ROWS + 1 }, (_, r) =>
    Array.from({ length: COLS + 1 }, (_, c) => ({
      x: (c / COLS) * 100 + jitter(c === 0 || c === COLS),
      y: (r / ROWS) * 100 + jitter(r === 0 || r === ROWS),
    }))
  );

  const shards = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const a = points[r][c];
      const b = points[r][c + 1];
      const d = points[r + 1][c];
      const e = points[r + 1][c + 1];
      const triangles = Math.random() < 0.5 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]];

      for (const triangle of triangles) {
        const cx = triangle.reduce((sum, p) => sum + p.x, 0) / 3;
        const cy = triangle.reduce((sum, p) => sum + p.y, 0) / 3;
        // im dalej od środka, tym mocniej odlatuje
        const dx = cx - 50;
        const dy = cy - 50;
        const length = Math.hypot(dx, dy) || 1;
        const force = 0.7 + Math.random() * 0.7;
        shards.push({
          clip: `polygon(${triangle.map((p) => `${p.x}% ${p.y}%`).join(", ")})`,
          dx: `${(dx / length) * force * 60 + (Math.random() - 0.5) * 12}vw`,
          dy: `${(dy / length) * force * 55 + (Math.random() - 0.5) * 12}vh`,
          rot: `${(Math.random() - 0.5) * 540}deg`,
          delay: `${Math.random() * 60}ms`,
        });
      }
    }
  }
  return shards;
}

// Iskry w kolorach graczy, którzy brali udział
function makeSparks(colors) {
  return Array.from({ length: Math.round(SPARKS * particleFactor()) }, (_, i) => ({
    angle: `${(i / SPARKS) * 360 + Math.random() * 12}deg`,
    distance: `${30 + Math.random() * 45}vmax`,
    size: `${4 + Math.random() * 8}px`,
    color: colors[i % colors.length] ?? "#ffc879",
    delay: `${Math.random() * 120}ms`,
  }));
}

// Ukończony wynalazek nadyma się na środku ekranu i wybucha; potem onDone
export default function InventionBurst({ invention, slots, colors, onDone }) {
  const [phase, setPhase] = useState("inflate"); // "inflate" | "explode"
  const [shards] = useState(makeShards);
  const [sparks] = useState(() => makeSparks(colors));

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      playEffect(SOUNDS.inventionFinish);
      const timer = setTimeout(onDone, 400);
      return () => clearTimeout(timer);
    }
    const timers = [
      // dźwięk tak, żeby jego najgłośniejsze uderzenie trafiło w chwilę wybuchu
      setTimeout(
        () => playEffect(SOUNDS.inventionFinish),
        Math.max(0, INFLATE - SOUNDS.inventionFinish.peak * 1000)
      ),
      setTimeout(() => setPhase("explode"), INFLATE),
      setTimeout(onDone, INFLATE + EXPLODE),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onDone]);

  const card = <InventionCard invention={invention} slots={slots} />;

  return (
    <div
      className={`burst burst--${phase}`}
      data-overlay
      role="status"
      aria-label={`Wynalazek ukończony`}
    >
      <div className="burst__stage">
        <div className="burst__frame">
          <FitBox>
            <span className="burst__card">
              <span className="burst__whole">{card}</span>
              {phase === "explode" &&
                shards.map((shard, i) => (
                  <span
                    key={i}
                    className="burst__shard"
                    aria-hidden="true"
                    style={{
                      clipPath: shard.clip,
                      "--dx": shard.dx,
                      "--dy": shard.dy,
                      "--rot": shard.rot,
                      "--delay": shard.delay,
                    }}
                  >
                    {card}
                  </span>
                ))}
            </span>
          </FitBox>
        </div>
      </div>

      {phase === "explode" && (
        <>
          <span className="burst__shockwave" aria-hidden="true" />
          <span className="burst__sparks" aria-hidden="true">
            {sparks.map((spark, i) => (
              <span
                key={i}
                className="burst__spark"
                style={{
                  "--angle": spark.angle,
                  "--distance": spark.distance,
                  "--size": spark.size,
                  "--color": spark.color,
                  "--delay": spark.delay,
                }}
              />
            ))}
          </span>
          <span className="burst__flash" aria-hidden="true" />
        </>
      )}
    </div>
  );
}