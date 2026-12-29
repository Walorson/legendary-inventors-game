import { eraLabel, inventionPoints, inventionTitle } from "./gameLogic";
import { CATEGORY_INFO } from "../data/categoryInfo";
import { inventorName, t, textWidth } from "../i18n";
import "./PatentCard.css";

// Numer patentu wyliczony z id, żeby był zawsze ten sam dla danego wynalazku
const serialOf = (id) =>
  String([...String(id)].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 9000, 7) + 1000);

// Tytuł zawija się między członami i nigdy nie jest ucinany. Gdy najdłuższy człon ma więcej
// znaków, niż mieści się w linii, czcionka lekko maleje (--fit w PatentCard.css)
const fitText = (text, maxLetters) => {
  const longest = Math.max(...String(text).split(/\s+/).map(textWidth));
  return { "--fit": Math.min(1, maxLetters / longest) };
};

// Złota plakietka patentu: nazwa, epoka, wynalazca, wyryte punkty zwycięstwa za kartę
// i numer do sekwencji (kategoria, jak na karcie wynalazku).
// Wielkość bierze z rodzica (szerokość 100%, proporcje 8:5).
// `withBack` dokłada rewers, potrzebny przy obracaniu w podglądzie.
export default function PatentCard({ invention, withBack = false, bodyStyle }) {
  const title = inventionTitle(invention);
  const points = inventionPoints(invention);
  const inventor = inventorName(invention.inventedBy ?? invention.patentedBy ?? "?");

  return (
    <span className="patent">
      <span className="patent__body" style={bodyStyle}>
        <span className="patent__face patent__face--front">
          <span className="patent__points" role="img" aria-label={t("Punkty zwycięstwa: {total}", { total: points })}>
            <span className="patent__points-value" aria-hidden="true">
              {points}
            </span>
            {/* podwojony w kasynie */}
            {invention.boost > 1 && (
              <span className="patent__boost" aria-hidden="true">
                ×{invention.boost}
              </span>
            )}
          </span>
          <span className="patent__sequence" role="img" aria-label={t("Numer do sekwencji: {number}", { number: invention.category })}>
            <img src={CATEGORY_INFO[invention.category].icon} alt="" draggable={false} />
            {invention.category}
          </span>
          <span className="patent__eyebrow">{t("Patent")}</span>
          <span className="patent__name" style={fitText(title, 13)}>
            {title}
          </span>
          <span className="patent__rule" />
          <span className="patent__meta">
            <span className="patent__field">
              <span className="patent__label">{t("Epoka")}</span>
              <span className="patent__value">{eraLabel(invention.era)}</span>
            </span>
            <span className="patent__field">
              <span className="patent__label">{t("Wynaleziono przez")}</span>
              <span className="patent__value">{inventor}</span>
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
