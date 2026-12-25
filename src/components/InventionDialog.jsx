import { useEffect, useRef, useState } from "react";
import FitBox from "./FitBox";
import PointsToken from "./PointsToken";
import InventionCard from "./InventionCard";
import InventorTile from "./InventorTile";
import {
  STAT_KEYS,
  buildSlots,
  contributionSize,
  emptySlots,
  getContribution,
  getShares,
  inventionPoints,
  inventionTitle,
} from "./gameLogic";
import { STATS } from "../data/stats";
import { fitWindow } from "./fitWindow";
import "./InventionDialog.css";

import { quality } from "../images";
import { SOUNDS, playEffect, playVoice } from "../sounds";

// Czasy animacji wkładania klocków (ms)
const SOUL_FLIGHT = 950; // lot jednej duszy
const SOUL_STAGGER = 120; // odstęp między kolejnymi duszami
const MIN_SHOW = 1900; // okno zostaje co najmniej tyle po kliknięciu
const FADE_OUT = 800; // tyle samo co transition w .invention-dialog--closing

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Punkt na krzywej Béziera (start → łuk w górę → cel)
const bezier = (a, c, b, t) => (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t ** 2 * b;
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const centerOf = (element) => {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

// Wypuszcza jedną duszę: świecącą kulę z ogonem z kilku blednących kopii
function launchSoul(layer, from, to, color, delay, onLand) {
  const control = {
    x: (from.x + to.x) / 2 + (Math.random() - 0.5) * 160,
    y: Math.min(from.y, to.y) - 90 - Math.random() * 90,
  };
  const steps = 16;
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const t = easeInOut(i / steps);
    const x = bezier(from.x, control.x, to.x, t);
    const y = bezier(from.y, control.y, to.y, t);
    const scale = 0.5 + Math.sin((i / steps) * Math.PI) * 0.8;
    return {
      transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`,
      opacity: i === 0 ? 0 : i === steps ? 0.2 : 1,
    };
  });

  const TRAIL = 5;
  for (let k = 0; k < TRAIL; k++) {
    const soul = document.createElement("span");
    soul.className = `invention-dialog__soul${k > 0 ? " invention-dialog__soul--trail" : ""}`;
    soul.style.setProperty("--soul", color);
    soul.style.setProperty("--trail", String(1 - k / TRAIL));
    layer.appendChild(soul);

    const animation = soul.animate(frames, {
      duration: SOUL_FLIGHT,
      delay: delay + k * 38,
      easing: "linear",
      fill: "both",
    });
    animation.onfinish = () => {
      soul.remove();
      if (k === 0) onLand();
    };
  }
}

// Co dany wynalazca włoży: same niezerowe statystyki
function ContributionChips({ contribution }) {
  if (contributionSize(contribution) === 0) {
    return <span className="invention-dialog__none">Nic tu nie wniesie</span>;
  }
  return (
    <span className="invention-dialog__chips">
      {contribution.map((count, i) =>
        count > 0 ? (
          <span className="invention-dialog__chip" key={STATS[i].name} title={STATS[i].name}>
            <img src={quality(STATS[i].icon)} alt={STATS[i].name} />+{count}
          </span>
        ) : null
      )}
    </span>
  );
}

// Okno wynalazku: aktywny gracz wybiera wynalazcę i wkłada klocki w jego kolorze
// onConfirm: ruch zatwierdzony (zaczyna się animacja), onPlace: klocki już włożone
export default function InventionDialog({ invention, player, players, onConfirm, onPlace, onClose }) {
  const [selectedId, setSelectedId] = useState(null);
  const [phase, setPhase] = useState("choose"); // "choose" | "placing" | "closing"
  const dialogRef = useRef(null);
  const layerRef = useRef(null);
  const cardRef = useRef(null);
  // Wybór zapamiętany w chwili kliknięcia "Włóż klocki", żeby animacja nie startowała ponownie
  const placementRef = useRef(null);
  const onPlaceRef = useRef(onPlace);

  useEffect(() => {
    onPlaceRef.current = onPlace;
  }, [onPlace]);

  const colorOf = (playerId) => players.find((p) => p.id === playerId)?.color;
  const nameOf = (playerId) => players.find((p) => p.id === playerId)?.name;

  const options = player.inventors.map((inventor) => {
    const contribution = getContribution(invention, inventor.stats);
    return { inventor, contribution, size: contributionSize(contribution) };
  });
  const selected = options.find((option) => option.inventor.id === selectedId);

  const slots = buildSlots(
    invention,
    colorOf,
    selected && { contribution: selected.contribution, color: player.color }
  );
  const empty = emptySlots(invention).reduce((sum, count) => sum + count, 0);
  const shares = getShares(invention);

  useEffect(() => {
    dialogRef.current?.querySelector(".invention-dialog__inventor:not(:disabled)")?.focus();
  }, []);

  // W trakcie animacji okna nie da się zamknąć
  const isBusy = phase !== "choose";
  const cancel = () => {
    if (!isBusy) onClose();
  };

  useEffect(() => {
    if (isBusy) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isBusy, onClose]);

  // Dusze lecą ze statystyk wynalazcy do pól, które zapełnia
  useEffect(() => {
    const placement = placementRef.current;
    if (phase !== "placing" || !placement) return undefined;
    const timers = [];

    if (prefersReducedMotion()) {
      timers.push(setTimeout(() => setPhase("closing"), 300));
      return () => timers.forEach(clearTimeout);
    }

    const source = dialogRef.current.querySelector(
      '.invention-dialog__inventor[aria-pressed="true"]'
    );
    // pola statystyk z Stat.jsx; karta wynalazcy ma je w innej kolejności niż wynalazek,
    // więc szukamy ich po kluczu, a nie po pozycji
    const stats = STAT_KEYS.map((key) => source.querySelector(`.stat[data-stat="${key}"]`));
    const targets = cardRef.current.querySelectorAll('[data-state="preview"]');

    // Pola podglądu są w kolejności statystyk, więc przypisujemy im kategorie po kolei
    const categories = placement.contribution.flatMap((count, i) => Array(count).fill(i));

    targets.forEach((target, n) => {
      const from = centerOf(stats[categories[n]] ?? source);
      const delay = n * SOUL_STAGGER;
      // pole lekko drga, zanim dusza doleci
      target.classList.add("invention-card__slot--awaiting");
      launchSoul(layerRef.current, from, centerOf(target), player.color, delay, () => {
        target.classList.remove("invention-card__slot--awaiting");
        target.classList.add("invention-card__slot--landed");
      });
    });

    // klocki wpadają do wynalazku: dźwięk tuż przed wylądowaniem pierwszej duszy
    // (najgłośniejszy moment nagrania trafia w lądowanie)
    timers.push(
      setTimeout(
        () => playEffect(SOUNDS.puttingBlocks),
        Math.max(0, SOUL_FLIGHT - SOUNDS.puttingBlocks.peak * 1000)
      )
    );

    const lastLanding = SOUL_FLIGHT + (targets.length - 1) * SOUL_STAGGER;
    timers.push(setTimeout(() => setPhase("closing"), Math.max(MIN_SHOW, lastLanding + 450)));
    return () => timers.forEach(clearTimeout);
  }, [phase, player.color]);

  // Okno gaśnie, a potem gra przechodzi dalej
  useEffect(() => {
    if (phase !== "closing") return undefined;
    const timer = setTimeout(() => onPlaceRef.current(placementRef.current.inventor), FADE_OUT);
    return () => clearTimeout(timer);
  }, [phase]);

  const title = inventionTitle(invention);

  return (
    <div
      className={[
        "invention-dialog",
        isBusy && "invention-dialog--placing",
        phase === "closing" && "invention-dialog--closing",
      ]
        .filter(Boolean)
        .join(" ")}
      data-overlay
      ref={fitWindow}
      onClick={(event) => {
        if (event.target === event.currentTarget) cancel();
      }}
    >
      <div
        className="invention-dialog__window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invention-dialog-title"
        ref={dialogRef}
        style={{ "--player": player.color, "--players": players.length }}
      >
        <header className="invention-dialog__header">
          <p className="invention-dialog__turn">
            Tura: <strong>{player.name}</strong>
          </p>
          <h2 className="invention-dialog__title" id="invention-dialog-title">
            {title}
          </h2>
          <p className="invention-dialog__left">
            Wolnych pól: {empty} · Za kartę:{" "}
            <PointsToken points={inventionPoints(invention)} />
          </p>
        </header>

        <div className="invention-dialog__body">
          <section className="invention-dialog__invention" aria-label="Wynalazek">
            <div className="invention-dialog__card" ref={cardRef}>
              <FitBox>
                <InventionCard invention={invention} slots={slots} />
              </FitBox>
            </div>

            <div className="invention-dialog__shares">
              <h3 className="invention-dialog__label">Udziały</h3>
              {shares.length === 0 ? (
                <p className="invention-dialog__none">Nikt jeszcze nic nie włożył</p>
              ) : (
                <ul className="invention-dialog__share-list">
                  {shares.map(({ playerId, count, share }) => (
                    <li key={playerId} style={{ "--share-color": colorOf(playerId) }}>
                      <span className="invention-dialog__share-name">{nameOf(playerId)}</span>
                      <span className="invention-dialog__share-bar">
                        <span style={{ width: `${share * 100}%` }} />
                      </span>
                      <span className="invention-dialog__share-value">
                        {Math.round(share * 100)}% · {count}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="invention-dialog__inventors" aria-label="Twoi wynalazcy">
            <h3 className="invention-dialog__label">Wybierz wynalazcę</h3>
            <div className="invention-dialog__grid">
              {options.map(({ inventor, contribution, size }) => (
                <button
                  type="button"
                  key={inventor.id}
                  className="invention-dialog__inventor"
                  aria-pressed={inventor.id === selectedId}
                  disabled={inventor.asleep || size === 0 || isBusy}
                  data-own-sound
                  onClick={() => {
                    // wybrany wynalazca mruczy "hmm" (męskie albo damskie)
                    playVoice(inventor.name);
                    setSelectedId(inventor.id);
                  }}
                >
                  <span className="invention-dialog__inventor-card">
                    <InventorTile inventor={inventor} />
                  </span>
                  {inventor.asleep ? (
                    <span className="invention-dialog__none">Śpi – obudzi go kawa albo tura odpoczynku</span>
                  ) : (
                    <ContributionChips contribution={contribution} />
                  )}
                </button>
              ))}
            </div>
          </section>
        </div>

        <footer className="invention-dialog__footer">
          <button
            type="button"
            className="invention-dialog__button"
            onClick={cancel}
            disabled={isBusy}
          >
            Anuluj
          </button>
          <button
            type="button"
            className="invention-dialog__button invention-dialog__button--primary"
            disabled={!selected || isBusy}
            onClick={() => {
              placementRef.current = selected;
              setPhase("placing");
              onConfirm();
            }}
          >
            {isBusy
              ? "Wkładanie klocków…"
              : selected
                ? `Włóż klocki (${selected.size}) i zakończ turę`
                : "Wybierz wynalazcę"}
          </button>
        </footer>
      </div>

      {/* warstwa na lecące dusze, nad całym oknem */}
      <div className="invention-dialog__souls" ref={layerRef} aria-hidden="true" />
    </div>
  );
}