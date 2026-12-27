import { useEffect, useEffectEvent, useRef, useState } from "react";
import Fireworks from "./Fireworks";
import PointsToken from "./PointsToken";
import WorldMap, { CompassRose, Horse } from "./WorldMap";
import { POINT_KINDS, entrantsOf, rowOf } from "./gameStats";
import { inkOf } from "../data/playerColors";
import { portraitOf, quality } from "../images";
import { SOUNDS, playEffect } from "../sounds";
import { inventorName, t } from "../i18n";
import "./Finale.css";

// Czasy (ms); wydłużanie pasków i zamiana miejsc: transition w Finale.css
const INTRO = 1700; // sam napis i puste paski
const KIND = 2500; // jeden rodzaj punktów
const GROW = 1000; // liczenie punktów w pasku
const DRUMS = 2700; // werbel przed ogłoszeniem
const WINNER = 8000; // zwycięzca, potem samo przechodzi do podsumowania

const isReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Liczba dolicza się płynnie do nowej wartości
function CountUp({ value }) {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);
  useEffect(() => {
    const from = shownRef.current;
    const start = performance.now();
    const duration = isReduced() ? 0 : GROW;
    let frame = requestAnimationFrame(function step(now) {
      const progress = duration ? Math.min(1, Math.max(0, now - start) / duration) : 1;
      shownRef.current = Math.round(from + (value - from) * (1 - (1 - progress) ** 2));
      setShown(shownRef.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

/* ---------- Podliczenie: wyścig koni, tor za każdym wydłuża się o kolejne punkty ---------- */

// entrants: gracze albo całe drużyny (entrantsOf); done: ile rodzajów punktów jest już doliczonych
function Scoring({ entrants, result, kinds, done, isDrumRoll }) {
  const counted = kinds.slice(0, done);
  const sumOf = (id) =>
    counted.reduce((sum, { key }) => sum + rowOf(result, id).points[key], 0);
  const longest = Math.max(1, ...entrants.map(({ id }) => rowOf(result, id).points.total));
  // po ostatnim rodzaju decydują prawdziwe miejsca (z rozstrzygnięciem remisów)
  const order = [...entrants].sort((a, b) =>
    done === kinds.length
      ? rowOf(result, a.id).place - rowOf(result, b.id).place
      : sumOf(b.id) - sumOf(a.id)
  );
  const current = kinds[done - 1];

  return (
    <div className={`finale__scoring map-sheet ${isDrumRoll ? "finale__scoring--drums" : ""}`}>
      <h2 className="finale__title">{t("Koniec gry")}</h2>
      <p className="finale__kind" key={isDrumRoll ? "drums" : (current?.key ?? "intro")} role="status">
        {isDrumRoll ? t("A zwycięża…") : (current?.label ?? t("Podliczenie punktów"))}
      </p>
      <ol className="finale__rows" style={{ "--rows": entrants.length }}>
        {entrants.map((entrant) => {
          const { points } = rowOf(result, entrant.id);
          const isTeam = typeof entrant.id === "string";
          return (
            <li
              className="finale__row"
              key={entrant.id}
              style={{ "--player": inkOf(entrant.color), "--rank": order.indexOf(entrant) }}
            >
              <span className="finale__name">
                {entrant.name}
                {isTeam && <small>{entrant.members.map(({ name }) => name).join(", ")}</small>}
              </span>
              <span className="finale__track">
                {kinds.map(({ key, label }, i) => (
                  <span
                    className="finale__segment"
                    key={key}
                    title={`${label}: ${points[key]}`}
                    style={{
                      "--shade": `${i * 17}%`,
                      width: i < done ? `${(points[key] / longest) * 100}%` : 0,
                    }}
                  />
                ))}
                <Horse />
                {current && !isDrumRoll && (
                  <span className="finale__gain" key={current.key}>
                    +{points[current.key]}
                  </span>
                )}
              </span>
              <span className="finale__total">
                <CountUp value={sumOf(entrant.id)} />
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ---------- Zwycięzca ---------- */

// Zwycięska drużyna pokazuje wynalazców wszystkich swoich graczy
function Winner({ winners, result }) {
  const isDraw = winners.length > 1;
  const sets = winners.reduce((sum, { members }) => sum + members.length, 0);
  const isTeam = typeof winners[0].id === "string";
  return (
    <div
      className={[
        "finale__winner",
        isDraw && "finale__winner--draw",
        isTeam && "finale__winner--team",
        isTeam && sets > 2 && "finale__winner--crowd",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <CompassRose className="finale__rose" />
      <p className="finale__crown" role="status">
        <svg viewBox="0 0 120 70" aria-hidden="true">
          <path d="M10 60 4 18l28 20L60 4l28 34 28-20-6 42z" />
          <path className="finale__crown-band" d="M10 60h100v8H10z" />
        </svg>
        {isDraw ? t("Remis! Zwyciężają") : t("Zwycięża")}
      </p>
      <div className="finale__champions">
        {winners.map((winner) => (
          <section className="finale__champion" key={winner.id} style={{ "--player": winner.color }}>
            <h2 className="finale__champion-name">{winner.name}</h2>
            <div className="finale__members">
              {winner.members.map((player) => (
                <div className="finale__member" key={player.id} style={{ "--player": player.color }}>
                  {isTeam && (
                    <p className="finale__member-name">
                      {player.name} <span>{rowOf(result, player.id).points.total}</span>
                    </p>
                  )}
                  <div className="finale__portraits">
                    {player.inventors.map(({ id, name }, i) => (
                      <figure key={id} style={{ "--i": i }}>
                        <img src={quality(portraitOf(name))} alt="" draggable={false} />
                        <figcaption>{inventorName(name)}</figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="finale__champion-points">
              <PointsToken points={rowOf(result, winner.id).points.total} />
              <span>{t("punktów zwycięstwa")}</span>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

// Finał gry: animowane podliczenie punktów, werbel, zwycięzca (gracz albo drużyna) z fanfarami
// i fajerwerkami.
// result: stan po ostatniej erze (snapshotEra), onWinner: chwila przed fanfarami,
// onDone: czas na ekran końcowy
export default function Finale({ players, result, onWinner, onDone }) {
  // rodzaje, za które nikt nic nie dostał, nie mają czego pokazać
  const entrants = entrantsOf(players);
  const kinds = POINT_KINDS.filter(({ key }) => result.rows.some(({ points }) => points[key] > 0));
  // 0: napis, 1..n: kolejne rodzaje punktów, n+1: werbel, n+2: zwycięzca
  const [step, setStep] = useState(0);
  const drums = kinds.length + 1;
  const isWinner = step > drums;
  const winners = entrants.filter(({ id }) => rowOf(result, id).place === 1);
  const buttonRef = useRef(null);
  const soundRef = useRef(null); // dźwięk bieżącego kroku, milknie przy pominięciu

  const enterStep = useEffectEvent(() => {
    if (isWinner) soundRef.current = playEffect(SOUNDS.fanfare);
    else if (step === drums) {
      onWinner();
      soundRef.current = playEffect(SOUNDS.drumRoll);
    } else if (step > 0) soundRef.current = playEffect(SOUNDS.scoreCount);
  });
  const leaveStep = useEffectEvent(() => {
    if (isWinner) onDone();
    else setStep(step + 1);
  });
  const stepTime = useEffectEvent(() => {
    if (isWinner) return WINNER;
    if (step === drums) return DRUMS;
    return step === 0 ? INTRO : KIND;
  });
  useEffect(() => {
    const enter = setTimeout(enterStep, 0);
    const leave = setTimeout(leaveStep, stepTime());
    return () => {
      clearTimeout(enter);
      clearTimeout(leave);
    };
  }, [step]);

  useEffect(() => buttonRef.current?.focus(), []);

  const skip = () => {
    soundRef.current?.pause();
    if (isWinner) {
      onDone();
      return;
    }
    if (step < drums) onWinner(); // w czasie werbla muzyka już cichnie
    setStep(drums + 1);
  };

  return (
    <div className="finale" data-overlay role="dialog" aria-modal="true" aria-label={t("Koniec gry")}>
      <WorldMap />
      {isWinner && (
        <Fireworks colors={[...winners.map(({ color }) => color), "#ffcf80", "#fff3d6", "#ff9d4d"]} />
      )}
      {isWinner ? (
        <Winner winners={winners} result={result} />
      ) : (
        <Scoring
          entrants={entrants}
          result={result}
          kinds={kinds}
          done={Math.min(step, kinds.length)}
          isDrumRoll={step === drums}
        />
      )}
      <button type="button" className="finale__next" ref={buttonRef} onClick={skip}>
        {isWinner ? t("Zobacz statystyki") : t("Pomiń")}
      </button>
    </div>
  );
}
