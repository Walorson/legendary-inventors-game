import { useEffect, useEffectEvent } from "react";

// Dopóki active, po `delay` ms woła run (z ostatniego renderu). Zmiana delay albo key liczy od nowa.
export default function useTimeout(active, run, delay, key) {
  const onTime = useEffectEvent(run);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(onTime, delay);
    return () => clearTimeout(timer);
  }, [active, delay, key]);
}

// To samo na stoperze (gameClock.js), który idzie tylko, gdy active: po przerwie liczy dalej.
// limit: ms na stoperze, null = bez końca
export function useCountdown(stopwatch, active, run, limit, key) {
  const onTime = useEffectEvent(run);
  useEffect(() => {
    if (!active) return undefined;
    stopwatch.start();
    const timer = limit !== null && setTimeout(onTime, Math.max(0, limit - stopwatch.read()));
    return () => {
      stopwatch.stop();
      clearTimeout(timer);
    };
  }, [stopwatch, active, limit, key]);
}
