import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import InventionCard from "./InventionCard";
import ItemToken from "./ItemToken";
import PatentCard from "./PatentCard";
import PointsToken from "./PointsToken";
import upgradeIcon from "../assets/items/upgrade.svg";
import "./GameEffects.css";
import { particleFactor } from "../settings";

/* Efekty na całym ekranie, nad grą. Każdy efekt to obiekt { id, type, ... };
   po zakończeniu animacji wywołuje onDone(effect), a Game usuwa go z listy. */

const random = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Kończy efekt po `duration` ms
function useFinish(duration, onDone) {
  const finish = useEffectEvent(onDone);
  useEffect(() => {
    const timer = setTimeout(finish, prefersReducedMotion() ? 300 : duration);
    return () => clearTimeout(timer);
  }, [duration]);
}

// Obszar efektu: płytka, ale nie mniejszy niż `min` px (płytki w panelu bywają małe),
// wyśrodkowany na płytce
function expand(rect, min = 240) {
  const width = Math.max(rect.width, min);
  const height = Math.max(rect.height, min);
  return {
    left: rect.left + rect.width / 2 - width / 2,
    top: rect.top + rect.height / 2 - height / 2,
    width,
    height,
  };
}

// Pozycja i rozmiar elementu na ekranie (z getBoundingClientRect) jako styl
const boxStyle = (rect) => ({
  left: rect.left,
  top: rect.top,
  width: rect.width,
  height: rect.height,
});

/* ---------- Ulepszenie: wynalazca się czegoś nauczył ---------- */

// "Mądre" cząstki: symbole z dziedziny ulepszonej statystyki
const GLYPHS = {
  electricity: ["⚡", "Ω", "∿", "V", "±", "⚡"],
  chemistry: ["⚗", "⚛", "H₂O", "O₂", "CO₂", "Fe"],
  mechanics: ["⚙", "⚙", "F=ma", "↻", "τ", "μ"],
  math: ["π", "∑", "√", "∞", "∫", "Δ", "x²"],
};
const SPARKS = ["✦", "✧", "✦", "·"];

const makeKnowledge = (statKey) =>
  Array.from({ length: Math.round(22 * particleFactor()) }, (_, i) => {
    const isSpark = i % 3 === 2;
    const angle = random(0, Math.PI * 2);
    const distance = random(40, 75);
    return {
      id: i,
      text: isSpark ? pick(SPARKS) : pick(GLYPHS[statKey] ?? GLYPHS.math),
      spark: isSpark,
      // start: blisko środka karty; lot na zewnątrz i w górę
      x: 50 + Math.cos(angle) * random(10, 30),
      y: 55 + Math.sin(angle) * random(10, 30),
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance - random(30, 60),
      rotate: random(-80, 80),
      size: isSpark ? random(0.6, 1) : random(0.8, 1.5),
      delay: random(0.25, 0.9),
    };
  });

function UpgradeFx({ effect, onDone }) {
  const { statRect, from, item, color, statKey } = effect;
  const tileRect = expand(effect.tileRect);
  const [particles] = useState(() => makeKnowledge(statKey));
  useFinish(2300, () => onDone(effect));

  // środek statystyki i miejsce upuszczenia, względem płytki
  const stat = {
    x: statRect.left + statRect.width / 2 - tileRect.left,
    y: statRect.top + statRect.height / 2 - tileRect.top,
  };
  const start = { x: from.x - tileRect.left, y: from.y - tileRect.top };

  return (
    <div className="fx-upgrade" style={{ ...boxStyle(tileRect), "--player": color }}>
      <span className="fx-upgrade__flash" />
      <span className="fx-upgrade__halo" />
      <span className="fx-upgrade__bulb">💡</span>

      {particles.map((p) => (
        <span
          key={p.id}
          className={`fx-upgrade__glyph ${p.spark ? "fx-upgrade__glyph--spark" : ""}`}
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            "--dx": `${p.dx}cqmin`,
            "--dy": `${p.dy}cqmin`,
            "--rot": `${p.rotate}deg`,
            "--size": p.size,
            "--delay": `${p.delay}s`,
          }}
        >
          {p.text}
        </span>
      ))}

      {/* żeton wpada w statystykę i zostaje w niej zapieczętowany */}
      <span
        className="fx-upgrade__token"
        style={{
          "--x0": `${start.x}px`,
          "--y0": `${start.y}px`,
          "--x1": `${stat.x}px`,
          "--y1": `${stat.y}px`,
        }}
      >
        <ItemToken item={item} as="span" />
      </span>
      <span className="fx-upgrade__seal" style={{ left: stat.x, top: stat.y }}>
        <img src={item.flipped ? upgradeIcon : item.icon} alt="" draggable={false} />
      </span>
      <span className="fx-upgrade__ring" style={{ left: stat.x, top: stat.y }} />
    </div>
  );
}

/* ---------- Kawa: rozlewa się i budzi wynalazców ---------- */

const makeDrops = () =>
  Array.from({ length: Math.round(16 * particleFactor()) }, (_, i) => {
    const angle = (i / 16) * Math.PI * 2 + random(-0.2, 0.2);
    const distance = random(26, 52);
    return {
      id: i,
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance * 0.7 - random(4, 18),
      size: random(5, 13),
      delay: random(0.42, 0.55),
    };
  });

// Plama kawy na jednej płytce: kałuża, odbłysk, krople, para.
// stagger: o ile później niż pierwsza (kawa dolatuje po kolei)
function CoffeeSplash({ rect, stagger }) {
  const [drops] = useState(makeDrops);
  return (
    <div className="fx-coffee" style={{ ...boxStyle(expand(rect, 200)), "--stagger": `${stagger}s` }}>
      <span className="fx-coffee__puddle" />
      <span className="fx-coffee__shine" />
      {drops.map((drop) => (
        <span
          key={drop.id}
          className="fx-coffee__drop"
          style={{
            "--dx": `${drop.dx}cqmin`,
            "--dy": `${drop.dy}cqmin`,
            "--size": `${drop.size}px`,
            "--delay": `${drop.delay + stagger}s`,
          }}
        />
      ))}
      {[0, 1, 2].map((i) => (
        <span key={i} className="fx-coffee__steam" style={{ "--i": i }} />
      ))}
    </div>
  );
}

// effect: { from: punkt upuszczenia, item, targets: [rect płytki każdego śpiącego] }
// Filiżanka przechyla się w miejscu upuszczenia, a kawa chlusta łukiem na każdego śpiącego.
function CoffeeFx({ effect, onDone }) {
  const { from, item } = effect;
  const targets = effect.targets?.length ? effect.targets : [effect.tileRect].filter(Boolean);
  const STAGGER = 0.14;
  useFinish(2600 + targets.length * STAGGER * 1000, () => onDone(effect));

  const cupBox = { left: from.x - 120, top: from.y - 120, width: 240, height: 240 };

  return (
    <>
      <div className="fx-coffee" style={boxStyle(cupBox)}>
        <span className="fx-coffee__cup" style={{ left: 120, top: 120 }}>
          <img src={item.icon} alt="" draggable={false} />
        </span>
        <span className="fx-coffee__stream" style={{ left: 120, top: 120 }} />
      </div>
      {/* chluśnięcia kawy lecące z filiżanki na każdą śpiącą płytkę */}
      {targets.map((rect, i) => (
        <span
          key={`blob-${i}`}
          className="fx-coffee__blob"
          style={{
            "--x0": `${from.x}px`,
            "--y0": `${from.y - 40}px`,
            "--x1": `${rect.left + rect.width / 2}px`,
            "--y1": `${rect.top + rect.height / 2}px`,
            "--stagger": `${i * STAGGER}s`,
          }}
        />
      ))}
      {targets.map((rect, i) => (
        <CoffeeSplash key={`splash-${i}`} rect={rect} stagger={i * STAGGER} />
      ))}
    </>
  );
}

/* ---------- Zużyty element: mięty jak kartka i wyrzucany do odrzuconych ---------- */

const POINTS = 20;
const SPARE = 24; // o ile % kontur całej kartki jest większy, żeby nie ucinał znaczków przy brzegu

// Kontur kartki: koło (żeton) albo prostokąt (karta), jako punkty w %
function outline(shape) {
  // wielokrotność 4, żeby kontur karty trafiał w jej rogi
  const count = Math.max(8, Math.round((POINTS * particleFactor()) / 4) * 4);
  return Array.from({ length: count }, (_, i) => {
    const t = i / count;
    if (shape === "circle") {
      const angle = t * Math.PI * 2;
      return [50 + Math.cos(angle) * 50, 50 + Math.sin(angle) * 50];
    }
    // obwód prostokąta: 4 boki po równo
    const side = Math.floor(t * 4);
    const along = (t * 4 - side) * 100;
    return [
      [along, 0],
      [100, along],
      [100 - along, 100],
      [0, 100 - along],
    ][side];
  });
}

// Pognieciony kontur: punkty zsuwają się nierówno do środka
const crumple = (points, strength) =>
  points.map(([x, y], i) => {
    // co drugi punkt mocniej do środka: ostre, papierowe załamania
    const pull = i % 2 ? random(strength * 0.8, strength) : random(strength * 0.1, strength * 0.45);
    return [x + (50 - x) * pull + random(-4, 4), y + (50 - y) * pull + random(-4, 4)];
  });

// Kontur odsunięty na zewnątrz: niezgnieciona kartka widoczna w całości
const grow = (points, by) =>
  points.map(([x, y]) => [x + ((x - 50) / 50) * by, y + ((y - 50) / 50) * by]);

const toPolygon = (points) =>
  `polygon(${points.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(", ")})`;

function CrumpleFx({ effect, onDone }) {
  const { entry, delay = 0 } = effect;
  const outerRef = useRef(null);
  const paperRef = useRef(null);
  const creasesRef = useRef(null);
  const finish = useEffectEvent(() => onDone(effect));
  const isCard = entry.kind === "invention";

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const reduced = prefersReducedMotion();
    const DURATION = reduced ? 1 : 1750;

    const target = document.querySelector(".game-discard__slot")?.getBoundingClientRect();
    const size = outer.getBoundingClientRect();
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const tx = target ? target.left + target.width / 2 : cx;
    const ty = target ? target.top + target.height / 2 : window.innerHeight;
    const endScale = target ? (target.width / Math.max(size.width, size.height)) * 1.1 : 0.2;
    const at = (x, y, scale, rotate) =>
      `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale}) rotate(${rotate}deg)`;

    const flight = outer.animate(
      [
        { offset: 0, transform: at(cx, cy, 0.4, 0), opacity: 0 },
        { offset: 0.12, transform: at(cx, cy, 1.08, 0), opacity: 1, easing: "ease-out" },
        { offset: 0.2, transform: at(cx, cy, 1, 0) },
        { offset: 0.3, transform: at(cx, cy, 1, 0) },
        { offset: 0.4, transform: at(cx - 6, cy + 4, 0.86, -11) },
        { offset: 0.5, transform: at(cx + 6, cy - 2, 0.72, 15) },
        { offset: 0.6, transform: at(cx, cy, 0.56, -7) },
        // zamach przed rzutem
        { offset: 0.66, transform: at(cx, cy - 30, 0.6, -25), easing: "cubic-bezier(0.4, 0, 0.6, 1)" },
        { offset: 0.83, transform: at((cx + tx) / 2, Math.min(cy, ty) - 140, 0.38, 200) },
        { offset: 1, transform: at(tx, ty, endScale, 400), opacity: 0.9 },
      ],
      { duration: DURATION, delay, fill: "both" }
    );

    const flat = outline(isCard ? "rect" : "circle");
    const whole = grow(flat, SPARE);
    const crushed = crumple(flat, 0.4);
    const ball = crumple(flat, 0.62);
    paperRef.current.animate(
      [
        { offset: 0, clipPath: toPolygon(whole) },
        { offset: 0.3, clipPath: toPolygon(whole) },
        { offset: 0.45, clipPath: toPolygon(crushed) },
        { offset: 0.6, clipPath: toPolygon(ball) },
        { offset: 1, clipPath: toPolygon(ball) },
      ],
      { duration: DURATION, delay, fill: "both" }
    );
    creasesRef.current.animate(
      [
        { offset: 0, opacity: 0 },
        { offset: 0.3, opacity: 0 },
        { offset: 0.6, opacity: 1 },
        { offset: 1, opacity: 1 },
      ],
      { duration: DURATION, delay, fill: "both" }
    );

    flight.onfinish = finish;
    return () => flight.cancel();
  }, [delay, isCard]);

  return (
    <div className={`fx-crumple ${isCard ? "fx-crumple--card" : ""}`} ref={outerRef}>
      <div className="fx-crumple__paper" ref={paperRef}>
        {isCard ? (
          <span className="fx-crumple__card">
            <InventionCard invention={entry.invention} />
          </span>
        ) : (
          <span className="fx-crumple__token">
            <ItemToken item={entry.item} as="span" />
          </span>
        )}
        <span className="fx-crumple__creases" ref={creasesRef} />
      </div>
    </div>
  );
}

/* ---------- Zdobyta nagroda leci do ekwipunku ---------- */

// effect: { reward: { type: "item", item } | { type: "invention", invention },
//           target: selektor miejsca w ekwipunku, color, index, delay }
function LootFx({ effect, onDone }) {
  const { reward, target, color, index = 0, delay = 0 } = effect;
  const outerRef = useRef(null);
  const burstRef = useRef(null);
  const finish = useEffectEvent(() => onDone(effect));

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const burst = burstRef.current;
    const DURATION = prefersReducedMotion() ? 1 : 1350;

    const goal = document.querySelector(target)?.getBoundingClientRect();
    const size = outer.getBoundingClientRect();
    // nagrody startują obok siebie na środku ekranu
    const cx = window.innerWidth / 2 + (index - 0.5) * 170;
    const cy = window.innerHeight / 2;
    const tx = goal ? goal.left + goal.width / 2 : cx;
    const ty = goal ? goal.top + goal.height / 2 : cy;
    const endScale = goal ? Math.min(goal.height / size.height, 0.4) : 0.3;
    const at = (x, y, scale, rotate = 0) =>
      `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale}) rotate(${rotate}deg)`;

    const flight = outer.animate(
      [
        { offset: 0, transform: at(cx, cy + 30, 0.3), opacity: 0 },
        { offset: 0.16, transform: at(cx, cy, 1.15, -4), opacity: 1, easing: "ease-out" },
        { offset: 0.28, transform: at(cx, cy, 1, 0) },
        { offset: 0.42, transform: at(cx, cy - 8, 1, 0), easing: "cubic-bezier(0.5, 0, 0.7, 0.4)" },
        { offset: 0.75, transform: at((cx + tx) / 2, Math.min(cy, ty) - 90, 0.65, 8) },
        { offset: 1, transform: at(tx, ty, endScale, 0), opacity: 0.85 },
      ],
      { duration: DURATION, delay, fill: "both" }
    );

    // błysk i iskry tam, gdzie nagroda wpada do ekwipunku
    burst.style.left = `${tx}px`;
    burst.style.top = `${ty}px`;
    const landing = burst.animate(
      [
        { opacity: 0, transform: "translate(-50%, -50%) scale(0.2)" },
        { opacity: 1, transform: "translate(-50%, -50%) scale(1)", offset: 0.3 },
        { opacity: 0, transform: "translate(-50%, -50%) scale(1.7)" },
      ],
      { duration: prefersReducedMotion() ? 1 : 650, delay: delay + DURATION * 0.95, fill: "both" }
    );

    landing.onfinish = finish;
    return () => {
      flight.cancel();
      landing.cancel();
    };
  }, [delay, index, target]);

  return (
    <>
      <div className="fx-loot" ref={outerRef} style={{ "--player": color }}>
        <span className="fx-loot__glow" />
        {reward.type === "invention" && (
          <span className="fx-loot__patent">
            <PatentCard invention={reward.invention} />
          </span>
        )}
        {reward.type === "points" && (
          <span className="fx-loot__points">
            <PointsToken points={reward.points} />
          </span>
        )}
        {reward.type === "item" && (
          <span className="fx-loot__token">
            <ItemToken item={reward.item} as="span" />
          </span>
        )}
      </div>
      <span className="fx-loot__burst" ref={burstRef} style={{ "--player": color }} />
    </>
  );
}

/* ---------- Tura odpoczynku ---------- */

// Gracz budzi swoich wynalazców kosztem całej tury.
// reason: "all" (wszyscy spali, tura przepada sama) albo "voluntary" (gracz tak wybrał)
export function RestBanner({ player, reason = "all" }) {
  return (
    <div className="fx-rest" role="status" style={{ "--player": player.color }}>
      <span className="fx-rest__sky" aria-hidden="true">
        <span className="fx-rest__moon" />
        <span className="fx-rest__sun" />
      </span>
      <span className="fx-rest__text">
        <span>
          <strong>{player.name}</strong> {reason === "all" ? "odpoczywa" : "budzi naukowców"}
        </span>
        <span className="fx-rest__sub">
          {reason === "all"
            ? "Wszyscy naukowcy śpią, więc ta tura mija na ich budzeniu"
            : "Poświęca tę turę, żeby obudzić śpiących naukowców"}
        </span>
      </span>
    </div>
  );
}

const EFFECTS = { upgrade: UpgradeFx, coffee: CoffeeFx, crumple: CrumpleFx, loot: LootFx };

export default function GameEffects({ effects, onDone }) {
  return (
    <div className="fx-layer" data-overlay aria-hidden="true">
      {effects.map((effect) => {
        const Effect = EFFECTS[effect.type];
        return Effect ? <Effect key={effect.id} effect={effect} onDone={onDone} /> : null;
      })}
    </div>
  );
}
