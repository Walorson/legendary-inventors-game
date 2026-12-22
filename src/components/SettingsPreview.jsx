import { useEffect, useState } from "react";
import FitBox from "./FitBox";
import InventionCard from "./InventionCard";
import InventorCard from "./InventorCard";
import PatentCard from "./PatentCard";
import { eraLabel, inventionTitle } from "./gameLogic";
import { Era, Invention } from "../model/Invention";
import { TEAMS } from "../data/teams";
import "./SettingsPreview.css";

/* Podgląd w opcjach: kilka prawdziwych elementów gry (karty wynalazków, wynalazców, patenty,
   opisy), żeby było widać, co zmienia rozmiar czcionki i jakość grafiki.
   Co kilka sekund pokazuje inny zestaw. */

const SLIDE_TIME = 4500;

const STAT_NAMES = ["Elektryczność", "Chemia", "Mechanika", "Matematyka"];
const STAT_KEYS = ["electricity", "chemistry", "mechanics", "math"];

// Wynalazki z gry (te same wymagania co w puli w Game.jsx); patent "przypisany" do wynalazcy dla przykładu
const sample = (name, era, requirements, patentedBy) =>
  Object.assign(new Invention(name, era, requirements), { patentedBy });

const INVENTIONS = [
  sample("fire", Era.prehistory, [0, 2, 1, 0], "Archimedes"),
  sample("glass", Era.anquity, [0, 4, 1, 0], "Hypatia"),
  sample("writing", Era.anquity, [0, 1, 0, 4], "Ada Lovelace"),
  sample("bow", Era.prehistory, [0, 0, 3, 0], "James Watt"),
  sample("millstone", Era.anquity, [0, 0, 4, 1], "Nikola Tesla"),
  sample("ceramics", Era.prehistory, [0, 3, 1, 0], "Isaac Newton"),
];

// Wynalazcy z drużyn: [drużyna, wynalazca]
const INVENTORS = TEAMS.flatMap((team) => team.inventors.slice(0, 2).map((inventor) => [team, inventor]));

const requirementText = (invention) =>
  invention.requirements
    .map((count, i) => (count ? `${STAT_NAMES[i]} ${count}` : null))
    .filter(Boolean)
    .join(" · ");

function InventionDescription({ invention }) {
  return (
    <div className="settings-preview__text">
      <span className="settings-preview__eyebrow">{eraLabel(invention.era)}</span>
      <strong className="settings-preview__name">{inventionTitle(invention)}</strong>
      <span className="settings-preview__body">Potrzeba: {requirementText(invention)}</span>
    </div>
  );
}

function InventorDescription({ team, inventor }) {
  return (
    <div className="settings-preview__text">
      <span className="settings-preview__eyebrow">Drużyna {team.name}</span>
      <strong className="settings-preview__name">{inventor.name}</strong>
      <span className="settings-preview__body">
        {STAT_KEYS.map((key, i) => `${STAT_NAMES[i]} ${inventor.stats[key]}`).join(" · ")}
      </span>
    </div>
  );
}

// Zestawy elementów: każdy to 2–3 rzeczy z gry naraz
function slides(index) {
  const invention = INVENTIONS[index % INVENTIONS.length];
  const other = INVENTIONS[(index + 3) % INVENTIONS.length];
  const [team, inventor] = INVENTORS[index % INVENTORS.length];

  return [
    {
      title: "Wynalazek i patent",
      content: (
        <>
          <div className="settings-preview__card">
            <FitBox>
              <InventionCard invention={invention} />
            </FitBox>
          </div>
          <div className="settings-preview__row">
            <div className="settings-preview__patent">
              <PatentCard invention={invention} />
            </div>
            <InventionDescription invention={invention} />
          </div>
        </>
      ),
    },
    {
      title: "Wynalazca",
      content: (
        <>
          <div className="settings-preview__row">
            <div className="settings-preview__inventor">
              <FitBox>
                <InventorCard inventor={inventor} team={team.color} />
              </FitBox>
            </div>
            <InventorDescription team={team} inventor={inventor} />
          </div>
          <div className="settings-preview__card">
            <FitBox>
              <InventionCard invention={other} />
            </FitBox>
          </div>
        </>
      ),
    },
    {
      title: "Patenty i opisy",
      content: (
        <>
          <div className="settings-preview__row">
            <div className="settings-preview__patent">
              <PatentCard invention={invention} />
            </div>
            <div className="settings-preview__patent">
              <PatentCard invention={other} />
            </div>
          </div>
          <div className="settings-preview__row">
            <InventionDescription invention={other} />
            <InventorDescription team={team} inventor={inventor} />
          </div>
        </>
      ),
    },
  ];
}

export default function SettingsPreview() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setStep((current) => current + 1), SLIDE_TIME);
    return () => clearInterval(timer);
  }, []);

  const all = slides(Math.floor(step / 3));
  const slide = all[step % all.length];

  return (
    <aside className="settings-preview" aria-label="Podgląd ustawień">
      <header className="settings-preview__header">
        <span>Podgląd</span>
        <span className="settings-preview__title">{slide.title}</span>
      </header>
      <div className="settings-preview__stage" key={step}>
        {slide.content}
      </div>
      <div className="settings-preview__dots" aria-hidden="true">
        {all.map((entry, i) => (
          <span key={entry.title} data-active={i === step % all.length} />
        ))}
      </div>
    </aside>
  );
}
