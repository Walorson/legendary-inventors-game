import { sendVote } from "../net/connection";
import { useSecondsTo } from "./useSecondsTo";
import { fitWindow } from "./fitWindow";
import { t } from "../i18n";
import "./HaltScreen.css";

// Gra sieciowa stoi, bo ktoś wyszedł: najpierw czekamy na jego powrót, potem pozostali głosują.
// halt: { phase: "wait" | "vote", endsAt, bot, end, voters, mine }, names: na kogo czekamy
// spectator: oglądam, więc nie głosuję
export default function HaltScreen({ halt, names, spectator = false, onExit }) {
  const seconds = useSecondsTo(halt.endsAt);
  const voting = halt.phase === "vote";
  const vote = (choice, count, label) => (
    <button
      type="button"
      className="halt__vote"
      aria-pressed={halt.mine === choice}
      disabled={spectator}
      onClick={() => sendVote(choice)}
    >
      {label}
      <span className="halt__count">
        {count}/{halt.voters}
      </span>
    </button>
  );

  return (
    <div className="halt" data-overlay ref={fitWindow}>
      <section className="halt__window" role="dialog" aria-modal="true" aria-labelledby="halt-title">
        <h2 className="halt__title" id="halt-title">
          {voting ? t("Głosowanie") : t("Gra wstrzymana")}
        </h2>
        <p className="halt__text">
          {voting ? t("Nie ma przy grze:") : t("Czekamy na powrót:")} <strong>{names.join(", ")}</strong>
        </p>
        <p className="halt__time" role="timer">
          {seconds}
        </p>
        {voting && (
          <>
            <div className="halt__votes">
              {vote("bot", halt.bot, t("Gramy dalej z botem"))}
              {vote("end", halt.end, t("Kończymy grę teraz"))}
            </div>
            <p className="halt__hint">{t("Remis kończy grę. Kto wróci później, zastąpi swojego bota.")}</p>
          </>
        )}
        <button type="button" className="halt__exit" onClick={onExit}>
          {spectator ? t("Wyjdź z trybu oglądania") : t("Wyjdź do menu głównego")}
        </button>
      </section>
    </div>
  );
}
