import { t } from "../i18n";
import "./Planks.css";

/* Deski: zasłonięty ekwipunek innych graczy (tryb Szemrany) i nieznane żetony-nagrody (Eureka) */

// Miejsce na przedmioty i patenty gracza, zabite na głucho. rows: ile desek jedna pod drugą
export function BoardedStash({ name, rows }) {
  const label = t("Zabite dechami: nie widać, co ma {name}", { name });
  return (
    <div className="boarded-stash" role="img" aria-label={label} title={label} style={{ "--rows": rows }}>
      {Array.from({ length: rows }, (_, i) => (
        <span className="boarded-stash__plank" style={{ "--i": i, "--tilt": `${i % 2 ? 0.7 : -0.6}deg` }} key={i} />
      ))}
      <span className="boarded-stash__plank boarded-stash__plank--cross" style={{ "--i": rows }} />
    </div>
  );
}

// Żeton-nagroda, którego nie widać aż do ukończenia wynalazku
export function BoardedToken() {
  return (
    <span className="game-token boarded-token" role="img" aria-label={t("Ukryty żeton")}>
      <span className="boarded-token__lid" />
      <span className="boarded-token__plank" />
      <span className="boarded-token__plank boarded-token__plank--cross" />
    </span>
  );
}
