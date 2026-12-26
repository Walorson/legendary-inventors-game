import { useEffect, useRef, useState } from "react";
import { FONT_SIZES, useSettings } from "../settings";
import { t, textWidth } from "../i18n";

/* Wykresy ekranu końcowego (SVG). Każdy pokazuje graczy na przestrzeni er:
     columns: podpisy kolumn (ery), series: [{ id, name, color, values }].
   Najechanie albo strzałki na klawiaturze pokazują wartości wszystkich graczy w kolumnie. */

const HEIGHT_MIN = 150;
const TOP = 14;
const BOTTOM = 26;
const TICK_ROW = 16; // drugi rząd podpisów, gdy nazwy er nie mieszczą się w jednym
const LETTER = 7; // przybliżona szerokość litery podpisu (px)

// Rozmiar elementu na bieżąco
function useSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, size];
}

// Okrągłe wartości osi od 0, najwyżej 4 odstępy, zawsze liczby całkowite
function ticksTo(max) {
  const rough = Math.max(1, max / 4);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough && Number.isInteger(n));
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

// Ramka wykresu: rozmiar, podpisy er, wskazana kolumna i dymek. children: ({ width, bottom, active })
function ChartFrame({ label, columns, series, xAt, describe, children }) {
  const [ref, { width, height: measured }] = useSize();
  const height = Math.max(HEIGHT_MIN, measured);
  const [active, setActive] = useState(null);
  const positions = columns.map((_, i) => xAt(i, width));
  const { fontSize } = useSettings();
  const letter = LETTER * FONT_SIZES.find(({ value }) => value === fontSize).scale;
  // ciasno: co drugi podpis schodzi niżej
  const isTight = columns.some(
    (column, i) =>
      i > 0 &&
      ((textWidth(column) + textWidth(columns[i - 1])) / 2) * letter + 8 > positions[i] - positions[i - 1]
  );
  const bottom = height - BOTTOM - (isTight ? TICK_ROW : 0);

  const pointAt = (event) => {
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const distances = positions.map((position) => Math.abs(position - x));
    setActive(distances.indexOf(Math.min(...distances)));
  };
  const onKeyDown = (event) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move) return;
    event.preventDefault();
    setActive((i) => Math.min(columns.length - 1, Math.max(0, (i ?? -move) + move)));
  };

  return (
    <div
      className="end-chart__plot"
      ref={ref}
      tabIndex={0}
      role="group"
      aria-label={`${label}. ${t("Strzałki w lewo i w prawo zmieniają erę.")}`}
      onPointerMove={pointAt}
      onPointerLeave={() => setActive(null)}
      onFocus={(event) => event.target.matches(":focus-visible") && setActive(columns.length - 1)}
      onBlur={() => setActive(null)}
      onKeyDown={onKeyDown}
    >
      {width > 0 && (
        <svg width={width} height={height} aria-hidden="true">
          {/* południk każdej ery, żeby wykres był jak siatka mapy */}
          {positions.map((x, i) => (
            <line className="end-chart__grid" key={columns[i]} x1={x} x2={x} y1={TOP} y2={bottom} />
          ))}
          {children({ width, bottom, active })}
          {columns.map((column, i) => (
            <text
              className="end-chart__tick"
              key={column}
              // ostatni podpis nie wychodzi na ramkę
              x={Math.min(positions[i], width + 4 - (textWidth(column) * letter) / 2)}
              y={bottom + 19 + (isTight && i % 2 ? TICK_ROW : 0)}
              textAnchor="middle"
            >
              {column}
            </text>
          ))}
        </svg>
      )}
      {active !== null && (
        <div
          className="end-chart__tooltip"
          role="status"
          style={
            positions[active] > width / 2
              ? { right: width - positions[active] + 16 }
              : { left: positions[active] + 16 }
          }
        >
          <strong>{columns[active]}</strong>
          {[...series]
            .sort((a, b) => describe.order(a.values[active], b.values[active]))
            .map(({ id, name, color, values }) => (
              <span key={id} style={{ "--player": color }}>
                <b>{describe.text(values[active])}</b> {name}
              </span>
            ))}
        </div>
      )}
      <div className="end-chart__table">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th>{t("Gracz")}</th>
              {columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {series.map(({ id, name, values }) => (
              <tr key={id}>
                <th>{name}</th>
                {values.map((value, i) => (
                  <td key={columns[i]}>{value}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Grid({ ticks, y, left, right }) {
  return ticks.map((tick) => (
    <g key={tick}>
      <line className="end-chart__grid" x1={left} x2={right} y1={y(tick)} y2={y(tick)} />
      <text className="end-chart__tick" x={left - 8} y={y(tick) + 4} textAnchor="end">
        {tick}
      </text>
    </g>
  ));
}

const LEFT = 34;
const spread = (left, right) => (i, width, count) =>
  count === 1 ? (left + width - right) / 2 : left + (i * (width - left - right)) / (count - 1);

const most = { order: (a, b) => b - a, text: (value) => value };

// Punkty: linie od zera na starcie; na końcu linii wartość (jeśli nie nachodzi na inną)
export function PointsChart({ columns, series }) {
  const xAt = (i, width) => spread(LEFT + 8, 44)(i, width, columns.length);
  const ticks = ticksTo(Math.max(1, ...series.flatMap(({ values }) => values)));
  return (
    <ChartFrame label={t("Punkty po każdej erze")} columns={columns} series={series} xAt={xAt} describe={most}>
      {({ width, bottom, active }) => {
        const y = (value) => bottom - (value / ticks.at(-1)) * (bottom - TOP);
        const last = columns.length - 1;
        const labeled = [];
        for (const line of [...series].sort((a, b) => b.values[last] - a.values[last])) {
          const at = y(line.values[last]);
          if (labeled.every((other) => Math.abs(other.at - at) >= 15)) labeled.push({ line, at });
        }
        return (
          <>
            <Grid ticks={ticks} y={y} left={LEFT} right={width - 36} />
            {active !== null && (
              <line className="end-chart__cross" x1={xAt(active, width)} x2={xAt(active, width)} y1={TOP} y2={bottom} />
            )}
            {series.map(({ id, color, values }) => (
              <g key={id} style={{ "--player": color }}>
                <polyline
                  className="end-chart__line"
                  points={values.map((value, i) => `${xAt(i, width)},${y(value)}`).join(" ")}
                />
                {values.map((value, i) => (
                  <circle
                    className="end-chart__dot"
                    key={columns[i]}
                    cx={xAt(i, width)}
                    cy={y(value)}
                    r={i === active ? 6 : 4.5}
                  />
                ))}
              </g>
            ))}
            {labeled.map(({ line, at }) => (
              <text className="end-chart__value" key={line.id} x={xAt(last, width) + 11} y={at + 5}>
                {line.values[last]}
              </text>
            ))}
          </>
        );
      }}
    </ChartFrame>
  );
}

// Miejsca: tor każdego gracza, w kółku miejsce. Przy remisie numer jest ten sam,
// ale gracze stoją jeden pod drugim, żeby żaden nie zniknął.
export function PlacesChart({ columns, series }) {
  const xAt = (i, width) => spread(30, 82)(i, width, columns.length);
  const slotOf = (index, column) => {
    const own = series[index].values[column];
    return (
      series.filter(({ values }) => values[column] < own).length +
      series.slice(0, index).filter(({ values }) => values[column] === own).length
    );
  };
  const last = columns.length - 1;
  return (
    <ChartFrame
      label={t("Miejsce po każdej erze")}
      columns={columns}
      series={series}
      xAt={xAt}
      describe={{ order: (a, b) => a - b, text: (place) => `${place}.` }}
    >
      {({ width, bottom, active }) => {
        const y = (slot) => TOP + 10 + (slot * (bottom - TOP - 28)) / Math.max(1, series.length - 1);
        return (
          <>
            {active !== null && (
              <line className="end-chart__cross" x1={xAt(active, width)} x2={xAt(active, width)} y1={TOP - 8} y2={bottom} />
            )}
            {series.map(({ id, color, values }, index) => (
              <polyline
                className="end-chart__line"
                key={id}
                style={{ "--player": color }}
                points={values.map((_, i) => `${xAt(i, width)},${y(slotOf(index, i))}`).join(" ")}
              />
            ))}
            {series.map(({ id, name, color, values }, index) => (
              <g key={id} style={{ "--player": color }}>
                {values.map((place, i) => (
                  <g key={columns[i]} transform={`translate(${xAt(i, width)} ${y(slotOf(index, i))})`}>
                    <circle className="end-chart__dot" r={i === active ? 14 : 12} />
                    <text className="end-chart__place" y="5" textAnchor="middle">
                      {place}
                    </text>
                  </g>
                ))}
                <text className="end-chart__value" x={xAt(last, width) + 21} y={y(slotOf(index, last)) + 5}>
                  {name}
                </text>
              </g>
            ))}
          </>
        );
      }}
    </ChartFrame>
  );
}

// Słupki: ile czegoś przybyło w każdej erze
const BAR_MAX = 24;
const GAP = 2;

export function BarsChart({ label, columns, series }) {
  const band = (width) => (width - LEFT - 6) / columns.length;
  const xAt = (i, width) => LEFT + band(width) * (i + 0.5);
  const ticks = ticksTo(Math.max(1, ...series.flatMap(({ values }) => values)));
  return (
    <ChartFrame label={label} columns={columns} series={series} xAt={xAt} describe={most}>
      {({ width, bottom, active }) => {
        const y = (value) => bottom - (value / ticks.at(-1)) * (bottom - TOP - 8);
        const bar = Math.max(3, Math.min(BAR_MAX, (band(width) * 0.84) / series.length - GAP));
        const group = series.length * (bar + GAP) - GAP;
        return (
          <>
            <Grid ticks={ticks} y={y} left={LEFT} right={width} />
            {columns.map((column, i) => (
              <g className={active !== null && active !== i ? "end-chart__faded" : undefined} key={column}>
                {series.map(({ id, color, values }, s) => {
                  const x = xAt(i, width) - group / 2 + s * (bar + GAP);
                  const top = y(values[i]);
                  const r = Math.min(4, bottom - top, bar / 2);
                  return (
                    values[i] > 0 && (
                      <g key={id} style={{ "--player": color }}>
                        <path
                          className="end-chart__bar"
                          d={`M${x} ${bottom}V${top + r}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}V${bottom}z`}
                        />
                        {bar >= 13 && (
                          <text className="end-chart__cap" x={x + bar / 2} y={top - 5} textAnchor="middle">
                            {values[i]}
                          </text>
                        )}
                      </g>
                    )
                  );
                })}
              </g>
            ))}
          </>
        );
      }}
    </ChartFrame>
  );
}
