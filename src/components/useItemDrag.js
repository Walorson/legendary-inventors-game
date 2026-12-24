import { useEffect, useRef, useState } from "react";

// O tyle pikseli trzeba ruszyć myszką, żeby kliknięcie stało się przeciąganiem
const THRESHOLD = 6;

// Fizyka żetonu w ręce: wisi pod kursorem jak wahadło i buja się przy ruchu
const SWING = 0.055; // jak mocno prędkość przechyla żeton (stopnie na px/s)
const MAX_TILT = 42; // największy przechył (stopnie)
const STIFFNESS = 0.11; // sprężyna wracająca do pionu
const DAMPING = 0.14; // tłumienie: mniejsze = dłużej się kołysze
const IDLE_SWAY = 3; // lekkie kołysanie, gdy ręka stoi (stopnie)

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sameHover = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

// Przeciąganie żetonu myszką (lub palcem).
// canDrag(item): czy ten żeton da się teraz przeciągnąć
// findTarget(item, x, y): nad czym jest kursor (dowolny obiekt) albo null
// onDrop(item, hover, point): żeton puszczony nad `hover`, w punkcie { x, y };
//   zwraca true, gdy żeton przyjęto (inaczej odlatuje z powrotem do ekwipunku)
// Zwraca: drag ({ item, x, y, hover } albo null), ghostRef (element lecący za kursorem)
// i startDrag(item, event) do podpięcia pod onPointerDown żetonu.
export default function useItemDrag({ canDrag, findTarget, onDrop }) {
  const [drag, setDrag] = useState(null);
  const ghostRef = useRef(null);
  const handlers = useRef({ canDrag, findTarget, onDrop });
  const cleanupRef = useRef(null);

  useEffect(() => {
    handlers.current = { canDrag, findTarget, onDrop };
  });

  // Sprzątanie, gdyby gra zniknęła w trakcie przeciągania
  useEffect(() => () => cleanupRef.current?.(), []);

  const startDrag = (item, event) => {
    if (event.button !== 0 || !handlers.current.canDrag(item)) return;

    // skąd żeton wziął się w ekwipunku: tam wraca, gdy nikt go nie przyjmie
    const origin = event.currentTarget;
    const start = { x: event.clientX, y: event.clientY };
    const pointer = { ...start, time: performance.now() };
    const motion = { vx: 0, vy: 0, angle: 0, spin: 0, stretch: 1 };
    let active = false;
    let hover = null;
    let frame = 0;

    // Każda klatka: pozycja + przechył i rozciągnięcie liczone sprężyną
    const animate = (now) => {
      const ghost = ghostRef.current;
      if (ghost) {
        // prędkość wygasa, kiedy ręka się zatrzyma
        motion.vx *= 0.86;
        motion.vy *= 0.86;
        const idle = Math.sin(now / 520) * IDLE_SWAY;
        const target = clamp(motion.vx * SWING, -MAX_TILT, MAX_TILT) + idle;
        motion.spin += (target - motion.angle) * STIFFNESS - motion.spin * DAMPING;
        motion.angle += motion.spin;
        const speed = Math.hypot(motion.vx, motion.vy);
        const stretchTarget = 1 + clamp(speed / 6000, 0, 0.16);
        motion.stretch += (stretchTarget - motion.stretch) * 0.2;

        ghost.style.transform = `translate(${pointer.x}px, ${pointer.y}px)`;
        ghost.style.setProperty("--tilt", `${motion.angle.toFixed(2)}deg`);
        ghost.style.setProperty("--stretch", motion.stretch.toFixed(3));
      }
      frame = requestAnimationFrame(animate);
    };

    const onMove = (e) => {
      if (!active) {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < THRESHOLD) return;
        active = true;
        document.body.classList.add("is-dragging-item");
        frame = requestAnimationFrame(animate);
      }
      e.preventDefault();

      const now = performance.now();
      const dt = Math.max(now - pointer.time, 8) / 1000;
      // wygładzona prędkość ręki (px/s)
      motion.vx = motion.vx * 0.6 + ((e.clientX - pointer.x) / dt) * 0.4;
      motion.vy = motion.vy * 0.6 + ((e.clientY - pointer.y) / dt) * 0.4;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.time = now;

      const next = handlers.current.findTarget(item, e.clientX, e.clientY);
      if (!sameHover(next, hover) || !ghostRef.current) {
        hover = next;
        setDrag({ item, x: e.clientX, y: e.clientY, hover });
      }
    };

    // Odrzucony żeton nie znika: kopia odlatuje z ręki z powrotem na swoje miejsce
    const flyBack = () => {
      const ghost = ghostRef.current;
      const home = origin?.getBoundingClientRect();
      if (!ghost || !home || !ghost.parentNode) return;
      const copy = ghost.cloneNode(true);
      copy.classList.add("game-drag-ghost--returning");
      ghost.parentNode.appendChild(copy);
      const from = `translate(${pointer.x}px, ${pointer.y}px)`;
      // ghost wisi pod kursorem: środek żetonu jest ok. pół żetonu niżej
      const to = `translate(${home.left + home.width / 2}px, ${home.top - 10}px)`;
      copy
        .animate(
          [
            { transform: from, opacity: 1 },
            { transform: to, opacity: 0.4 },
          ],
          { duration: 420, easing: "cubic-bezier(0.3, 0, 0.2, 1)", fill: "forwards" }
        )
        .finished.catch(() => {})
        .finally(() => copy.remove());
    };

    const finish = (drop) => {
      const point = { x: pointer.x, y: pointer.y };
      const wasActive = active;
      const target = hover;
      // onDrop zwraca true, gdy żeton został przyjęty
      const accepted = drop && target ? handlers.current.onDrop(item, target, point) : false;
      if (wasActive && !accepted) flyBack();
      cleanupRef.current?.();
      if (!wasActive) return;
      // kliknięcie, które przeglądarka wyśle po puszczeniu, nie może otworzyć menu żetonu
      const swallow = (e) => {
        e.stopPropagation();
        e.preventDefault();
      };
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
    };

    const onUp = () => finish(true);
    const onCancel = () => finish(false);
    const onKey = (e) => {
      if (e.key === "Escape") finish(false);
    };

    cleanupRef.current = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("is-dragging-item");
      cleanupRef.current = null;
      setDrag(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
  };

  // Przerywa przeciąganie (np. gdy skończył się czas tury); żeton zostaje w ekwipunku
  const cancelDrag = () => cleanupRef.current?.();

  return { drag, ghostRef, startDrag, cancelDrag };
}
