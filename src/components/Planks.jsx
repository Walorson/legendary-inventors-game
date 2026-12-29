import { t } from "../i18n";
import "./Planks.css";

/* Deski: zasłonięty ekwipunek innych graczy (tryb Szemrany) i nieznane żetony-nagrody (Eureka) */

// Deski jedna pod drugą i jedna na skos. rows: ile ich jest
const Boards = ({ rows }) => (
  <>
    {Array.from({ length: rows }, (_, i) => (
      <span className="boarded-stash__plank" style={{ "--i": i, "--tilt": `${i % 2 ? 0.7 : -0.6}deg` }} key={i} />
    ))}
    <span className="boarded-stash__plank boarded-stash__plank--cross" style={{ "--i": rows }} />
  </>
);

// Miejsce na przedmioty i patenty gracza, zabite na głucho
export function BoardedStash({ name, rows }) {
  const label = t("Zabite dechami: nie widać, co ma {name}", { name });
  return (
    <div className="boarded-stash" role="img" aria-label={label} title={label} style={{ "--rows": rows }}>
      <Boards rows={rows} />
    </div>
  );
}

// To samo zamiast płytek naukowców (.game-inventors); na deskach wymalowane są cztery postacie
export function BoardedInventors({ name, children }) {
  const label = t("Zabite dechami: nie widać naukowców, których ma {name}", { name });
  return (
    <div className="game-inventors">
      <div className="boarded-stash boarded-crew" role="img" aria-label={label} title={label} style={{ "--rows": 3 }}>
        <Boards rows={3} />
        <span className="boarded-crew__people">
          {Array.from({ length: 4 }, (_, i) => (
            <svg viewBox="0 0 60 64" aria-hidden="true" key={i}>
              <path d="M30 4a14 15 0 0 1 8 27v5c10 3 18 8 19 24H3c1-16 9-21 19-24v-5a14 15 0 0 1 8-27z" />
            </svg>
          ))}
        </span>
      </div>
      {children}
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
