import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import InventionCard from "./InventionCard";
import ItemToken from "./ItemToken";
import { Mandala } from "./EnlightenedAura";
import MailBird from "./MailBird";
import PatentCard from "./PatentCard";
import PointsToken from "./PointsToken";
import upgradeIcon from "../assets/items/upgrade.svg";
import "./GameEffects.css";
import { particleFactor } from "../settings";
import { SOUNDS, playEffect } from "../sounds";
import { reducedMotion } from "../utilities/reducedMotion";
import { t } from "../i18n";

/* Efekty na całym ekranie, nad grą. Każdy efekt to obiekt { id, type, ... };
   po zakończeniu animacji wywołuje onDone(effect), a Game usuwa go z listy. */

const random = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Kończy efekt po `duration` ms
function useFinish(duration, onDone) {
  const finish = useEffectEvent(onDone);
  useEffect(() => {
    const timer = setTimeout(finish, reducedMotion() ? 300 : duration);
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

/* ---------- Nirwana: mandala rozkwita nad wynalazcą, a z niej wylatują płatki ---------- */

const makePetals = () => {
  const count = Math.round(18 * particleFactor());
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + random(-0.15, 0.15);
    const distance = random(70, 125);
    return {
      id: i,
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance - random(10, 35),
      rotate: random(-260, 260),
      size: random(5, 10),
      delay: random(0.35, 0.8),
    };
  });
};

// rect: płytka wynalazcy albo (bot) cały panel gracza, name: kto osiągnął Nirwanę
function NirvanaFx({ effect, onDone }) {
  const [petals] = useState(makePetals);
  useFinish(3400, () => onDone(effect));
  return (
    <div className="fx-nirvana" style={boxStyle(expand(effect.rect, 220))}>
      <span className="fx-nirvana__light" />
      {[0, 1, 2].map((i) => (
        <span className="fx-nirvana__wave" key={i} style={{ "--i": i }} />
      ))}
      <Mandala className="fx-nirvana__mandala" />
      {petals.map((petal) => (
        <span
          key={petal.id}
          className="fx-nirvana__petal"
          style={{
            "--dx": `${petal.dx}cqmin`,
            "--dy": `${petal.dy}cqmin`,
            "--rot": `${petal.rotate}deg`,
            "--size": `${petal.size}cqmin`,
            "--delay": `${petal.delay}s`,
          }}
        />
      ))}
      <p className="fx-nirvana__title">
        <strong>{t("Nirwana!")}</strong>
        {effect.name}
      </p>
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
    const reduced = reducedMotion();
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
    const DURATION = reducedMotion() ? 1 : 1350;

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
      { duration: reducedMotion() ? 1 : 650, delay: delay + DURATION * 0.95, fill: "both" }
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

/* ---------- Poczta gołębia ---------- */

const MAIL_TIME = 2300;
// Etapy lotu (części MAIL_TIME)
const TAKE = 0.2; // gołąb złapał przesyłkę
const LOOP = 0.38; // wchodzi w pętlę
const DIVE = 0.68; // po pętli nurkuje do ekwipunku
const CRASH = 0.84; // wpada do środka i znika w dymie
const HANG = 46; // o ile px niżej wisi przesyłka

const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => k * k * (3 - 2 * k);
const centerOf = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
const curve = (a, b, c, k) => ({
  x: mix(mix(a.x, b.x, k), mix(b.x, c.x, k), k),
  y: mix(mix(a.y, b.y, k), mix(b.y, c.y, k), k),
});

// Miejsce gołębia w chwili p (0-1): start, ciasna pętla w powietrzu i nurkowanie w cel.
// side: 1 = leci w prawo, -1 = w lewo
function mailPath(start, goal, side) {
  const { innerWidth: width, innerHeight: height } = window;
  const radius = Math.min(120, width / 6, height / 6);
  const inside = (value, margin, size) => Math.min(size - margin, Math.max(margin, value));
  const middle = {
    x: inside((start.x + goal.x) / 2, radius + 70, width),
    y: inside(Math.min(start.y, goal.y) - 40, radius + 70, height),
  };
  const loop = (k) => ({
    x: middle.x + side * radius * Math.sin(k * Math.PI * 2),
    y: middle.y + radius * Math.cos(k * Math.PI * 2),
  });
  const low = loop(0); // na dole pętli leci poziomo, więc tu się w nią wchodzi i z niej wychodzi
  const before = { x: low.x - side * 170, y: low.y };
  const after = { x: low.x + side * 150, y: low.y };

  return (p) => {
    const part = (from, to) => (p - from) / (to - from);
    if (p <= TAKE) return start;
    if (p <= LOOP) return curve(start, before, low, part(TAKE, LOOP) ** 1.5);
    if (p <= DIVE) return loop(part(LOOP, DIVE));
    if (p <= CRASH) return curve(low, after, goal, part(DIVE, CRASH) ** 1.6);
    return goal;
  };
}

// Dym i kurz w miejscu, gdzie gołąb wpadł do ekwipunku
const makeDust = () => ({
  smoke: Array.from({ length: Math.max(5, Math.round(12 * particleFactor())) }, (_, i) => {
    const angle = random(0, Math.PI * 2);
    const far = random(25, 95);
    return {
      "--x": `${Math.cos(angle) * far}px`,
      "--y": `${Math.sin(angle) * far * 0.6 - 25}px`,
      "--size": `${random(60, 120)}px`,
      "--late": `${i * 12}ms`,
    };
  }),
  dust: Array.from({ length: Math.round(26 * particleFactor()) }, () => {
    const angle = random(-Math.PI, 0);
    const far = random(60, 170);
    return {
      "--x": `${Math.cos(angle) * far}px`,
      "--up": `${Math.sin(angle) * far}px`,
      "--size": `${random(4, 10)}px`,
      "--late": `${random(0, 60)}ms`,
    };
  }),
});

// Gołąb z ikonki łapie przesyłkę, robi szybką pętlę i z impetem wpada do ekwipunku.
// effect: { reward, color, from: skąd przesyłka, perches: skąd gołąb (pierwszy widoczny),
//           panel: czyj panel drży od uderzenia, target: gdzie wpada }; onLand: przesyłka już leży
function MailFx({ effect, onDone, onLand }) {
  const { reward, color, from, perches, panel, target } = effect;
  const [{ smoke, dust }] = useState(makeDust);
  const birdRef = useRef(null);
  const echoRef = useRef(null);
  const giftRef = useRef(null);
  const crashRef = useRef(null);
  const finish = useEffectEvent(() => onDone({ ...effect, arrivingId: undefined }));
  const land = useEffectEvent(() => {
    playEffect(SOUNDS.cardSlam);
    playEffect(SOUNDS.itemGet);
    onLand(effect);
  });

  useLayoutEffect(() => {
    const reduced = reducedMotion();
    const timers = [
      setTimeout(land, reduced ? 0 : MAIL_TIME * CRASH),
      setTimeout(finish, reduced ? 300 : MAIL_TIME * CRASH + 1300),
    ];
    const clear = () => timers.forEach(clearTimeout);
    if (reduced) return clear;

    const rectOf = (selector) => document.querySelector(selector)?.getBoundingClientRect();
    const screen = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    const perch = perches.map((selector) => document.querySelector(selector)).find(Boolean);
    const isIcon = Boolean(perch?.matches("[data-mail-bird]"));
    const start = centerOf(perch?.getBoundingClientRect() ?? screen);
    const goal = centerOf(rectOf(target) ?? screen);
    const source = centerOf(rectOf(from) ?? screen);
    const side = goal.x >= start.x ? 1 : -1;
    const path = mailPath(start, goal, side);
    // na ikonce gołąb jest mały, w locie rośnie
    const perchScale = isIcon ? perch.getBoundingClientRect().width / 120 : 0.3;
    const at = ({ x, y }, rest) => `translate(${x}px, ${y}px) translate(-50%, -50%) ${rest}`;

    const STEPS = 110;
    const bird = [];
    const gift = [];
    let heading = 0; // kąt lotu od poziomu, ciągły także przez całą pętlę
    for (let i = 0; i <= STEPS; i++) {
      const p = i / STEPS;
      const here = path(p);
      const next = path(p + 1 / STEPS);
      const [dx, dy] = [(next.x - here.x) * side, next.y - here.y];
      if (Math.hypot(dx, dy) > 0.5) {
        const turn = Math.atan2(dy, dx) - heading;
        heading += Math.atan2(Math.sin(turn), Math.cos(turn));
      }
      const flying = smooth(Math.min(1, Math.max(0, (p - TAKE) / 0.05)));
      const angle = heading * flying * side;
      const taken = smooth(Math.min(1, p / TAKE));
      // tuż przed startem przysiada, a w nurkowaniu wyciąga się od pędu
      const squat = p < TAKE ? Math.sin(taken * Math.PI) * 0.2 : 0;
      const rush = p > DIVE ? Math.min(1, (p - DIVE) / (CRASH - DIVE)) * 0.3 : 0;
      const scale = mix(perchScale, 1, smooth(Math.min(1, p / LOOP)));
      const opacity = p <= CRASH ? 1 : 0;
      bird.push({
        offset: p,
        opacity,
        transform: at(here, `rotate(${angle}rad) scale(${scale * side * (1 + rush)}, ${scale * (1 - squat - rush / 2)})`),
      });

      // przesyłka wisi pod gołębiem, także do góry nogami w pętli
      const hang = HANG * scale;
      const held = { x: here.x - Math.sin(angle) * hang, y: here.y + Math.cos(angle) * hang };
      const spot = {
        x: mix(source.x, held.x, taken),
        y: mix(source.y, held.y, taken) - Math.sin(taken * Math.PI) * 70,
      };
      gift.push({ offset: p, opacity: p === 0 ? 0 : opacity, transform: at(spot, `rotate(${angle}rad)`) });
    }
    const timing = { duration: MAIL_TIME, fill: "both" };
    const crashAt = MAIL_TIME * CRASH;
    crashRef.current.style.left = `${goal.x}px`;
    crashRef.current.style.top = `${goal.y}px`;
    crashRef.current.style.setProperty("--crash", `${crashAt}ms`);
    const animations = [
      birdRef.current.animate(bird, timing),
      // smuga za gołębiem: jego blady cień leci chwilę później
      echoRef.current.animate(bird, { ...timing, delay: 45 }),
      giftRef.current.animate(gift, timing),
    ];
    // panel gracza drży od uderzenia
    const thud = ["0 0", "0 9px", "-5px -4px", "4px 3px", "-2px -1px", "0 0"].map((translate) => ({ translate }));
    const shaken = document.querySelector(panel);
    if (shaken) animations.push(shaken.animate(thud, { duration: 380, delay: crashAt }));
    // na czas lotu znika z ikonki, a na koniec wraca
    if (isIcon) {
      animations.push(
        perch.animate([{ opacity: 0 }, { opacity: 0, offset: 0.9 }, { opacity: 1 }], { duration: crashAt + 1200 })
      );
    }
    return () => {
      clear();
      animations.forEach((animation) => animation.cancel());
    };
  }, [from, perches, panel, target]);

  if (reducedMotion()) return null;
  return (
    <>
      <span className="fx-mail__crash" ref={crashRef} style={{ "--player": color }}>
        <span className="fx-mail__ring" />
        {smoke.map((style, i) => (
          <span className="fx-mail__smoke" style={style} key={i} />
        ))}
        {dust.map((style, i) => (
          <span className="fx-mail__dust" style={style} key={i} />
        ))}
      </span>
      <span className="fx-mail__gift" ref={giftRef} style={{ "--player": color }}>
        {reward.type === "invention" ? (
          <span className="fx-mail__patent">
            <PatentCard invention={reward.invention} />
          </span>
        ) : (
          <ItemToken item={reward.item} as="span" />
        )}
      </span>
      <span className="fx-mail__bird fx-mail__bird--echo" ref={echoRef}>
        <MailBird flying />
      </span>
      <span className="fx-mail__bird" ref={birdRef}>
        <MailBird flying />
      </span>
    </>
  );
}

/* ---------- Gołąb odmawia ---------- */

const ANGRY_TIME = 1700;

// Limit żetonów wyczerpany: gołąb wyskakuje z ikonki, trzęsie się i gubi pióra
// effect: { perch: selektor ikonki }
function AngryBirdFx({ effect, onDone }) {
  const { perch } = effect;
  const boxRef = useRef(null);
  const [feathers] = useState(() =>
    Array.from({ length: Math.max(6, Math.round(16 * particleFactor())) }, (_, i) => ({
      "--x": `${random(-120, 120)}px`,
      "--up": `${random(-90, -25)}px`,
      "--fall": `${random(50, 130)}px`,
      "--spin": `${random(-420, 420)}deg`,
      "--late": `${150 + i * 60}ms`,
    }))
  );
  useFinish(ANGRY_TIME, () => onDone(effect));

  useLayoutEffect(() => {
    const icon = document.querySelector(perch);
    if (!icon) return undefined;
    const { x, y } = centerOf(icon.getBoundingClientRect());
    // cały mieści się na ekranie, także z ikonki przy brzegu
    boxRef.current.style.left = `${Math.min(window.innerWidth - 80, Math.max(80, x))}px`;
    boxRef.current.style.top = `${Math.min(window.innerHeight - 80, Math.max(80, y))}px`;
    const hidden = icon.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ANGRY_TIME });
    return () => hidden.cancel();
  }, [perch]);

  return (
    <span className="fx-angry" ref={boxRef}>
      {feathers.map((style, i) => (
        <span className="fx-angry__feather" style={style} key={i} />
      ))}
      <span className="fx-angry__bird">
        <MailBird flying angry />
      </span>
    </span>
  );
}

/* ---------- Tura odpoczynku ---------- */

// Ulepszenie bota: bez animacji, żeton tylko trafia do odrzuconych
function SpentFx({ effect, onDone }) {
  useFinish(600, () => onDone(effect));
  return null;
}

const EFFECTS = {
  spent: SpentFx, upgrade: UpgradeFx, coffee: CoffeeFx, crumple: CrumpleFx, loot: LootFx, mail: MailFx,
  angry: AngryBirdFx, nirvana: NirvanaFx,
};

export default function GameEffects({ effects, onDone, onLand }) {
  return (
    <div className="fx-layer" data-overlay aria-hidden="true">
      {effects.map((effect) => {
        const Effect = EFFECTS[effect.type];
        return Effect ? <Effect key={effect.id} effect={effect} onDone={onDone} onLand={onLand} /> : null;
      })}
    </div>
  );
}
