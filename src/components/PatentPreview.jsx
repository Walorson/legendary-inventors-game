import { useEffect, useRef, useState } from "react";
import PatentCard from "./PatentCard";
import { eraLabel, inventionTitle } from "./gameLogic";
import { inventorName, t } from "../i18n";
import "./PatentPreview.css";

const START = { x: -6, y: -18 };
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// Podgląd patentu na środku ekranu; kartę obraca się, przeciągając myszką
export default function PatentPreview({ invention, onClose }) {
  const [rotation, setRotation] = useState(START);
  const [isDragging, setIsDragging] = useState(false);
  const drag = useRef(null);
  const justDragged = useRef(false);
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const onPointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, start: rotation, moved: false };
    setIsDragging(true);
  };

  const onPointerMove = (event) => {
    const d = drag.current;
    if (!d) return;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    setRotation({ x: clamp(d.start.x - dy * 0.4, -75, 75), y: d.start.y + dx * 0.5 });
  };

  const onPointerUp = () => {
    justDragged.current = Boolean(drag.current?.moved);
    drag.current = null;
    setIsDragging(false);
    setTimeout(() => {
      justDragged.current = false;
    }, 0);
  };

  // Strzałki obracają kartę z klawiatury, Enter/spacja ją prostuje
  const onKeyDown = (event) => {
    const step = 20;
    const moves = {
      ArrowLeft: { y: -step },
      ArrowRight: { y: step },
      ArrowUp: { x: step },
      ArrowDown: { x: -step },
    };
    if (moves[event.key]) {
      event.preventDefault();
      const move = moves[event.key];
      setRotation((r) => ({
        x: clamp(r.x + (move.x ?? 0), -75, 75),
        y: r.y + (move.y ?? 0),
      }));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setRotation({ x: 0, y: 0 });
    }
  };

  // Odblask przesuwa się po złocie razem z obrotem
  const shine = 50 + Math.sin((rotation.y * Math.PI) / 180) * 70 - rotation.x * 0.6;

  return (
    <div
      className="patent-preview"
      data-overlay
      onClick={(event) => {
        if (event.target === event.currentTarget && !justDragged.current) onClose();
      }}
    >
      <div
        className="patent-preview__dialog"
        role="dialog"
        aria-modal="true"
        aria-label={t("Patent: {title}, epoka {era}, wynaleziono przez {name}", {
          title: inventionTitle(invention),
          era: eraLabel(invention.era),
          name: inventorName(invention.inventedBy ?? invention.patentedBy ?? "?"),
        })}
      >
        <button
          type="button"
          className="patent-preview__close"
          ref={closeRef}
          onClick={onClose}
        >
          {t("Zamknij")}
        </button>

        <div
          className={`patent-preview__stage ${isDragging ? "is-dragging" : ""}`}
          tabIndex={0}
          aria-label={t("Obracanie karty: strzałki obracają, Enter prostuje")}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={() => setRotation({ x: 0, y: 0 })}
          onKeyDown={onKeyDown}
        >
          <div className="patent-preview__card">
            <PatentCard
              invention={invention}
              withBack
              bodyStyle={{
                transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
                "--shine": `${shine}%`,
              }}
            />
          </div>
        </div>

        <p className="patent-preview__hint">
          {t("Przeciągnij, aby obrócić · dwuklik prostuje kartę")}
        </p>
      </div>
    </div>
  );
}