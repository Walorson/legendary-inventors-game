import { useLayoutEffect, useRef, useState } from "react";

// Skaluje zawartość tak, żeby w całości mieściła się w polu,
// niezależnie od tego, jaki rozmiar ma sama karta.
// Style (.game-fit) są w Game.css.
export default function FitBox({ children }) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;

    const update = () => {
      if (!inner.offsetWidth || !inner.offsetHeight) return;
      setScale(
        Math.min(
          outer.clientWidth / inner.offsetWidth,
          outer.clientHeight / inner.offsetHeight
        )
      );
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="game-fit" ref={outerRef}>
      <div
        className="game-fit__inner"
        ref={innerRef}
        style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}
