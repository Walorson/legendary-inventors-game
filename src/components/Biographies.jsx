import { useEffect, useRef, useState } from "react";
import { biographyOf } from "../data/biographies";
import { TEAMS, TEAM_LABELS } from "../data/teams";
import { portraitOf, quality } from "../images";
import { SOUNDS, playEffect } from "../sounds";
import { MenuButton } from "./MenuControls";
import { inventorName, t } from "../i18n";
import "./Biographies.css";

/* Życiorysy w menu głównym: siatka portretów (po najechaniu nazwa i krótki opis),
   a po kliknięciu portret rozwija się w pełną biografię. Teksty: data/biographies.js */

// Od starożytności do XX wieku
const INVENTORS = [...TEAMS].reverse().flatMap((team) =>
  team.inventors.map(({ name }) => ({
    name,
    get era() {
      return TEAM_LABELS[team.name] ?? team.name;
    },
  }))
);

function Tile({ inventor, active, onPreview, onOpen }) {
  const { name, era } = inventor;
  return (
    <button
      type="button"
      className={`bios__tile ${active ? "bios__tile--active" : ""}`}
      aria-label={`${inventorName(name)}, ${era}`}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        playEffect(SOUNDS.menuHover);
        onPreview(inventor);
      }}
      onFocus={() => onPreview(inventor)}
      onClick={(event) => onOpen(inventor, event.currentTarget)}
    >
      <img src={quality(portraitOf(name))} alt="" />
      <span className="bios__era">{era}</span>
      <span className="bios__tile-name">{inventorName(name)}</span>
    </button>
  );
}

// Pełna biografia. origin: prostokąt klikniętego portretu, z którego się rozwija
function Story({ inventor, origin, onClose }) {
  const { name, era } = inventor;
  return (
    <article
      className="bios__story"
      aria-label={t("Życiorys: {name}", { name: inventorName(name) })}
      style={{
        "--from-top": `${origin.top}px`,
        "--from-right": `${origin.right}px`,
        "--from-bottom": `${origin.bottom}px`,
        "--from-left": `${origin.left}px`,
      }}
    >
      <div className="bios__backdrop" aria-hidden="true">
        <img src={quality(portraitOf(name))} alt="" />
      </div>
      <div className="bios__text">
        <p className="bios__eyebrow">{era}</p>
        <h2 className="bios__name">{inventorName(name)}</h2>
        {/* tabIndex: długi tekst da się przewijać też strzałkami */}
        <div className="bios__scroll" tabIndex={0} role="region" aria-label={t("Biografia")}>
          {biographyOf(name).story.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
        <div className="bios__back">
          <MenuButton autoFocus onClick={onClose}>
            {t("Wróć")}
          </MenuButton>
        </div>
      </div>
    </article>
  );
}

export default function Biographies({ onBack }) {
  const rootRef = useRef(null);
  const [preview, setPreview] = useState(INVENTORS[0]);
  // otwarta biografia: { inventor, origin, tile }
  const [opened, setOpened] = useState(null);

  const open = (inventor, tile) => {
    const box = rootRef.current.getBoundingClientRect();
    const rect = tile.getBoundingClientRect();
    setPreview(inventor);
    setOpened({
      inventor,
      tile,
      origin: {
        top: Math.max(0, rect.top - box.top),
        right: Math.max(0, box.right - rect.right),
        bottom: Math.max(0, box.bottom - rect.bottom),
        left: Math.max(0, rect.left - box.left),
      },
    });
  };

  // po zamknięciu klawiatura wraca na ten sam portret
  const lastTile = useRef(null);
  useEffect(() => {
    if (opened) lastTile.current = opened.tile;
    else lastTile.current?.focus({ preventScroll: true });
  }, [opened]);

  // Escape: z biografii do siatki, z siatki do menu
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      if (opened) setOpened(null);
      else onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opened, onBack]);

  return (
    <main className="bios" ref={rootRef}>
      <div className="bios__browse menu-screen" inert={opened !== null}>
        <h1 className="menu-screen__heading">{t("Życiorysy")}</h1>
        <div className="bios__list">
          <div className="bios__grid">
            {INVENTORS.map((inventor) => (
              <Tile
                key={inventor.name}
                inventor={inventor}
                active={inventor === preview}
                onPreview={setPreview}
                onOpen={open}
              />
            ))}
          </div>
        </div>
        <aside className="bios__info">
          <div className="bios__summary" key={preview.name}>
            <p className="bios__eyebrow">{preview.era}</p>
            <h2 className="bios__name">{inventorName(preview.name)}</h2>
            <p className="bios__short">{biographyOf(preview.name).short}</p>
            <p className="bios__hint">{t("Kliknij portret, aby przeczytać życiorys")}</p>
          </div>
          <MenuButton onClick={onBack}>{t("Wróć")}</MenuButton>
        </aside>
      </div>
      {opened && (
        <Story inventor={opened.inventor} origin={opened.origin} onClose={() => setOpened(null)} />
      )}
    </main>
  );
}
