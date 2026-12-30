import "./EnlightenedAura.css";

const SYMBOLS = ["E=mc²", "π", "∑", "λ"];

// Aura Oświecenia nad kartą wynalazcy: orbity elektronów i ulatujące symbole.
// Poświatę wokół karty rysuje .enlightened-glow (osobno, bo leży pod kartą).
export function EnlightenedGlow() {
  return <span className="enlightened-glow" aria-hidden="true" />;
}

// Mandala Nirwany: dwa kręgi płatków lotosu, sama linia (kolor: currentColor)
const PETAL = "M50 50C42 38 43 18 50 7C57 18 58 38 50 50Z";
const petals = (count, scale) =>
  Array.from({ length: count }, (_, i) => (
    <path key={i} d={PETAL} transform={`rotate(${(i * 360) / count} 50 50) translate(50 50) scale(${scale}) translate(-50 -50)`} />
  ));
export function Mandala({ className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true">
      <g strokeWidth="0.9">{petals(12, 1)}</g>
      <g strokeWidth="1.3">{petals(8, 0.62)}</g>
      <circle cx="50" cy="50" r="46" strokeWidth="0.7" strokeDasharray="1.5 2.6" />
    </svg>
  );
}

// Aura Nirwany nad kartą: obracająca się mandala i płatki, które się z niej unoszą
export function NirvanaAura() {
  return (
    <span className="enlightened-aura nirvana-aura" aria-hidden="true">
      <Mandala className="nirvana-aura__mandala" />
      {[0, 1, 2, 3, 4].map((i) => (
        <span className="nirvana-aura__petal" key={i} style={{ "--i": i }} />
      ))}
    </span>
  );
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
