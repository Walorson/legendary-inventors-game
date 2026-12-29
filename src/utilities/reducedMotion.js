// Czy gracz wyłączył animacje w ustawieniach systemu
export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
