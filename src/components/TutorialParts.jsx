import { STATS } from "../data/stats";
import { INVENTIONS, PLAYABLE_ERAS, eraPool } from "../data/inventions";
import { quality } from "../images";
import ItemToken from "./ItemToken";
import PatentCard from "./PatentCard";
import { SequenceSteps } from "./SequenceSteps";
import { eraLabel, inventionPoints } from "./gameLogic";
import { sequencePoints } from "./sequences";
import { t } from "../i18n";

/* Rysunki w dymkach tutorialu */

// Cztery statystyki z ikonami
export function StatLegend() {
  return (
    <span className="tutorial-stats">
      {STATS.map(({ name, icon }) => (
        <span key={name}>
          <img src={quality(icon)} alt="" />
          {name}
        </span>
      ))}
    </span>
  );
}

// Lista żetonów z opisem: rows: [{ item, name, text }]
export function TokenLegend({ rows }) {
  return (
    <ul className="tutorial-tokens">
      {rows.map(({ item, name, text }) => (
        <li key={name}>
          <ItemToken item={{ ...item, name: t(item.name) }} as="span" />
          <span>
            <strong>{t(name)}</strong> {t(text)}
          </span>
        </li>
      ))}
    </ul>
  );
}

// Zdobyta karta: gdzie jest numer do sekwencji, a gdzie punkty. name: nazwa wynalazku
export function PatentLegend({ name, inventedBy }) {
  const invention = { ...INVENTIONS.find((entry) => entry.name === name), inventedBy };
  return (
    <span className="tutorial-patent">
      <PatentCard invention={invention} />
      <span>
        <strong>{t("Numer {number}", { number: invention.category })}</strong> {t("do sekwencji")}
      </span>
      <span>
        <strong>{t("{points} pkt", { points: inventionPoints(invention) })}</strong> {t("na koniec gry")}
      </span>
    </span>
  );
}

const card = (number) => ({ number, chain: false });
const chain = (number) => ({ number, chain: true });

function SequenceRow({ label, steps, children }) {
  const points = steps ? sequencePoints(steps) : 0;
  return (
    <li>
      <span className="tutorial-sequence__label">{label}</span>
      {steps ? <SequenceSteps steps={steps} /> : children}
      <strong>{t("{points} pkt", { points })}</strong>
    </li>
  );
}

// Jak łańcuch łączy sekwencję i jak dalej ją wydłuża kolejna karta
export function SequenceDemo() {
  return (
    <ul className="tutorial-sequence">
      <SequenceRow label={t("Twoje karty")}>
        <span className="sequence">
          <span className="sequence__step">0</span>
          <span className="sequence__step tutorial-sequence__gap">1</span>
          <span className="sequence__step tutorial-sequence__idle">2</span>
        </span>
      </SequenceRow>
      <SequenceRow label={t("z łańcuchem")} steps={[card(0), chain(1), card(2)]} />
      <SequenceRow label={t("i z kartą 3")} steps={[card(0), chain(1), card(2), card(3)]} />
    </ul>
  );
}

const average = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
const blocksOf = ({ requirements }) => requirements.reduce((sum, count) => sum + count, 0);

// Każda era: ile średnio klocków ma wynalazek i ile punktów daje jego karta
const ERA_ROWS = PLAYABLE_ERAS.map((era) => ({
  era,
  blocks: Math.round(average(eraPool(era).map(blocksOf))),
  points: inventionPoints({ era }),
}));

export function EraLadder() {
  return (
    <table className="tutorial-eras">
      <thead>
        <tr>
          <th>{t("Era")}</th>
          <th>{t("Klocki (średnio)")}</th>
          <th>{t("Karta")}</th>
        </tr>
      </thead>
      <tbody>
        {ERA_ROWS.map(({ era, blocks, points }) => (
          <tr key={era}>
            <th>{eraLabel(era)}</th>
            <td>
              <span className="tutorial-eras__blocks" style={{ "--blocks": blocks }} />
              {blocks}
            </td>
            <td>{t("{points} pkt", { points })}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
