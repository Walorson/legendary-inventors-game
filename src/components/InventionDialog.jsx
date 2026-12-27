import { useEffect, useRef, useState } from "react";
import FitBox from "./FitBox";
import BlindBlocks from "./BlindBlocks";
import PointsToken from "./PointsToken";
import InventionCard from "./InventionCard";
import InventorTile from "./InventorTile";
import {
  STAT_KEYS,
  buildSlots,
  canTry,
  contributionSize,
  emptySlots,
  getContribution,
  getShares,
  hideNeeds,
  inventionPoints,
  inventionTitle,
} from "./gameLogic";
import { STATS } from "../data/stats";
import { fitWindow } from "./fitWindow";
import { SOUL_FLIGHT, SOUL_STAGGER, centerOf, launchSoul } from "./souls";
import { noteSlots } from "./notes";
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

// Ile klocków i jaki udział ma tu każdy gracz
function Shares({ invention, players }) {
  const shares = getShares(invention);
  const ownerOf = (playerId) => players.find((player) => player.id === playerId);
  return (
    <div className="invention-dialog__shares">
      <h3 className="invention-dialog__label">{t("Udziały")}</h3>
      {shares.length === 0 ? (
        <p className="invention-dialog__none">{t("Nikt jeszcze nic nie włożył")}</p>
      ) : (
        <ul className="invention-dialog__share-list">
          {shares.map(({ playerId, count, share }) => (
            <li key={playerId} style={{ "--share-color": ownerOf(playerId)?.color }}>
              <span className="invention-dialog__share-name">{ownerOf(playerId)?.name}</span>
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
  );
}

// Okno wynalazku: aktywny gracz wybiera wynalazcę i wkłada klocki w jego kolorze
// onConfirm: ruch zatwierdzony (zaczyna się animacja), onPlace: klocki już włożone
// Eureka (invention.secret): wkłada się w ciemno, a zamiast pól wynalazku są notatki gracza
// (notes, onNote: patrz notes.js). Okno otwiera się wtedy także poza swoją turą (canAct: false)
export default function InventionDialog({
  invention, player, players, notes, canAct = true, onNote, onConfirm, onPlace, onClose,
}) {
  const { secret } = invention;
  const [brush, setBrush] = useState(player.id); // czyim kolorem stawia znaczniki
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

  const options = player.inventors.map((inventor) => {
    // w ciemno próbuje włożyć wszystko, co ma
    const contribution = secret ? inventor.stats : getContribution(invention, inventor.stats);
    return { inventor, contribution, size: contributionSize(contribution), able: canTry(invention, inventor) };
  });
  const selected = options.find((option) => option.inventor.id === selectedId);

  const slots = secret
    ? noteSlots(notes, colorOf)
    : buildSlots(
        invention,
        colorOf,
        selected && { contribution: selected.contribution, color: player.color }
      );
  const empty = emptySlots(invention).reduce((sum, count) => sum + count, 0);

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
    // Pola podglądu są w kolejności statystyk, więc przypisujemy im kategorie po kolei
    const categories = placement.contribution.flatMap((count, i) => Array(count).fill(i));
    // w ciemno: wszystkie klocki lecą do ikon swoich statystyk
    const icons = cardRef.current.querySelectorAll(".invention-card__icon");
    const targets = secret
      ? categories.map((category) => icons[category])
      : cardRef.current.querySelectorAll('[data-state="preview"]');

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
  }, [phase, player.color, secret]);

  // Okno gaśnie, a potem gra przechodzi dalej
  useEffect(() => {
    if (phase !== "closing") return undefined;
    const timer = setTimeout(() => onPlaceRef.current(placementRef.current.inventor), FADE_OUT);
    return () => clearTimeout(timer);
  }, [phase]);

  let confirmLabel = t("Wybierz wynalazcę");
  if (!canAct) confirmLabel = t("Poczekaj na swoją turę");
  else if (isBusy) confirmLabel = t("Wkładanie klocków…");
  else if (selected && secret) confirmLabel = t("Włóż w ciemno i zakończ turę");
  else if (selected) confirmLabel = t("Włóż klocki ({count}) i zakończ turę", { count: selected.size });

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
            {canAct
              ? tx("Tura: <strong>{name}</strong>", { name: player.name })
              : t("Poza swoją turą możesz robić notatki")}
          </p>
          <h2 className="invention-dialog__title" id="invention-dialog-title">
            {inventionTitle(invention)}
          </h2>
          <p className="invention-dialog__left">
            {secret ? t("Wolnych pól: {count}", { count: "?" }) : t("Wolnych pól: {count}", { count: empty })} · {t("Za kartę:")}{" "}
            <PointsToken points={inventionPoints(invention)} />
          </p>
        </header>

        <div className="invention-dialog__body">
          <section className="invention-dialog__invention" aria-label={t("Wynalazek")}>
            <div className="invention-dialog__card" ref={cardRef}>
              <FitBox>
                <InventionCard
                  invention={secret ? hideNeeds(invention) : invention}
                  slots={slots}
                  onSlotClick={secret ? (stat, index) => onNote(stat, index, brush) : undefined}
                />
              </FitBox>
            </div>

            {secret ? (
              <BlindBlocks
                invention={invention}
                playerId={player.id}
                players={players}
                brush={brush}
                onBrush={setBrush}
              />
            ) : (
              <Shares invention={invention} players={players} />
            )}
          </section>

          <section className="invention-dialog__inventors" aria-label={t("Twoi wynalazcy")}>
            <h3 className="invention-dialog__label">{t("Wybierz wynalazcę")}</h3>
            <div className="invention-dialog__grid">
              {options.map(({ inventor, contribution, able }) => (
                <button
                  type="button"
                  key={inventor.id}
                  className="invention-dialog__inventor"
                  data-inventor={inventor.id}
                  aria-pressed={inventor.id === selectedId}
                  disabled={inventor.asleep || !able || !canAct || isBusy}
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
            {canAct ? t("Anuluj") : t("Zamknij")}
          </button>
          <button
            type="button"
            className="invention-dialog__button invention-dialog__button--primary"
            disabled={!selected || !canAct || isBusy}
            onClick={() => {
              placementRef.current = selected;
              setPhase("placing");
              onConfirm();
            }}
          >
            {confirmLabel}
          </button>
        </footer>
      </div>

      {/* warstwa na lecące dusze, nad całym oknem */}
      <div className="souls" ref={layerRef} aria-hidden="true" />
    </div>
  );
}