import "./EnlightenedAura.css";

const SYMBOLS = ["E=mc²", "π", "∑", "λ"];

// Aura Oświecenia nad kartą wynalazcy: orbity elektronów i ulatujące symbole.
// Poświatę wokół karty rysuje .enlightened-glow (osobno, bo leży pod kartą).
export function EnlightenedGlow() {
  return <span className="enlightened-glow" aria-hidden="true" />;
}

export default function EnlightenedAura() {
  return (
    <span className="enlightened-aura" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span className="enlightened-aura__orbit" key={i} style={{ "--i": i }}>
          <span className="enlightened-aura__ring" />
          <span className="enlightened-aura__electron" />
        </span>
      ))}
      {SYMBOLS.map((symbol, i) => (
        <span className="enlightened-aura__symbol" key={symbol} style={{ "--i": i }}>
          {symbol}
        </span>
      ))}
    </span>
  );
}
