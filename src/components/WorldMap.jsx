import { INNER_SEAS, LANDS } from "../data/worldMap";
import "./WorldMap.css";

/* Stara mapa świata pod podsumowaniem gry: siatka południków, lądy z cieniowanym brzegiem
   i linie kursów rozchodzące się od róży wiatrów. */

const WIDTH = 1200;
const NORTH = 82;
const SOUTH = -58;

// Rzut Millera: kształty jak na mapach ściennych, bez rozdęcia biegunów
const miller = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * lat * Math.PI) / 180));
const SCALE = WIDTH / (2 * Math.PI);
const HEIGHT = Math.round((miller(NORTH) - miller(SOUTH)) * SCALE);
const xOf = (lon) => ((lon + 180) / 360) * WIDTH;
const yOf = (lat) => (miller(NORTH) - miller(lat)) * SCALE;

// Poszarpany brzeg: każdy odcinek łamie się w połowie, trochę w bok. "Losowość" zależy
// tylko od położenia, więc mapa jest zawsze taka sama.
const wobble = (x, y) => {
  const noise = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return noise - Math.floor(noise) - 0.5;
};
const roughen = (points) =>
  points.flatMap(([x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    const bend = wobble(x + nextX, y + nextY) * 0.42;
    return [
      [x, y],
      [(x + nextX) / 2 - (nextY - y) * bend, (y + nextY) / 2 + (nextX - x) * bend],
    ];
  });

const toPath = (shapes) =>
  shapes
    .map((shape) => {
      const outline = shape.map(([lon, lat]) => [xOf(lon), yOf(lat)]);
      const coast = roughen(roughen(roughen(outline)));
      return `M${coast.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}z`;
    })
    .join("");
const LAND_PATH = toPath(LANDS);
const SEA_PATH = toPath(INNER_SEAS);

const MERIDIANS = Array.from({ length: 23 }, (_, i) => -165 + i * 15);
const PARALLELS = [75, 60, 45, 30, 15, 0, -15, -30, -45];
const GRID_PATH =
  MERIDIANS.map((lon) => `M${xOf(lon)} 0V${HEIGHT}`).join("") +
  PARALLELS.map((lat) => `M0 ${yOf(lat).toFixed(1)}H${WIDTH}`).join("");

// Kursy od róż wiatrów na Atlantyku i Pacyfiku, jak na portolanach
const RHUMBS = [
  [-32, 18],
  [-150, -20],
  [78, -28],
]
  .flatMap(([lon, lat]) =>
    Array.from({ length: 16 }, (_, i) => {
      const angle = (i * Math.PI) / 8;
      return `M${xOf(lon)} ${yOf(lat)}l${(Math.cos(angle) * 1400).toFixed(0)} ${(Math.sin(angle) * 1400).toFixed(0)}`;
    })
  )
  .join("");

export default function WorldMap() {
  return (
    <svg
      className="world-map"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <path className="world-map__rhumbs" d={RHUMBS} />
      <path className="world-map__grid" d={GRID_PATH} />
      {/* brzeg: coraz węższe obrysy pod lądem, jak kreskowanie na sztychach */}
      {[13, 9, 5].map((width) => (
        <path className="world-map__shore" d={LAND_PATH} strokeWidth={width} key={width} />
      ))}
      <path className="world-map__land" d={LAND_PATH} />
      <path className="world-map__sea" d={SEA_PATH} />
    </svg>
  );
}

const POINTS = [
  // [kąt, długość, szerokość u nasady]: najpierw krótkie, na wierzchu cztery główne
  ...[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((angle) => [angle, 52, 5]),
  ...[45, 135, 225, 315].map((angle) => [angle, 68, 9]),
  ...[0, 90, 180, 270].map((angle) => [angle, 92, 12]),
];

// Róża wiatrów: każde ramię z jasną i ciemną połową
export function CompassRose({ className = "" }) {
  return (
    <svg className={`compass-rose ${className}`} viewBox="-110 -110 220 220" aria-hidden="true">
      <circle className="compass-rose__ring" r="76" />
      <circle className="compass-rose__ring" r="70" />
      {POINTS.map(([angle, length, width]) => (
        <g transform={`rotate(${angle})`} key={angle}>
          <path className="compass-rose__light" d={`M0 0L${-width} ${-width}L0 ${-length}z`} />
          <path className="compass-rose__dark" d={`M0 0L${width} ${-width}L0 ${-length}z`} />
        </g>
      ))}
      <circle className="compass-rose__hub" r="6" />
    </svg>
  );
}

// Koń gracza na końcu jego paska: czaprak ma kolor gracza
export function Horse() {
  return (
    <svg className="map-horse" viewBox="0 0 72 48" aria-hidden="true">
      <path className="map-horse__leg map-horse__leg--far map-horse__leg--back" d="M20 26L12 34L4 38" />
      <path className="map-horse__leg map-horse__leg--far map-horse__leg--front" d="M45 26L55 32L63 31" />
      <path className="map-horse__hair" d="M15 20C8 14 4 20 0 25c5-1 8 3 15 0z" />
      <path d="M14 22C15 15 25 14 33 16c8 1 11-2 15-6l6-6 2-4 3 4c4 3 8 7 9 11 0 3-3 4-5 2l-6-3c-1 6-4 11-7 14-5 4-12 3-18 2-6 1-12 2-16-1-3-2-3-5-2-7z" />
      <path className="map-horse__hair" d="M55 2C48 5 45 12 38 16c7 1 11-3 14-8z" />
      <path className="map-horse__cloth" d="M25 14.5q7 2.500 13 2l1.500 9q-7 2-13 0z" />
      <path className="map-horse__leg map-horse__leg--back" d="M19 27L13 36L6 42" />
      <path className="map-horse__leg map-horse__leg--front" d="M46 27L54 35L62 38" />
    </svg>
  );
}
