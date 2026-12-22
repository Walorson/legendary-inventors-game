import { eraLabel, inventionTitle } from "./gameLogic";
import "./PatentCard.css";

// Numer patentu wyliczony z id, żeby był zawsze ten sam dla danego wynalazku
const serialOf = (id) =>
  String([...String(id)].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 9000, 7) + 1000);

// Złota plakietka patentu: nazwa, epoka i wynalazca.
// Wielkość bierze z rodzica (szerokość 100%, proporcje 8:5).
// `withBack` dokłada rewers, potrzebny przy obracaniu w podglądzie.
export default function PatentCard({ invention, withBack = false, bodyStyle }) {
  return (
    <span className="patent">
      <span className="patent__body" style={bodyStyle}>
        <span className="patent__face patent__face--front">
          <span className="patent__eyebrow">Patent</span>
          <span className="patent__name">{inventionTitle(invention)}</span>
          <span className="patent__rule" />
          <span className="patent__meta">
            <span className="patent__field">
              <span className="patent__label">Epoka</span>
              <span className="patent__value">{eraLabel(invention.era)}</span>
            </span>
            <span className="patent__field">
              <span className="patent__label">Wynaleziono przez</span>
              <span className="patent__value">{invention.inventedBy ?? invention.patentedBy ?? "?"}</span>
            </span>
          </span>
          <span className="patent__shine" />
        </span>

        {withBack && (
          <span className="patent__face patent__face--back">
            <span className="patent__seal" />
            <span className="patent__office">Legendarni Wynalazcy</span>
            <span className="patent__serial">Nr {serialOf(invention.id)}</span>
            <span className="patent__shine" />
          </span>
        )}
      </span>
    </span>
  );
}