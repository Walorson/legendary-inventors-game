import { createPortal } from "react-dom";
import { SequenceSteps } from "./SequenceSteps";
import { tx } from "../i18n";
import "./ChainHint.css";

const WIDTH = 270;
const MARGIN = 10;

// Co teraz robi łańcuch. fill: { number, steps, points } albo null, gdy niczego nie uzupełnia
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
        points: fill.points,
      })}
      <span className="chain-hint__steps">
        <SequenceSteps steps={fill.steps} mark={fill.number} />
      </span>
    </>
  );
}

// Dymek nad elementem gry po najechaniu. Portal do .game: panele i listy ucinałyby go
export function HintBubble({ element, children }) {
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
      {children}
    </div>,
    element.closest(".game")
  );
}

export default function ChainHint({ element, fill }) {
  return (
    <HintBubble element={element}>
      <ChainStatus fill={fill} />
    </HintBubble>
  );
}
