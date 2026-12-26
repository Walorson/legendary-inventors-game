import { createPortal } from "react-dom";
import { SequenceSteps } from "./SequenceSteps";
import { sequencePoints } from "./sequences";
import { tx } from "../i18n";
import "./ChainHint.css";

const WIDTH = 270;
const MARGIN = 10;

// Co teraz robi łańcuch. fill: { number, steps } albo null, gdy niczego nie uzupełnia
export function ChainStatus({ fill }) {
  if (!fill) {
    return tx(
      "<strong>Na razie niczego nie uzupełnia.</strong> Sam wskoczy w brakujący numer, gdy dalej w sekwencji będzie kolejna karta."
    );
  }
  return (
    <>
      {tx("<strong>Uzupełnia numer {number}</strong> w sekwencji za {points} pkt:", {
        number: fill.number,
        points: sequencePoints(fill.steps),
      })}
      <span className="chain-hint__steps">
        <SequenceSteps steps={fill.steps} mark={fill.number} />
      </span>
    </>
  );
}

// Dymek nad łańcuchem po najechaniu. Portal do .game: lista żetonów przewija się i ucinałaby go
export default function ChainHint({ element, fill }) {
  const rect = element.getBoundingClientRect();
  const below = rect.top < 190;
  const left = Math.min(
    Math.max(rect.left + rect.width / 2 - WIDTH / 2, MARGIN),
    window.innerWidth - WIDTH - MARGIN
  );

  return createPortal(
    <div
      className="chain-hint"
      role="tooltip"
      style={{
        width: WIDTH,
        left,
        top: below ? rect.bottom + MARGIN : rect.top - MARGIN,
        transform: below ? "none" : "translateY(-100%)",
      }}
    >
      <ChainStatus fill={fill} />
    </div>,
    element.closest(".game")
  );
}
