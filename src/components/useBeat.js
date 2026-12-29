import { useEffect, useEffectEvent } from "react";

/* Wspólny takt dla tego, co na planszy zmienia się samo: zegarków, paska utworu, zakłóceń na pasku er.
   Dzięki jednemu zegarowi zmiany trafiają w tę samą klatkę, więc przeglądarka rysuje rzadziej. */

const BEAT = 125; // ms
const listeners = new Set();
let timer = null;
let count = 0;

function beat() {
  count++;
  listeners.forEach((listener) => listener());
}

// Woła onBeat co `every` taktów; active: czy w ogóle
export default function useBeat(onBeat, every = 2, active = true) {
  const run = useEffectEvent(onBeat);
  useEffect(() => {
    if (!active) return undefined;
    const listener = () => {
      if (count % every === 0) run();
    };
    listeners.add(listener);
    timer ??= setInterval(beat, BEAT);
    return () => {
      listeners.delete(listener);
      if (listeners.size > 0) return;
      clearInterval(timer);
      timer = null;
    };
  }, [every, active]);
}
