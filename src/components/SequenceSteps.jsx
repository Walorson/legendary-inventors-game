import chainIcon from "../assets/items/chain.svg";
import { CATEGORY_INFO } from "../data/categoryInfo";
import { SEQUENCE_NUMBERS } from "./sequences";
import { t } from "../i18n";
import "./SequenceSteps.css";

// Numery sekwencji po kolei; łańcuch w miejscu brakującego numeru jest wyróżniony.
// mark: numer, który uzupełnia właśnie oglądany łańcuch
export function SequenceSteps({ steps, mark }) {
  return (
    <span className="sequence">
      {steps.map(({ number, chain }) => (
        <span
          key={number}
          className={[
            "sequence__step",
            chain && "sequence__step--chain",
            number === mark && "sequence__step--mark",
          ]
            .filter(Boolean)
            .join(" ")}
          title={chain ? `${number}: ${t("łańcuch")}` : `${number}: ${CATEGORY_INFO[number].label}`}
        >
          {chain && <img src={chainIcon} alt={t("łańcuch zamiast")} draggable={false} />}
          {number}
        </span>
      ))}
    </span>
  );
}

// Pasek 0–9: które numery gracz ma i ile razy, a które zastępuje łańcuch
export function SequenceTrack({ cards, sequence }) {
  const inSequence = new Set(
    sequence.filter((step) => !step.chain).map((step) => step.number)
  );
  const chained = new Set(
    sequence.filter((step) => step.chain).map((step) => step.number)
  );

  return (
    <ul className="sequence-track" aria-label={t("Zebrane numery wynalazków")}>
      {Array.from({ length: SEQUENCE_NUMBERS }, (_, number) => {
        const count = cards.filter((card) => card === number).length;
        const byChain = count === 0 && chained.has(number);
        const { icon, label } = CATEGORY_INFO[number];
        let state = t("brak");
        if (byChain) state = t("łańcuch");
        else if (count > 0) state = t("masz: {count}", { count });
        return (
          <li
            key={number}
            className={[
              "sequence-track__cell",
              count > 0 && "sequence-track__cell--owned",
              inSequence.has(number) && "sequence-track__cell--scored",
              byChain && "sequence-track__cell--chain",
            ]
              .filter(Boolean)
              .join(" ")}
            title={`${number} ${label}: ${state}`}
            aria-label={`${number} ${label}: ${state}`}
          >
            <img
              className={byChain ? "sequence-track__chain" : "sequence-track__icon"}
              src={byChain ? chainIcon : icon}
              alt=""
              draggable={false}
            />
            <span aria-hidden="true">{number}</span>
            {count > 1 && (
              <span className="sequence-track__count" aria-hidden="true">
                ×{count}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
