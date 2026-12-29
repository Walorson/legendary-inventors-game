import { useEffect, useRef } from "react";
import { WHEEL } from "./gameLogic";
import { POCKET_ANGLE, SPIN_TIME, TRACK, flightAt } from "./casino";
import { portraitOf, quality } from "../images";
import upgradeIcon from "../assets/items/upgrade.svg";

/* Koło ruletki. W każdej erze to samo koło (przegródki, linie, piłka), ale z czego innego zrobione:
   kolory są w CasinoWheel.css, a obręcz i środek rysują tu RIMS i HUBS.
   Rysunek jest w jednostkach promienia: środek (0, 0), obręcz sięga 54. */

const around = (count, draw) =>
  Array.from({ length: count }, (_, i) => (
    <g transform={`rotate(${(i * 360) / count})`} key={i}>
      {draw(i)}
    </g>
  ));
// Liczba 0–1 zawsze ta sama dla danego i, żeby kamienie były nierówne, ale nie skakały
const scatter = (i) => Math.abs(Math.sin(i * 91.7 + 13.1) * 43758.5453) % 1;

const RIMS = {
  // prehistoria: krąg z kamieni
  1: () =>
    around(20, (i) => (
      <ellipse
        className="wheel__stone"
        cx="0"
        cy={-50.2 + scatter(i) * 0.8}
        rx={7.4 + scatter(i + 40) * 1.4}
        ry={3.7 + scatter(i + 80) * 0.9}
        transform={`rotate(${scatter(i + 9) * 14 - 7} 0 -50)`}
        style={{ filter: `brightness(${0.78 + scatter(i + 20) * 0.45})` }}
      />
    )),
  // starożytność: marmur z meandrem
  2: () => around(32, () => <path className="wheel__meander" d="M-4.9 -47.8V-52.4H2.9V-49H-1.7V-50.6" />),
  // średniowiecze: dębowa obręcz okuta żelazem
  3: () => (
    <>
      {around(8, () => (
        <rect className="wheel__strap" x="-3.4" y="-54" width="6.8" height="8" rx="0.8" />
      ))}
      {around(32, (i) => (
        <circle className="wheel__stud" cx="0" cy="-50" r={i % 4 === 0 ? 1.5 : 0.9} />
      ))}
    </>
  ),
  // nowożytność: mosiężna podziałka astrolabium
  4: () =>
    around(72, (i) => (
      <path className="wheel__tick" d={`M0 -53.4V${i % 6 === 0 ? -47.4 : -51}`} strokeWidth={i % 6 === 0 ? 0.8 : 0.4} />
    )),
  // współczesność: mahoń, chrom i żarówki
  5: () =>
    around(24, (i) => (
      <circle className="wheel__bulb" cx="0" cy="-50" r="1.7" style={{ animationDelay: `${(i % 2) * 0.6}s` }} />
    )),
  // przyszłość: świecące segmenty
  6: () => (
    <>
      <g className="wheel__orbit">
        {around(6, () => (
          <path className="wheel__neon" d="M-19 -47.7A51.3 51.3 0 0 1 19 -47.7" />
        ))}
      </g>
      <g className="wheel__orbit wheel__orbit--back">
        {around(12, () => (
          <path className="wheel__neon wheel__neon--thin" d="M-7 -53.1A53.5 53.5 0 0 1 7 -53.1" />
        ))}
      </g>
    </>
  ),
};

const HUBS = {
  // odcisk dłoni w ochrze
  1: () => (
    <g className="wheel__hand">
      <ellipse cx="0" cy="4.5" rx="5.6" ry="5.8" />
      {[[-5.2, -3.5, -14], [-1.9, -6.6, -4], [1.8, -6.6, 4], [5.1, -4, 14]].map(([x, y, turn]) => (
        <ellipse cx={x} cy={y} rx="1.55" ry="5.4" transform={`rotate(${turn} ${x} ${y})`} key={x} />
      ))}
      <ellipse cx="-8.4" cy="3.4" rx="1.6" ry="4.6" transform="rotate(-50 -8.4 3.4)" />
    </g>
  ),
  // wieniec laurowy wokół słońca
  2: () => (
    <>
      {around(18, () => (
        <ellipse className="wheel__leaf" cx="0" cy="-13.4" rx="1.9" ry="4" transform="rotate(38 0 -13.4)" />
      ))}
      {around(12, () => (
        <path className="wheel__ray" d="M-1.2 -4.6L0 -8.6L1.2 -4.6z" />
      ))}
      <circle className="wheel__ray" r="4.4" />
    </>
  ),
  // gotycka rozeta
  3: () => (
    <>
      {around(8, () => (
        <circle className="wheel__rose" cx="0" cy="-10.6" r="4.3" />
      ))}
      <path className="wheel__cross" d="M-1.7 -6.5h3.4v4.8h4.8v3.4h-4.8v4.8h-3.4v-4.8h-4.8v-3.4h4.8z" />
    </>
  ),
  // róża wiatrów
  4: () => (
    <>
      <circle className="wheel__circle" r="12.5" />
      {around(4, () => (
        <path className="wheel__point wheel__point--minor" d="M0 -11.5L2.2 -2.2L0 0L-2.2 -2.2z" transform="rotate(45)" />
      ))}
      {around(4, () => (
        <>
          <path className="wheel__point" d="M0 -16.5L2.9 -2.9L0 0z" />
          <path className="wheel__point wheel__point--dark" d="M0 -16.5L-2.9 -2.9L0 0z" />
        </>
      ))}
    </>
  ),
  // chromowany uchwyt
  5: () => (
    <>
      {around(4, () => (
        <>
          <rect className="wheel__chrome" x="-1.2" y="-15" width="2.4" height="13" rx="1.2" />
          <circle className="wheel__chrome" cx="0" cy="-15" r="2.3" />
        </>
      ))}
      <circle className="wheel__chrome" r="5.6" />
      <circle className="wheel__shine" cx="-1.6" cy="-1.8" r="1.6" />
    </>
  ),
  // rdzeń energii
  6: () => (
    <>
      {[16, 11.5].map((r) => (
        <polygon
          className="wheel__hex"
          points={Array.from({ length: 6 }, (_, i) => `${r * Math.cos((i * Math.PI) / 3)},${r * Math.sin((i * Math.PI) / 3)}`).join(" ")}
          key={r}
        />
      ))}
      <circle className="wheel__core" r="5.4" />
    </>
  ),
};

const [OUTER, INNER] = [39.5, 20];
const point = (radius, degrees) => {
  const angle = (degrees * Math.PI) / 180;
  return `${(radius * Math.sin(angle)).toFixed(3)} ${(-radius * Math.cos(angle)).toFixed(3)}`;
};
const HALF = POCKET_ANGLE / 2;
const WEDGE = `M${point(INNER, -HALF)}L${point(OUTER, -HALF)}A${OUTER} ${OUTER} 0 0 1 ${point(OUTER, HALF)}L${point(INNER, HALF)}A${INNER} ${INNER} 0 0 0 ${point(INNER, -HALF)}z`;

// Co jest w przegródce: nagroda albo Galileusz
const Prize = ({ kind }) => {
  if (kind === "double") {
    return (
      <text className="wheel__double" x="0" y="-32.2" textAnchor="middle">
        ×2
      </text>
    );
  }
  return (
    <>
      <circle className="wheel__medal" cx="0" cy="-34.2" r="4.1" />
      {kind === "token" ? (
        <image href={upgradeIcon} x="-3.3" y="-37.5" width="6.6" height="6.6" />
      ) : (
        // sama twarz: z całego portretu w tej wielkości nic by nie było widać
        <image
          href={quality(portraitOf("Galileo Galilei"))}
          x="-9"
          y="-41"
          width="18"
          height="24"
          preserveAspectRatio="xMidYMin slice"
          clipPath="url(#wheel-face)"
        />
      )}
    </>
  );
};

// spin: { id, pocket } albo null, gdy koło czeka (kręci się wtedy powoli). Po SPIN_TIME piłka leży
// w przegródce; still: bez animacji
export default function CasinoWheel({ era, spin, still = false }) {
  const rotorRef = useRef(null);
  const ballRef = useRef(null);
  const angle = useRef(0); // kąt, na którym koło ostatnio stało
  const { id = null, pocket = null } = spin ?? {};

  useEffect(() => {
    const started = performance.now();
    const from = angle.current;
    let frame;
    const draw = (wheel, ball, radius) => {
      angle.current = wheel % 360;
      rotorRef.current.setAttribute("transform", `rotate(${wheel})`);
      ballRef.current.setAttribute("transform", `rotate(${ball}) translate(0 ${-radius})`);
    };
    const step = (now) => {
      if (id === null) {
        // koło na luzie: piłka powoli krąży po torze
        const time = still ? 0 : (now - started) / 1000;
        draw(from + time * 6, -time * 26, TRACK);
      } else {
        const part = still ? 1 : Math.min(1, (now - started) / SPIN_TIME);
        const { wheel, ball, radius } = flightAt(part, pocket, from);
        draw(wheel, ball, radius);
        if (part === 1) return;
      }
      if (!still) frame = requestAnimationFrame(step);
    };
    step(started);
    return () => cancelAnimationFrame(frame);
  }, [id, pocket, still]);

  const Rim = RIMS[era] ?? RIMS[5];
  const Hub = HUBS[era] ?? HUBS[5];
  return (
    <svg className="wheel" data-era={era} viewBox="-55 -55 110 110" aria-hidden="true">
      <clipPath id="wheel-face">
        <circle cx="0" cy="-34.2" r="3.7" />
      </clipPath>
      <circle className="wheel__rim" r="50.4" />
      <Rim />
      <circle className="wheel__bowl" r="46.8" />
      <circle className="wheel__track" r={TRACK} />
      <g ref={rotorRef}>
        {WHEEL.map((kind, i) => (
          <g transform={`rotate(${(i + 0.5) * POCKET_ANGLE})`} key={i}>
            {/* przegrane na zmianę w dwóch kolorach, jak czarne i czerwone */}
            <path className="wheel__pocket" data-kind={kind} data-alt={i % 2 === 1 || undefined} d={WEDGE} />
            <Prize kind={kind} />
          </g>
        ))}
        {around(WHEEL.length, () => (
          <path className="wheel__line" d={`M0 ${-INNER}V${-OUTER - 0.8}`} />
        ))}
        <circle className="wheel__edge" r={OUTER} />
        <circle className="wheel__hub" r={INNER} />
        <Hub />
      </g>
      <g ref={ballRef}>
        <circle className="wheel__shadow" cx="0.5" cy="0.7" r="2.3" />
        <circle className="wheel__ball" r="2.2" />
        <circle className="wheel__glint" cx="-0.7" cy="-0.8" r="0.6" />
      </g>
    </svg>
  );
}
