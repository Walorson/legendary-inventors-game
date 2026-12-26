import "./Souls.css";

/* Klocki lecące do wynalazku: w oknie wynalazku i nad stołem, gdy dokłada bot */

export const SOUL_FLIGHT = 950; // ms, lot jednej duszy
export const SOUL_STAGGER = 120; // ms, odstęp między kolejnymi duszami

// Punkt na krzywej Béziera (start → łuk w górę → cel)
const bezier = (a, c, b, t) => (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t ** 2 * b;
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export const centerOf = (element) => {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

// Wypuszcza jedną duszę: świecącą kulę z ogonem z kilku blednących kopii
export function launchSoul(layer, from, to, color, delay, onLand) {
  const control = {
    x: (from.x + to.x) / 2 + (Math.random() - 0.5) * 160,
    y: Math.min(from.y, to.y) - 90 - Math.random() * 90,
  };
  const steps = 16;
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const t = easeInOut(i / steps);
    const x = bezier(from.x, control.x, to.x, t);
    const y = bezier(from.y, control.y, to.y, t);
    const scale = 0.5 + Math.sin((i / steps) * Math.PI) * 0.8;
    return {
      transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`,
      opacity: i === 0 ? 0 : i === steps ? 0.2 : 1,
    };
  });

  const TRAIL = 5;
  for (let k = 0; k < TRAIL; k++) {
    const soul = document.createElement("span");
    soul.className = `soul${k > 0 ? " soul--trail" : ""}`;
    soul.style.setProperty("--soul", color);
    soul.style.setProperty("--trail", String(1 - k / TRAIL));
    layer.appendChild(soul);

    const animation = soul.animate(frames, {
      duration: SOUL_FLIGHT,
      delay: delay + k * 38,
      easing: "linear",
      fill: "both",
    });
    animation.onfinish = () => {
      soul.remove();
      if (k === 0) onLand();
    };
  }
}
