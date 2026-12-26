import { useSecondsTo } from "./useSecondsTo";
import { clockLabel } from "./clockLabel";
import { t } from "../i18n";
import "./PenaltyBar.css";

/* Taśma ostrzegawcza na samej górze menu, jak na obrazie z kamery: ile zostało kary za wyjście
   z gry sieciowej. Na początku jest szara, a z upływem kary nabiera koloru od lewej do prawej. */

// until: kiedy (performance.now()) mija kara, total: ile ms trwa cała
export default function PenaltyBar({ until, total }) {
  const seconds = useSecondsTo(until);
  if (!seconds) return null;
  const done = Math.min(1, Math.max(0, 1 - (seconds * 1000) / total));
  const text = t("Kara za wyjście z gry");
  const label = (
    <>
      <span className="penalty-bar__text">{text}</span>
      <strong className="penalty-bar__time">{clockLabel(seconds)}</strong>
    </>
  );

  return (
    <div
      className="penalty-bar"
      role="timer"
      aria-label={`${text}: ${clockLabel(seconds)}`}
      style={{ "--done": `${(done * 100).toFixed(2)}%` }}
    >
      {/* ta sama taśma dwa razy: szara, a na niej kolorowa odsłaniana od lewej */}
      <div className="penalty-bar__tape" aria-hidden="true">
        {label}
      </div>
      <div className="penalty-bar__tape penalty-bar__tape--color" aria-hidden="true">
        {label}
      </div>
    </div>
  );
}
