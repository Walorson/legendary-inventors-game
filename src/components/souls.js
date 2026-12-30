import "./Souls.css";

/* Klocki lecące do wynalazku: w oknie wynalazku i nad stołem, gdy dokłada bot */

export const SOUL_FLIGHT = 950; // ms, lot jednej duszy
export const SOUL_STAGGER = 120; // ms, odstęp między kolejnymi duszami

export const BLOCK_FALL = 1100; // ms, klocek ospałego wynalazcy chwieje się i wypada (dropBlock)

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

// Które z lądujących klocków wypadną ospałemu: po jednym true/false na klocek, statystyka po statystyce.
// slipped: ile wypada z każdej (slippedBlocks w gameLogic) albo null
export const fallingBlocks = (contribution, slipped) =>
  contribution.flatMap((count, stat) =>
    Array.from({ length: count }, (_, i) => i >= count - (slipped?.[stat] ?? 0))
  );

// Klocek, który już leżał na polu `slot`, chwieje się, wypada i zostawia je puste
export function dropBlock(layer, slot, color) {
  const { left, top, width, height } = slot.getBoundingClientRect();
  slot.classList.add("invention-card__slot--slipped");
  // klasa znika dopiero, gdy ruch jest policzony i pole naprawdę jest puste
  setTimeout(() => slot.classList.remove("invention-card__slot--slipped"), 2 * BLOCK_FALL + 400);
  const block = document.createElement("span");
  block.className = "fallen-block";
  Object.assign(block.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
  block.style.setProperty("--soul", color);
  layer.appendChild(block);
  const side = Math.random() < 0.5 ? -1 : 1;
  const drop = window.innerHeight * 0.35;
  block.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: `rotate(${side * 14}deg)`, opacity: 1, offset: 0.14 },
      { transform: `rotate(${side * -10}deg)`, opacity: 1, offset: 0.26 },
      { transform: `translate(${side * 6}px, -14px) rotate(${side * 28}deg)`, opacity: 1, offset: 0.4, easing: "ease-in" },
      { transform: `translate(${side * 46}px, ${drop}px) rotate(${side * 260}deg)`, opacity: 0 },
    ],
    { duration: BLOCK_FALL, fill: "both" }
  ).onfinish = () => block.remove();
}
