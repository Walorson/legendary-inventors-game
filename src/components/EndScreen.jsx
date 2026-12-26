import { useState } from "react";
import { BarsChart, PlacesChart, PointsChart } from "./EndCharts";
import WorldMap, { CompassRose } from "./WorldMap";
import { eraLabel } from "./gameLogic";
import { inkOf } from "../data/playerColors";
import { POINT_KINDS, gainedIn, rowOf } from "./gameStats";
import { t } from "../i18n";
import "./EndScreen.css";

// Kolumny tabeli za punktami: co gracz zrobił w całej grze
const DEEDS = [
  { key: "patents", get label() { return t("Patenty"); } },
  { key: "finished", get label() { return t("Dokończone wynalazki"); } },
  { key: "blocks", get label() { return t("Włożone klocki"); } },
  { key: "items", get label() { return t("Użyte żetony"); } },
];

// Ekran końcowy: klasyfikacja ze statystykami i wykresy z kolejnych er.
// rounds: stan po każdej erze (snapshotEra), startPoints: punkty każdego gracza na starcie
// (start z oświeconymi wynalazcami może je dawać)
// online: zamiast nowej gry powrót do pokoju
export default function EndScreen({ players, rounds, startPoints, online = false, onReplay, onExit }) {
  const [deed, setDeed] = useState("items");
  const result = rounds.at(-1);
  const eras = rounds.map(({ era }) => eraLabel(era));

  const ranking = players
    .map((player) => ({ player, row: rowOf(result, player.id) }))
    .sort((a, b) => a.row.place - b.row.place);
  const winners = ranking.filter(({ row }) => row.place === 1).map(({ player }) => player);

  // jedna linia albo słupek na gracza; kolor zawsze ten sam co w grze
  const seriesOf = (valuesOf) =>
    players.map(({ id, name, color }) => ({ id, name, color: inkOf(color), values: valuesOf(id) }));

  const columns = [
    { key: "total", label: t("Punkty"), strong: true, valueOf: (row) => row.points.total },
    ...POINT_KINDS.map(({ key, short }) => ({ key, label: short, valueOf: (row) => row.points[key] })),
    ...DEEDS.map(({ key, label }) => ({ key, label, valueOf: (row) => row[key] })),
  ];
  const bestOf = (valueOf) => Math.max(...result.rows.map(valueOf));

  return (
    <div className="game end-screen">
      <WorldMap />
      <header className="end-screen__header">
        <CompassRose className="end-screen__rose" />
        <div className="end-screen__heading">
          <h1 className="end-screen__title">{t("Podsumowanie gry")}</h1>
          <p className="end-screen__winner">
            {winners.length > 1 ? t("Remis:") : t("Zwycięzca:")}
            {" "}
            {winners.map(({ name }) => name).join(", ")}
          </p>
        </div>
        <div className="end-screen__actions">
          <button type="button" onClick={onExit}>
            {t("Menu główne")}
          </button>
          <button type="button" className="end-screen__primary" onClick={onReplay} autoFocus>
            {online ? t("Wróć do pokoju") : t("Zagraj ponownie")}
          </button>
        </div>
      </header>

      <section className="end-screen__panel map-sheet" aria-label={t("Porównanie graczy")}>
        <table className="end-screen__table">
          <thead>
            <tr>
              <th scope="col">{t("Miejsce")}</th>
              <th scope="col">{t("Gracz")}</th>
              {columns.map(({ key, label }) => (
                <th scope="col" key={key}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ranking.map(({ player, row }) => (
              <tr key={player.id} style={{ "--player": inkOf(player.color) }}>
                <td className="end-screen__place">{row.place}.</td>
                <th scope="row">
                  <span className="end-screen__key" />
                  {player.name}
                </th>
                {columns.map(({ key, strong, valueOf }) => {
                  const value = valueOf(row);
                  const isBest = value > 0 && value === bestOf(valueOf);
                  return (
                    <td
                      key={key}
                      className={[strong && "end-screen__total", isBest && "end-screen__best"]
                        .filter(Boolean)
                        .join(" ")}
                      title={isBest ? t("Najlepszy wynik") : undefined}
                    >
                      {value}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="end-screen__charts">
        <section className="end-screen__panel map-sheet end-chart">
          <h2>{t("Punkty po każdej erze")}</h2>
          <PointsChart
            columns={[t("Start"), ...eras]}
            series={seriesOf((id) => [startPoints[id], ...rounds.map((round) => rowOf(round, id).points.total)])}
          />
        </section>

        <section className="end-screen__panel map-sheet end-chart">
          <h2>{t("Miejsce po każdej erze")}</h2>
          <PlacesChart
            columns={eras}
            series={seriesOf((id) => rounds.map((round) => rowOf(round, id).place))}
          />
        </section>

        <section className="end-screen__panel map-sheet end-chart">
          <h2>
            <label htmlFor="end-deed">{t("W każdej erze:")}</label>
            <select id="end-deed" value={deed} onChange={(event) => setDeed(event.target.value)}>
              {DEEDS.map(({ key, label }) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
            </select>
          </h2>
          <BarsChart
            label={DEEDS.find(({ key }) => key === deed).label}
            columns={eras}
            series={seriesOf((id) => rounds.map((_, i) => gainedIn(rounds, i, id, deed)))}
          />
        </section>
      </div>

      <ul className="end-screen__legend map-sheet" aria-label={t("Kolory graczy na wykresach")}>
        {players.map(({ id, name, color }) => (
          <li key={id} style={{ "--player": inkOf(color) }}>
            <span className="end-screen__key" />
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
}
