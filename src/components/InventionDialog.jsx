import { useEffect, useRef, useState } from "react";
import FitBox from "./FitBox";
import Planks, { PLANKS_FALL } from "./Planks";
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
  isBoarded,
} from "./gameLogic";
import { STATS } from "../data/stats";
import { fitWindow } from "./fitWindow";
import { SOUL_FLIGHT, SOUL_STAGGER, centerOf, launchSoul } from "./souls";
import "./InventionDialog.css";

import { quality } from "../images";
import { SOUNDS, playEffect, playVoice } from "../sounds";
import { t, tx } from "../i18n";

// Czasy animacji wkładania klocków (ms)
const MIN_SHOW = 1900; // okno zostaje co najmniej tyle po kliknięciu
const FADE_OUT = 800; // tyle samo co transition w .invention-dialog--closing

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Co dany wynalazca włoży: same niezerowe statystyki
function ContributionChips({ contribution }) {
  if (contributionSize(contribution) === 0) {
    return <span className="invention-dialog__none">{t("Nic tu nie wniesie")}</span>;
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
  // zabity dechami: gracz wybiera wynalazcę w ciemno, a deski odpadają po zatwierdzeniu
  const boarded = isBoarded(invention);
  const sealed = boarded && phase === "choose";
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

    // najpierw odpadają deski
    const wait = boarded ? PLANKS_FALL : 0;
    if (boarded) playEffect(SOUNDS.cardSlam);

    targets.forEach((target, n) => {
      const from = centerOf(stats[categories[n]] ?? source);
      const delay = wait + n * SOUL_STAGGER;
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
        wait + Math.max(0, SOUL_FLIGHT - SOUNDS.puttingBlocks.peak * 1000)
      )
    );

    const lastLanding = wait + SOUL_FLIGHT + (targets.length - 1) * SOUL_STAGGER;
    timers.push(setTimeout(() => setPhase("closing"), Math.max(MIN_SHOW, lastLanding + 450)));
    return () => timers.forEach(clearTimeout);
  }, [phase, player.color, boarded]);

  // Okno gaśnie, a potem gra przechodzi dalej
  useEffect(() => {
    if (phase !== "closing") return undefined;
    const timer = setTimeout(() => onPlaceRef.current(placementRef.current.inventor), FADE_OUT);
    return () => clearTimeout(timer);
  }, [phase]);

  const title = sealed ? t("Co jest pod deskami?") : inventionTitle(invention);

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
            {tx("Tura: <strong>{name}</strong>", { name: player.name })}
          </p>
          <h2 className="invention-dialog__title" id="invention-dialog-title">
            {title}
          </h2>
          <p className="invention-dialog__left">
            {sealed ? (
              t("Zobaczysz po włożeniu klocków")
            ) : (
              <>
                {t("Wolnych pól: {count}", { count: empty })} · {t("Za kartę:")}{" "}
                <PointsToken points={inventionPoints(invention)} />
              </>
            )}
          </p>
        </header>

        <div className="invention-dialog__body">
          <section className="invention-dialog__invention" aria-label={t("Wynalazek")}>
            <div className="invention-dialog__card" ref={cardRef}>
              <FitBox>
                <div className="boarded">
                  <InventionCard invention={invention} slots={slots} />
                  {boarded && <Planks open={!sealed} />}
                </div>
              </FitBox>
            </div>

            <div className="invention-dialog__shares">
              <h3 className="invention-dialog__label">{t("Udziały")}</h3>
              {shares.length === 0 ? (
                <p className="invention-dialog__none">{t("Nikt jeszcze nic nie włożył")}</p>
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

          <section className="invention-dialog__inventors" aria-label={t("Twoi wynalazcy")}>
            <h3 className="invention-dialog__label">{t("Wybierz wynalazcę")}</h3>
            <div className="invention-dialog__grid">
              {options.map(({ inventor, contribution, size }) => (
                <button
                  type="button"
                  key={inventor.id}
                  className="invention-dialog__inventor"
                  data-inventor={inventor.id}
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
                    <span className="invention-dialog__none">{t("Śpi – obudzi go kawa albo tura odpoczynku")}</span>
                  ) : sealed && size > 0 ? (
                    <span className="invention-dialog__none">{t("Coś tu włoży")}</span>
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
            {t("Anuluj")}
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
              ? t("Wkładanie klocków…")
              : selected && sealed
                ? t("Zerwij deski i zakończ turę")
                : selected
                ? t("Włóż klocki ({count}) i zakończ turę", { count: selected.size })
                : t("Wybierz wynalazcę")}
          </button>
        </footer>
      </div>

      {/* warstwa na lecące dusze, nad całym oknem */}
      <div className="souls" ref={layerRef} aria-hidden="true" />
    </div>
  );
}