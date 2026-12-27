// Okno zawsze mieści się na ekranie: gdy jest za wysokie albo za szerokie, zmniejsza się
// w całości, zamiast dostawać pasek przewijania. Podpina się pod tło okna: ref={fitWindow}.
// `scale` działa niezależnie od `transform`, więc nie psuje animacji pojawiania się.
const MARGIN = 12;

export function fitWindow(overlay) {
  // zasłona może zostawić u góry więcej miejsca, na przykład na odliczanie czasu
  const top = Math.max(MARGIN, parseFloat(getComputedStyle(overlay).paddingTop) || 0);
  const dialog = overlay.querySelector('[role="dialog"]');

  const update = () => {
    const scale = Math.min(
      1,
      (overlay.clientHeight - top - MARGIN) / dialog.offsetHeight,
      (overlay.clientWidth - 2 * MARGIN) / dialog.offsetWidth
    );
    dialog.style.scale = String(scale);
  };

  update();
  const observer = new ResizeObserver(update);
  observer.observe(overlay);
  observer.observe(dialog);
  return () => observer.disconnect();
}
