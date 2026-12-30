import { useState } from "react";
import { BarsChart, PlacesChart, PointsChart } from "./EndCharts";
import WorldMap, { CompassRose } from "./WorldMap";
import { GameScene } from "./GameBackdrop";
import { eraLabel, teamLabel } from "./gameLogic";
import { inkOf } from "../data/playerColors";
import { POINT_KINDS, entrantsOf, gainedIn, rowOf } from "./gameStats";
import { formatClock } from "../gameClock";
import { t } from "../i18n";
import "./EndScreen.css";

// Kolumny tabeli za punktami: co gracz zrobił w całej grze
const DEEDS = [
  { key: "patents", get label() { return t("Patenty"); } },
  { key: "finished", get label() { return t("Dokończone wynalazki"); } },
  { key: "blocks", get label() { return t("Włożone klocki"); } },
  { key: "items", get label() { return t("Użyte żetony"); } },
  { key: "sent", teamOnly: true, get label() { return t("Wysłane gołębiem"); } },
];

// Ekran końcowy: klasyfikacja ze statystykami i wykresy z kolejnych er.
// rounds: stan po każdej erze (snapshotEra), startPoints: punkty każdego gracza na starcie
// (start z oświeconymi wynalazcami może je dawać)
// clock: zegar gry (gameClock.js), po finale już stoi: ile trwał mecz
// online: zamiast nowej gry powrót do pokoju, a obserwującego (spectator) do listy pokoi
// W trybie drużynowym klasyfikacja jest drużynowa, a pod każdą drużyną są jej gracze.
export default function EndScreen({ players, rounds, startPoints, clock, online = false, spectator = false, onReplay, onExit }) {
  const [deed, setDeed] = useState("items");
  const [matchTime] = useState(() => formatClock(clock.match.read() / 1000));
  const result = rounds.at(-1);
  const eras = rounds.map(({ era }) => eraLabel(era));

  const isTeamGame = players[0].group !== null;
  const deeds = DEEDS.filter(({ teamOnly }) => isTeamGame || !teamOnly);
  const byPlace = (list) =>
    list
      .map((entrant) => ({ entrant, row: rowOf(result, entrant.id) }))
      .sort((a, b) => a.row.place - b.row.place);
  const entrants = entrantsOf(players);
  const ranking = byPlace(entrants).flatMap(({ entrant, row }) =>
    isTeamGame
      ? [{ entrant, row, isTeam: true }, ...byPlace(entrant.members).map((member) => ({ ...member, isMember: true }))]
      : [{ entrant, row }]
  );
  const winners = entrants.filter(({ id }) => rowOf(result, id).place === 1);
  let winnerLabel = isTeamGame ? t("Zwycięska drużyna:") : t("Zwycięzca:");
  if (winners.length > 1) winnerLabel = t("Remis:");
  const winnerName = ({ name, members }) =>
    isTeamGame ? `${name} (${members.map((member) => member.name).join(", ")})` : name;
  const startOf = ({ members }) => members.reduce((sum, { id }) => sum + startPoints[id], 0);

  // jedna linia na gracza albo drużynę, a słupek zawsze na gracza; kolor zawsze ten sam co w grze
  const seriesOf = (list, valuesOf) =>
    list.map((entry) => ({ id: entry.id, name: entry.name, color: inkOf(entry.color), values: valuesOf(entry) }));

  const columns = [
    { key: "total", label: t("Punkty"), strong: true, valueOf: (row) => row.points.total },
    // kuźnia i Leonardo tylko wtedy, gdy ktoś ma z nich punkty
    ...POINT_KINDS.filter(({ key }) => !["forge", "leonardo"].includes(key) || result.rows.some(({ points }) => points[key] > 0))
      .map(({ key, short }) => ({ key, label: short, valueOf: (row) => row.points[key] })),
    ...deeds.map(({ key, label }) => ({ key, label, valueOf: (row) => row[key] })),
  ];
  const bestOf = (valueOf) => Math.max(...result.rows.map(valueOf));
  let again = t("Zagraj ponownie");
  if (spectator) again = t("Wróć do listy pokoi");
  else if (online) again = t("Wróć do pokoju");

  return (
    <div className="game end-screen">
      <GameScene />
      <WorldMap />
      <header className="end-screen__header">
        <CompassRose className="end-screen__rose" />
        <div className="end-screen__heading">
          <h1 className="end-screen__title">{t("Podsumowanie gry")}</h1>
          <p className="end-screen__winner">
            {winnerLabel}
            {" "}
            {winners.map(winnerName).join(", ")}
          </p>
          <p className="end-screen__time">{t("Czas gry: {time}", { time: matchTime })}</p>
        </div>
        <div className="end-screen__actions">
          <button type="button" onClick={onExit}>
            {t("Menu główne")}
          </button>
          <button type="button" className="end-screen__primary" onClick={onReplay} autoFocus>
            {again}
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
            {ranking.map(({ entrant, row, isTeam, isMember }) => (
              <tr
                key={entrant.id}
                className={[isTeam && "end-screen__team", isMember && "end-screen__member"].filter(Boolean).join(" ") || undefined}
                style={{ "--player": inkOf(entrant.color) }}
              >
                <td className="end-screen__place">{!isMember && `${row.place}.`}</td>
                <th scope="row">
                  {!isTeam && <span className="end-screen__key" />}
                  {entrant.name}
                </th>
                {columns.map(({ key, strong, valueOf }) => {
                  const value = valueOf(row);
                  const isBest = !isTeam && value > 0 && value === bestOf(valueOf);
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
            series={seriesOf(entrants, (entrant) => [
              startOf(entrant),
              ...rounds.map((round) => rowOf(round, entrant.id).points.total),
            ])}
          />
        </section>

        <section className="end-screen__panel map-sheet end-chart">
          <h2>{t("Miejsce po każdej erze")}</h2>
          <PlacesChart
            columns={eras}
            series={seriesOf(entrants, ({ id }) => rounds.map((round) => rowOf(round, id).place))}
          />
        </section>

        <section className="end-screen__panel map-sheet end-chart">
          <h2>
            <label htmlFor="end-deed">{t("W każdej erze:")}</label>
            <select id="end-deed" value={deed} onChange={(event) => setDeed(event.target.value)}>
              {deeds.map(({ key, label }) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
            </select>
          </h2>
          <BarsChart
            label={DEEDS.find(({ key }) => key === deed).label}
            columns={eras}
            series={seriesOf(players, ({ id }) => rounds.map((_, i) => gainedIn(rounds, i, id, deed)))}
          />
        </section>
      </div>

      <ul className="end-screen__legend map-sheet" aria-label={t("Kolory graczy na wykresach")}>
        {players.map(({ id, name, color, group }) => (
          <li key={id} style={{ "--player": inkOf(color) }}>
            <span className="end-screen__key" />
            {name}
            {isTeamGame && ` · ${teamLabel(group)}`}
          </li>
        ))}
      </ul>
    </div>
  );
}
