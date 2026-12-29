import { useEffect, useEffectEvent, useRef, useState } from "react";
import Fireworks from "./Fireworks";
import { markTutorialDone } from "../tutorialProgress";
import { T, t } from "../i18n";
import "./Tutorial.css";

/* Przewodnik tutorialu nad grą: przyciemnia ekran, podświetla to, o czym mowa, pokazuje dymek
   i przepuszcza tylko kliknięcia potrzebne w danym kroku. Kroki: tutorialSteps.jsx. */

const PAD = 8; // px podświetlenia dookoła elementu
const GAP = 18; // px między podświetleniem a dymkiem
const EDGE = 12; // px od brzegu ekranu
const COLORS = ["#ffcf80", "#ff8b5e", "#7fd4ff", "#b5e07a", "#f3e6cf"];

const list = (value) => (value ? [value].flat() : []);
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

// Prostokąt obejmujący wszystkie elementy pasujące do selektora (przycięty do ekranu).
// Żetonów tego samego rodzaju może być kilka: wtedy wystarczy pierwszy
function measure(selector) {
  const found = [...document.querySelectorAll(selector)];
  const elements = selector.includes("[data-item=") ? found.slice(0, 1) : found;
  const rects = elements.map((element) => element.getBoundingClientRect()).filter((r) => r.width > 0);
  if (rects.length === 0) return null;
  const left = Math.max(2, Math.min(...rects.map((r) => r.left)) - PAD);
  const top = Math.max(2, Math.min(...rects.map((r) => r.top)) - PAD);
  const right = Math.min(window.innerWidth - 2, Math.max(...rects.map((r) => r.right)) + PAD);
  const bottom = Math.min(window.innerHeight - 2, Math.max(...rects.map((r) => r.bottom)) + PAD);
  return { x: Math.round(left), y: Math.round(top), w: Math.round(right - left), h: Math.round(bottom - top) };
}

// Na małym ekranie gra się przewija: pokaż to, o czym mówi krok (pierwszy element najważniejszy)
function reveal(selectors) {
  const elements = selectors.map((selector) => document.querySelector(selector)).filter(Boolean);
  elements.reverse().forEach((element) => element.scrollIntoView({ block: "nearest", inline: "nearest" }));
}

const overlap = (a, b) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

// Miejsce dymka: obok podświetlenia, tam gdzie się mieści i najmniej zasłania
function placeBubble(holes, w, h) {
  const maxX = window.innerWidth - w - EDGE;
  const maxY = window.innerHeight - h - EDGE;
  if (holes.length === 0) return { x: Math.round(maxX / 2), y: Math.round(Math.max(EDGE, maxY / 2)) };

  const spots = holes.flatMap((hole) => {
    const midX = hole.x + hole.w / 2 - w / 2;
    const midY = hole.y + hole.h / 2 - h / 2;
    return [
      { x: hole.x + hole.w + GAP, y: midY },
      { x: hole.x - w - GAP, y: midY },
      { x: midX, y: hole.y + hole.h + GAP },
      { x: midX, y: hole.y - h - GAP },
    ];
  });
  // na wypadek, gdy podświetlenie zajmuje prawie cały ekran
  const corners = [EDGE, maxX].flatMap((x) => [EDGE, maxY].map((y) => ({ x, y })));
  const cost = ({ x, y }) => holes.reduce((sum, hole) => sum + overlap({ x, y, w, h }, hole), 0);

  const best = [...spots, ...corners]
    .map(({ x, y }) => ({ x: clamp(x, EDGE, Math.max(EDGE, maxX)), y: clamp(y, EDGE, Math.max(EDGE, maxY)) }))
    .reduce((a, b) => (cost(b) < cost(a) ? b : a));
  return { x: Math.round(best.x), y: Math.round(best.y) };
}

const holePath = ({ x, y, w, h }) => `M${x} ${y}h${w}v${h}h${-w}z`;

// Rozdziały w kolejności, do paska postępu
const chaptersOf = (steps) => [...new Set(steps.map((step) => step.chapter).filter(Boolean))];

// steps, index: scenariusz i bieżący krok; game: podgląd stanu gry (tutorialView w Game.jsx)
// paused: otwarte menu gry; onStep(index): przejście do kroku; onQuit: menu gry z wyjściem
export default function Tutorial({ steps, index, game, paused, onStep, onQuit, onReplay, onExit }) {
  const step = steps[index];
  const [layout, setLayout] = useState({ index: -1, holes: [], bubble: null });
  const bubbleRef = useRef(null);
  const nextRef = useRef(null);
  const [nudge, setNudge] = useState(0); // rośnie po kliknięciu w złe miejsce
  const visible = layout.index === index && !paused;

  // Co klatkę: czy krok już może się pokazać, czy jest zaliczony i gdzie są podświetlane rzeczy
  const progress = useRef({ index: -1, ready: false, left: false, revealed: false });
  const tick = useEffectEvent(() => {
    if (paused) return;
    const state = progress.current;
    if (state.index !== index) Object.assign(state, { index, ready: false, left: false, revealed: false });
    if (state.left) return;
    if (!state.ready) state.ready = !step.ready || Boolean(step.ready(game));
    if (!state.ready) return;
    if (step.done?.(game)) {
      state.left = true;
      onStep(index + 1);
      return;
    }
    const targets = [...list(step.target), ...list(step.also)];
    // okno dopiero się otwiera: dymek czeka na swój element
    if (targets.length > 0 && !targets.some(measure)) return;
    if (!state.revealed) {
      state.revealed = true;
      reveal(targets);
    }
    const holes = targets.map(measure).filter(Boolean);
    const box = bubbleRef.current;
    const next = {
      index,
      holes,
      bubble: box && placeBubble(holes, box.offsetWidth, box.offsetHeight),
    };
    if (JSON.stringify(next) !== JSON.stringify(layout)) setLayout(next);
  });
  useEffect(() => {
    let frame = requestAnimationFrame(function loop() {
      tick();
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Przepuszcza tylko to, czego wymaga krok; reszta gry nie reaguje na klikanie ani klawisze
  const isAllowed = useEffectEvent((event) => {
    const element = event.target;
    if (!(element instanceof Element)) return false;
    if (element.closest(".tutorial__bubble, .tutorial__quit, .tutorial__end, [data-pause]")) return true;
    if (paused || !visible) return false;
    if (step.allow && element.closest(step.allow)) return true;
    // przeciągany żeton można złapać, ale kliknięcie nie otwiera jego okienka
    const grabs = event.type === "pointerdown" || event.type === "mousedown";
    return Boolean(step.drag && grabs && element.closest(step.drag));
  });
  const reject = useEffectEvent(() => visible && setNudge((n) => n + 1));
  useEffect(() => {
    const onPointer = (event) => {
      if (isAllowed(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type === "click") reject();
    };
    const onKey = (event) => {
      if ((event.key === "Enter" || event.key === " ") && !isAllowed(event)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    const types = ["pointerdown", "mousedown", "click"];
    types.forEach((type) => window.addEventListener(type, onPointer, { capture: true }));
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      types.forEach((type) => window.removeEventListener(type, onPointer, { capture: true }));
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);

  // Klawiatura: Enter od razu działa jak "Dalej"
  useEffect(() => {
    if (visible) nextRef.current?.focus({ preventScroll: true });
  }, [visible, index]);

  useEffect(() => {
    if (step.end) markTutorialDone();
  }, [step.end]);

  const chapters = chaptersOf(steps).filter((name) => name !== "Gotowe");
  const chapter = chapters.indexOf(step.chapter);

  if (step.end) {
    return (
      <div className="tutorial tutorial--end" data-overlay>
        <Fireworks colors={COLORS} />
        <section className="tutorial__end" role="dialog" aria-modal="true" aria-labelledby="tutorial-end">
          <span className="tutorial__medal" aria-hidden="true">✓</span>
          <h2 className="tutorial__end-title" id="tutorial-end">
            {t("Gratulacje!")}
          </h2>
          <p>
            {t("Wiesz już, jak grać. Po ostatniej erze wygrywa ten, kto ma najwięcej punktów.")}
          </p>
          <div className="tutorial__end-actions">
            <button type="button" className="tutorial__next" ref={nextRef} autoFocus onClick={onExit}>
              {t("Do menu głównego")}
            </button>
            <button type="button" className="tutorial__quit" onClick={onReplay}>
              {t("Powtórz tutorial")}
            </button>
          </div>
        </section>
      </div>
    );
  }

  const { holes } = layout;
  const shown = visible && step.title;
  return (
    <div className="tutorial" data-overlay>
      <button type="button" className="tutorial__quit tutorial__quit--corner" onClick={onQuit}>
        {t("Zakończ tutorial")}
      </button>
      {shown && (
        <>
          {step.dim !== false && (
            <svg className="tutorial__shade" aria-hidden="true">
              <path
                fillRule="evenodd"
                d={`M0 0H${window.innerWidth}V${window.innerHeight}H0z${holes.map(holePath).join("")}`}
              />
            </svg>
          )}
          {holes.map(({ x, y, w, h }, i) => (
            <span
              className={`tutorial__ring ${nudge > 0 ? "tutorial__ring--nudge" : ""}`}
              key={`${index}-${i}-${nudge}`}
              style={{ left: x, top: y, width: w, height: h }}
              aria-hidden="true"
            />
          ))}
        </>
      )}
      {/* niewidoczny od pierwszej klatki kroku, żeby zmierzyć jego rozmiar */}
      {step.title && (
        <section
          className="tutorial__bubble"
          key={index}
          ref={bubbleRef}
          role="status"
          style={{
            left: layout.bubble?.x ?? 0,
            top: layout.bubble?.y ?? 0,
            visibility: shown && layout.bubble ? "visible" : "hidden",
          }}
        >
          <p className="tutorial__chapter">
            {t(step.chapter)}
            <span className="tutorial__progress" aria-label={t("Część {count} z {total}", { count: chapter + 1, total: chapters.length })}>
              {chapters.map((name, i) => (
                <span key={name} data-state={i < chapter ? "done" : i === chapter ? "now" : "next"} />
              ))}
            </span>
          </p>
          <h2 className="tutorial__title">{t(step.title)}</h2>
          <div className="tutorial__text">{typeof step.text === "string" ? <T text={step.text} /> : step.text}</div>
          {(step.hint || !step.done) && <footer className="tutorial__footer">
            {step.hint && <span className="tutorial__hint">{t(step.hint)}</span>}
            {!step.done && (
              <button type="button" className="tutorial__next" ref={nextRef} onClick={() => onStep(index + 1)}>
                {t("Dalej")}
              </button>
            )}
          </footer>}
        </section>
      )}
    </div>
  );
}
