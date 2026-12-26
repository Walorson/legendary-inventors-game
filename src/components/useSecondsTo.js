import { useEffect, useState } from "react";

// Sekundy do chwili at (performance.now()), odświeżane na bieżąco; null, gdy nie ma na co czekać
export function useSecondsTo(at) {
  const [now, setNow] = useState(() => performance.now());
  const waiting = at !== null;
  useEffect(() => {
    if (!waiting) return undefined;
    const tick = () => setNow(performance.now());
    const first = setTimeout(tick);
    const timer = setInterval(tick, 250);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [waiting]);
  return waiting ? Math.max(0, Math.ceil((at - now) / 1000)) : null;
}
