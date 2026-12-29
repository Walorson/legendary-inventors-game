import { useEffect, useEffectEvent } from "react";

// Dopóki active, naciśnięcie klawisza, dla którego isKey(event) jest prawdą, woła run
export default function useShortcut(active, isKey, run) {
  const onKey = useEffectEvent((event) => {
    if (isKey(event)) run();
  });
  useEffect(() => {
    if (!active) return undefined;
    const listen = (event) => onKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, [active]);
}
