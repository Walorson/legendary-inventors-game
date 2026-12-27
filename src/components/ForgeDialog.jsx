import { useEffect, useEffectEvent, useRef, useState } from "react";
import ItemToken from "./ItemToken";
import PointsToken from "./PointsToken";
import { FLIPPED_UPGRADE, getItemLabel, getRecipes, upgradeLabel } from "./gameLogic";
import { fitWindow } from "./fitWindow";
import { SOUNDS, playEffect } from "../sounds";
import { FORGE_HITS, FORGE_TIME, isForgeKey } from "./forge";
import { particleFactor } from "../settings";
import { t } from "../i18n";
import "./ForgeDialog.css";

/* Kuźnia ulepszeń (funkcja eksperymentalna): przycisk w rogu panelu gracza i okno z przepisami.
   U góry przepisy możliwe z tego, co gracz ma, a niżej jego żetony, które można tu odwracać. */

const Anvil = () => (
  <>
    {/* stalowe kowadło na mosiężnej stopie, z rozżarzonym brzegiem */}
    <path className="smithy-art__horn" d="M5 57h29v17C20 74 9 68 5 57z" />
    <path className="smithy-art__body" d="M32 54h62v13c-11 1-19 5-21 12l6 7H42l6-7c-2-7-8-11-16-12z" />
    <path className="smithy-art__shine" d="M10 58.5h22M36 57.5h54" />
    <path className="smithy-art__foot" d="M36 86h48l5 9H31z" />
    <circle className="smithy-art__rivet" cx="42" cy="90.5" r="2" />
    <circle className="smithy-art__rivet" cx="78" cy="90.5" r="2" />
  </>
);
const Hammer = ({ className }) => (
  <g className={className}>
    <rect className="smithy-art__handle" x="47" y="24" width="7" height="42" rx="3" />
    <path className="smithy-art__head" d="M34 12h30l8 6v7l-8 5H34z" />
    <path className="smithy-art__band" d="M45 11h11v20H45z" />
  </g>
);

// Mosiężny kocioł z zębatym obrzeżem, w środku ogień i kowadło.
// Świeci mocniej, gdy z żetonów gracza da się coś wykuć
export function ForgeButton({ equipment, disabled, onOpen }) {
  const ready = !disabled && getRecipes(equipment).length > 0;
  return (
    <button
      type="button"
      className={`smithy-button ${ready ? "smithy-button--ready" : ""}`}
      aria-label={t("Kuźnia ulepszeń (klawisz C)")}
      title={t("Kuźnia ulepszeń (C)")}
      aria-haspopup="dialog"
      disabled={disabled}
      onClick={onOpen}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g className="smithy-button__rim">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#7a4818" strokeWidth="11" strokeDasharray="11.52 11.52" />
          <circle cx="50" cy="50" r="39" fill="#1b1210" stroke="#d99a3c" strokeWidth="7" />
          <circle cx="50" cy="50" r="41.5" fill="none" stroke="#ffe3a0" strokeWidth="1.5" />
          {Array.from({ length: 8 }, (_, i) => (
            <circle className="smithy-art__rivet" cx="50" cy="11" r="1.9" transform={`rotate(${i * 45} 50 50)`} key={i} />
          ))}
        </g>
        <g className="smithy-button__fire">
          <path d="M22 70c-2-14 7-17 7-29 7 5 9 10 9 16 4-6 5-14 11-21 3 9 11 13 11 22 3-3 5-6 5-10 9 7 13 14 12 22-6 9-15 13-27 13S28 79 22 70z" fill="#e2571e" />
          <path d="M33 72c-1-8 5-11 7-18 5 4 6 8 6 12 4-3 5-7 6-11 7 6 14 9 14 17-4 7-10 9-17 9s-13-3-16-9z" fill="#ffc04a" />
        </g>
        <g transform="translate(22 27) scale(0.56)">
          <Anvil />
          <Hammer className="smithy-button__hammer" />
        </g>
      </svg>
    </button>
  );
}

// Liczba 0-1 zawsze ta sama dla danego i: każda iskra leci gdzie indziej
const scatter = (i) => Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
const SPARKS = 16; // na jedno uderzenie

// Ciężki młot, który spada na kowadło z góry: trzonek leży poziomo, a obuch bije dołem
const Sledge = () => (
  <g className="smithy__hammer">
    <rect className="smithy-art__handle" x="58" y="12" width="82" height="8" rx="4" />
    <path className="smithy-art__band" d="M118 11h16v10h-16z" />
    <path className="smithy-art__head" d="M39 -4h26l3 6v28l-3 9H39l-3-9V2z" />
    <path className="smithy-art__band" d="M36 9h32v14H36z" />
    <circle className="smithy-art__rivet" cx="41" cy="16" r="2" />
    <circle className="smithy-art__rivet" cx="63" cy="16" r="2" />
  </g>
);

// Palenisko i efekty każdego uderzenia
const WorkEffects = () => {
  const sparks = Math.max(5, Math.round(SPARKS * particleFactor()));
  return (
    <>
      {FORGE_HITS.map((at, hit) => (
        <span className="smithy__hit" style={{ "--at": at, "--power": 0.7 + hit * 0.12 }} key={at} aria-hidden="true">
          <span className="smithy__flash" />
          <span className="smithy__wave" />
          {Array.from({ length: sparks }, (_, i) => {
            const n = hit * SPARKS + i;
            return (
              <span
                className="smithy__spark"
                style={{ "--angle": `${-172 + scatter(n) * 164}deg`, "--far": `${90 + scatter(n + 0.5) * 230}px` }}
                key={i}
              />
            );
          })}
        </span>
      ))}
      {Array.from({ length: Math.round(18 * particleFactor()) }, (_, i) => (
        <span
          className="smithy__ember"
          style={{ "--x": `${scatter(i + 70) * 460 - 230}px`, "--wait": scatter(i + 90) * 0.7 }}
          key={i}
          aria-hidden="true"
        />
      ))}
      {[-1, 0, 1].map((side) => (
        <span className="smithy__steam" style={{ "--side": side }} key={side} aria-hidden="true" />
      ))}
    </>
  );
};

const Token = ({ item }) => <ItemToken item={item} as="span" />;

// makeForged(wartość): wykuty żeton do pokazania; onForge([żeton, żeton]) od razu wykonuje ruch,
// a okno pokazuje jeszcze samo kucie i woła onClose
export default function ForgeDialog({ player, makeForged, onFlip, onForge, onClose }) {
  const windowRef = useRef(null);
  const [work, setWork] = useState(null); // to, co się właśnie kuje: { items, forged }
  const [hovered, setHovered] = useState(null); // id przepisu pod kursorem
  const recipes = getRecipes(player.equipment);
  const used = recipes.find(({ id }) => id === hovered)?.items ?? [];

  const finish = useEffectEvent(onClose);
  useEffect(() => {
    if (!work) return undefined;
    const timer = setTimeout(finish, FORGE_TIME);
    return () => clearTimeout(timer);
  }, [work]);

  useEffect(() => {
    windowRef.current?.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === "Escape" || isForgeKey(event)) finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const forge = ({ items, value }) => {
    setWork({ items, forged: makeForged(value) });
    playEffect(SOUNDS.forge);
    onForge(items);
  };

  return (
    <div
      className="smithy"
      data-overlay
      ref={fitWindow}
      style={{ "--player": player.color, "--forge-time": `${FORGE_TIME}ms` }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`smithy__window ${work ? "smithy__window--working" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="smithy-title"
        tabIndex={-1}
        ref={windowRef}
      >
        <header className="smithy__header">
          <h2 className="smithy__title" id="smithy-title">
            {t("Kuźnia ulepszeń")}
          </h2>
          <button type="button" className="smithy__close" aria-label={t("Zamknij")} title={t("Zamknij")} onClick={onClose}>
            ✕
          </button>
        </header>

        <div className="smithy__content" inert={work !== null}>
          {/* stałe miejsce na sześć przepisów, żeby okno nie skakało przy odwracaniu żetonów */}
          <div className="smithy__recipes" role="group" aria-label={t("Możliwe przepisy")}>
            {recipes.map((recipe) => (
              <button
                type="button"
                className="smithy__recipe"
                key={recipe.id}
                aria-label={t("Wykuj: {name}", { name: upgradeLabel(recipe.value) })}
                title={upgradeLabel(recipe.value)}
                data-own-sound
                onClick={() => forge(recipe)}
                onPointerEnter={() => setHovered(recipe.id)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(recipe.id)}
                onBlur={() => setHovered(null)}
              >
                {/* u góry to, co powstanie, i punkty za wykucie, niżej zużyte żetony */}
                <Token item={makeForged(recipe.value)} />
                <span className="smithy__points">
                  <PointsToken points={recipe.value} label={t("Punkty za wykucie")} />
                </span>
                <span className="smithy__parts">
                  <Token item={recipe.items[0]} />
                  <span aria-hidden="true">+</span>
                  <Token item={recipe.items[1]} />
                </span>
              </button>
            ))}
            {recipes.length === 0 && (
              <p className="smithy__empty">
                {t("Brak przepisów. Odwróć niżej dwa żetony: każdy odwrócony to ulepszenie {value}.", { value: FLIPPED_UPGRADE })}
              </p>
            )}
          </div>

          <section className="smithy__bench">
            <h3>{t("Twoje żetony")}</h3>
            <p>{t("Kliknij żeton, żeby go odwrócić. Wykutych (z młotkiem) nie można kuć dalej.")}</p>
            <ul>
              {player.equipment.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`smithy__token ${used.includes(item) ? "smithy__token--used" : ""}`}
                    disabled={item.forged}
                    aria-label={t("Odwróć: {name}", { name: getItemLabel(item) })}
                    onClick={() => onFlip(item)}
                  >
                    <Token item={item} />
                  </button>
                </li>
              ))}
            </ul>
            {player.equipment.length === 0 && <p className="smithy__empty">{t("Brak przedmiotów")}</p>}
          </section>
        </div>

        {work && (
          <div className="smithy__work" role="status" aria-label={t("Wykuwanie: {name}", { name: upgradeLabel(work.forged.value) })}>
            <span className="smithy__furnace" aria-hidden="true" />
            <svg className="smithy__anvil" viewBox="0 0 100 100" aria-hidden="true">
              <Anvil />
              <Sledge />
            </svg>
            <span className="smithy__metal smithy__metal--left"><Token item={work.items[0]} /></span>
            <span className="smithy__metal smithy__metal--right"><Token item={work.items[1]} /></span>
            <span className="smithy__metal smithy__metal--done"><Token item={work.forged} /></span>
            <WorkEffects />
          </div>
        )}
      </div>
    </div>
  );
}
