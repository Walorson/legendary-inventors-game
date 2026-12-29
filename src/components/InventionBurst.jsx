import { useEffect, useId, useRef, useState } from "react";
import FitBox from "./FitBox";
import InventionCard from "./InventionCard";
import InventorCard from "./InventorCard";
import LeonardoBadge from "./LeonardoBadge";
import { inventionTitle, toStatObject } from "./gameLogic";
import { FEMALE_INVENTORS } from "../data/teams";
import "./InventionBurst.css";
import { getSettings, particleFactor } from "../settings";
import { SOUNDS, playEffect, playVoice } from "../sounds";
import { inventorName, t, tx } from "../i18n";
import { reducedMotion } from "../utilities/reducedMotion";

// Czasy (ms); muszą się zgadzać z animacjami w InventionBurst.css
const INFLATE = 1700; // pojawienie się + nadymanie
const EXPLODE = 1150; // wybuch, odłamki i błysk
const REVEAL_AT = 500; // po ilu ms od wybuchu pokazuje się, kto wynalazł
const REVEAL = 3600; // jak długo widać wynalazcę, zanim otworzy się okno nagród

// Skąd i jak nadlatuje Leonardo (burst-leonardo-* w InventionBurst.css). Losowo, ale nigdy
// dwa razy z rzędu tak samo
const FLIGHTS = ["loop", "swoop", "rocket", "parachute", "depth", "zigzag", "spiral"];
let lastFlight = null;
const drawFlight = () => {
  const others = FLIGHTS.filter((name) => name !== lastFlight);
  lastFlight = others[Math.floor(Math.random() * others.length)];
  return lastFlight;
};

const COLS = 5;
const ROWS = 3;
const SPARKS = 44;
const CRACKS = 8; // pęknięcia na karcie podczas nadymania
const EMBERS = 34; // żarzące się okruchy spadające po wybuchu
const SMOKE = 9; // kłęby dymu

const random = (min, max) => min + Math.random() * (max - min);

// Pęknięcia: łamane od środka karty na zewnątrz (współrzędne w % karty)
function makeCracks() {
  return Array.from({ length: CRACKS }, (_, i) => {
    const angle = (i / CRACKS) * Math.PI * 2 + random(-0.3, 0.3);
    let x = 50;
    let y = 50;
    const points = [[x, y]];
    const steps = 4 + Math.floor(Math.random() * 3);
    for (let s = 0; s < steps; s++) {
      const a = angle + random(-0.5, 0.5);
      const length = random(6, 13);
      x += Math.cos(a) * length;
      y += Math.sin(a) * length * 0.75;
      points.push([x, y]);
    }
    return {
      points: points.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" "),
      // pękają po kolei, coraz szybciej przed wybuchem
      delay: `${400 + (i / CRACKS) * 900 + random(0, 120)}ms`,
    };
  });
}

// Okruchy: wylatują łukiem w górę i na boki, potem opadają (grawitacja)
function makeEmbers() {
  return Array.from({ length: Math.round(EMBERS * particleFactor()) }, () => {
    const angle = random(-Math.PI, 0) + random(-0.4, 0.4);
    const speed = random(18, 42);
    return {
      x: `${Math.cos(angle) * speed}vw`,
      up: `${Math.sin(angle) * speed * 0.8}vh`,
      fall: `${random(25, 55)}vh`,
      size: `${random(3, 7)}px`,
      spin: `${random(-720, 720)}deg`,
      delay: `${random(0, 120)}ms`,
      duration: `${random(1000, 1400)}ms`,
    };
  });
}

// Kłęby dymu rozchodzące się z miejsca wybuchu
function makeSmoke() {
  return Array.from({ length: Math.round(SMOKE * particleFactor()) || 3 }, (_, i) => {
    const angle = (i / SMOKE) * Math.PI * 2 + random(-0.3, 0.3);
    const distance = random(10, 22);
    return {
      x: `${Math.cos(angle) * distance}vmax`,
      y: `${Math.sin(angle) * distance * 0.7}vmax`,
      size: `${random(18, 32)}vmin`,
      delay: `${random(40, 160)}ms`,
    };
  });
}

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
// player: kto położył ostatni klocek (dostaje znacznik Leonarda);
// inventor: jego wynalazca, który to zrobił (albo null, gdy dokończył to żeton)
export default function InventionBurst({ invention, slots, colors, player, inventor, onDone }) {
  const [phase, setPhase] = useState("inflate"); // "inflate" | "explode"
  const [revealed, setRevealed] = useState(false);
  const filterId = `burst-warp-${useId().replace(/:/g, "")}`;
  const turbulenceRef = useRef(null);
  const displaceRef = useRef(null);
  const warp = getSettings().graphics !== "low";
  const [shards] = useState(makeShards);
  const [sparks] = useState(() => makeSparks(colors));
  const [cracks] = useState(makeCracks);
  const [embers] = useState(makeEmbers);
  const [smoke] = useState(makeSmoke);
  const [flight] = useState(drawFlight);

  useEffect(() => {
    const reduced = reducedMotion();
    const reveal = () => {
      setRevealed(true);
      if (inventor) playVoice(inventor.name);
    };
    if (reduced) {
      playEffect(SOUNDS.inventionFinish);
      const timers = [setTimeout(reveal, 300), setTimeout(onDone, 300 + REVEAL)];
      return () => timers.forEach(clearTimeout);
    }
    const timers = [
      // dźwięk tak, żeby jego najgłośniejsze uderzenie trafiło w chwilę wybuchu
      setTimeout(
        () => playEffect(SOUNDS.inventionFinish),
        Math.max(0, INFLATE - SOUNDS.inventionFinish.peak * 1000)
      ),
      setTimeout(() => setPhase("explode"), INFLATE),
      setTimeout(reveal, INFLATE + REVEAL_AT),
      setTimeout(onDone, INFLATE + Math.max(EXPLODE, REVEAL_AT + REVEAL)),
    ];
    return () => timers.forEach(clearTimeout);
    // inventor/onDone są stałe przez cały wybuch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Falowanie karty: szum przesuwa się i coraz mocniej wykrzywia kartę w różne strony
  useEffect(() => {
    if (!warp || phase !== "inflate") return;
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = (now - start) / 1000;
      const p = Math.min(1, (now - start) / INFLATE);
      const wobble = Math.sin(t * 9) * 0.5 + 0.5;
      turbulenceRef.current?.setAttribute(
        "baseFrequency",
        `${(0.006 + 0.004 * Math.sin(t * 5)).toFixed(4)} ${(0.009 + 0.005 * Math.cos(t * 7)).toFixed(4)}`
      );
      displaceRef.current?.setAttribute("scale", (4 + p * p * (38 + wobble * 22)).toFixed(1));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, warp]);

  const female = inventor && FEMALE_INVENTORS.has(inventor.name);
  const shownInventor = inventor && {
    ...inventor.model,
    stats: toStatObject(inventor.stats),
  };

  const card = <InventionCard invention={invention} slots={slots} />;

  return (
    <div
      className={`burst burst--${phase}`}
      data-overlay
      role="status"
      aria-label={t("Wynalazek ukończony")}
    >
      {/* filtr wykrzywiający kartę przy nadymaniu (tylko wysoka grafika) */}
      {warp && (
        <svg className="burst__filters" aria-hidden="true">
          <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence ref={turbulenceRef} type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="2" seed="7" />
            <feDisplacementMap ref={displaceRef} in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}

      {/* promienie światła za kartą, coraz jaśniejsze przed wybuchem */}
      <span className="burst__rays" aria-hidden="true" />

      <div className="burst__stage">
        <div className="burst__frame">
          <FitBox>
            <span className="burst__card">
              <span
                className="burst__whole"
                style={warp ? { "--warp": `url(#${filterId})` } : undefined}
              >
                {card}
                {/* rozżarzone pęknięcia rozchodzą się po karcie */}
                <svg className="burst__cracks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  {cracks.map((crack, i) => (
                    <polyline
                      key={i}
                      points={crack.points}
                      pathLength="100"
                      style={{ "--delay": crack.delay }}
                    />
                  ))}
                </svg>
              </span>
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
          <span className="burst__shockwave burst__shockwave--late" aria-hidden="true" />
          <span className="burst__smoke" aria-hidden="true">
            {smoke.map((puff, i) => (
              <span
                key={i}
                style={{ "--x": puff.x, "--y": puff.y, "--size": puff.size, "--delay": puff.delay }}
              />
            ))}
          </span>
          <span className="burst__embers" aria-hidden="true">
            {embers.map((ember, i) => (
              <span
                key={i}
                style={{
                  "--x": ember.x,
                  "--up": ember.up,
                  "--fall": ember.fall,
                  "--size": ember.size,
                  "--spin": ember.spin,
                  "--delay": ember.delay,
                  "--duration": ember.duration,
                }}
              >
                <span />
              </span>
            ))}
          </span>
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

      {/* kto wynalazł: gracz, jego wynalazca i znacznik Leonarda */}
      {revealed && player && (
        <div className="burst__reveal" style={{ "--player": player.color }}>
          <p className="burst__invented">{t("Wynalazek ukończony")}</p>
          <p className="burst__title">{inventionTitle(invention)}</p>
          {shownInventor && (
            <div className="burst__inventor">
              <FitBox>
                <InventorCard inventor={shownInventor} team={inventor.team} />
              </FitBox>
            </div>
          )}
          <p className="burst__who">
            {inventor ? (
              <>
                <strong>{inventorName(inventor.name)}</strong>
                <span className="burst__for">
                  {tx(female ? "wynalazła {title} dla: {player}" : "wynalazł {title} dla: {player}", {
                    title: <b className="burst__what">{inventionTitle(invention)}</b>,
                    player: <span className="burst__player">{player.name}</span>,
                  })}
                </span>
              </>
            ) : (
              <>
                <strong className="burst__player">{player.name}</strong>
                <span className="burst__for">
                  {t("dołożył ostatnie klocki:")} <b className="burst__what">{inventionTitle(invention)}</b>
                </span>
              </>
            )}
          </p>
          <p className="burst__leonardo">
            <span className="burst__leonardo-landing">
              <span className="burst__leonardo-ring" aria-hidden="true" />
              <span className="burst__leonardo-ring burst__leonardo-ring--late" aria-hidden="true" />
              <span className="burst__leonardo-flight" style={{ "--flight": `burst-leonardo-${flight}` }}>
                <LeonardoBadge size={58} />
              </span>
            </span>
            <span className="burst__leonardo-text">
              {tx("{player} otrzymuje Leonarda da Vinci", { player: <b>{player.name}</b> })}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}