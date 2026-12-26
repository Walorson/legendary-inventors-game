import { useEffect, useEffectEvent, useRef, useState } from "react";
import "./TeamIntro.css";
import introMusic from "../assets/intro/team-show.mp3";
import { particleFactor, volumeFactor } from "../settings";
import { quality } from "../images";
import { inventorName, t } from "../i18n";

/* Prezentacja drużyn przed grą, w steampunkowej fabryce: w tle kowale kują, koła zębate
   kręcą się i iskrzą, z kominów leci dym. Dla każdego gracza: plansza z nazwą gracza,
   po kolei jego wynalazcy (portret i nazwisko jak rozżarzony metal, przy położeniu
   sypią się iskry), cała drużyna razem w ogniu, a między graczami wybuch kuźni i VS.
   Klik / Enter / spacja: następny krok, Escape albo "Pomiń": od razu do gry. */

const images = import.meta.glob("../assets/inventors/**/*.jpg", {
  eager: true,
  import: "default",
});

const imageOf = (name) => {
  const path = Object.keys(images).find((p) => p.endsWith(`/${name.toLowerCase()}.jpg`));
  return images[path];
};

// Ile trwa każdy krok (ms): napis musi dać się przeczytać, ale całość nie może się dłużyć
const DURATION = {
  player: 1100,
  inventor: 1300,
  team: 1900,
  vs: 1000,
  go: 1000,
};

// Chwila, w której portret uderza o miejsce (ms od początku kroku): wtedy lecą iskry
const SLAM_AT = 380;
const TEAM_SLAM_AT = 260;
const TEAM_SLAM_STEP = 140;

// Kolejne kroki prezentacji
function buildSteps(players) {
  const steps = [];
  players.forEach((player, i) => {
    if (i > 0) steps.push({ type: "vs", player });
    steps.push({ type: "player", player });
    player.inventors.forEach((inventor, index) =>
      steps.push({ type: "inventor", player, inventor, index })
    );
    steps.push({ type: "team", player });
  });
  steps.push({ type: "go" });
  return steps;
}

// Muzyka prezentacji: gra tylko podczas intra i cichnie przy przejściu do gry
const MUSIC_VOLUME = 0.72; // 0.6 + 20%: soundtrack prezentacji gra głośniej
const MUSIC_FADE = 450; // tyle samo co opóźnienie onDone w finish()

// Gra od wejścia w prezentację; fadeOut = true ścisza ją płynnie, a po wyjściu z intra milknie
function useIntroMusic(fadeOut) {
  const audioRef = useRef(null);

  useEffect(() => {
    if (volumeFactor() === 0) return undefined;
    const audio = new Audio(introMusic);
    audio.loop = true;
    audio.volume = MUSIC_VOLUME * volumeFactor();
    audioRef.current = audio;
    audio.play().catch(() => {
      // przeglądarka nie pozwoliła grać: prezentacja idzie bez muzyki
    });
    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!fadeOut || !audio) return undefined;
    const startVolume = audio.volume;
    const startTime = performance.now();
    let frame;
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / MUSIC_FADE);
      audio.volume = startVolume * (1 - progress);
      if (progress < 1) frame = requestAnimationFrame(step);
      else audio.pause();
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [fadeOut]);
}

const random = (min, max) => min + Math.random() * (max - min);
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Iskry, żar i ogień (canvas nad tłem) ---------- */

// Rysuje cząstki i udostępnia przez forgeRef: burst(x, y, ile, siła) i setFire(true/false).
// Sam z siebie: żar unosi się z dołu, a koła zębate sypią iskrami w miejscu styku (.forge-contact).
function ForgeParticles({ forgeRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduced = reducedMotion();
    // jakość grafiki: mniej albo więcej iskier, żaru i ognia
    const amount = particleFactor();
    const particles = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = performance.now();
    let fire = false;
    let contactTimer = 0;
    let emberTimer = 0;

    const resize = () => {
      // niskie ustawienia: kanwa w zwykłej rozdzielczości zamiast podwójnej
      const ratio = amount < 1 ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const spark = (x, y, power = 1) => {
      const angle = random(-Math.PI, 0) + random(-0.5, 0.5);
      const speed = random(180, 620) * power;
      particles.push({
        type: "spark",
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        max: random(0.5, 1.3),
        size: random(1, 2.6),
      });
    };

    const ember = (x, y) =>
      particles.push({
        type: "ember",
        x,
        y,
        vx: random(-20, 20),
        vy: random(-70, -30),
        life: 0,
        max: random(2.5, 5),
        size: random(1, 2.6),
        phase: random(0, Math.PI * 2),
      });

    const flame = (x, y) =>
      particles.push({
        type: "flame",
        x,
        y,
        vx: random(-25, 25),
        vy: random(-260, -120),
        life: 0,
        max: random(0.7, 1.4),
        size: random(30, 80),
      });

    forgeRef.current = {
      burst(x, y, count = 60, power = 1) {
        if (reduced) return;
        for (let i = 0; i < count * amount; i++) spark(x, y, power);
      },
      setFire(on) {
        fire = on;
      },
    };

    const draw = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, width, height);

      if (!reduced) {
        // żar unoszący się z pieców
        emberTimer -= dt;
        if (emberTimer <= 0) {
          ember(random(0, width), height + 5);
          emberTimer = (fire ? 0.01 : 0.06) / amount;
        }
        // iskry z miejsca, w którym zazębiają się koła
        contactTimer -= dt;
        if (contactTimer <= 0) {
          for (const contact of document.querySelectorAll(".forge-contact")) {
            const r = contact.getBoundingClientRect();
            for (let i = 0; i < 5 * amount; i++) spark(r.left, r.top, 0.45);
          }
          contactTimer = random(0.25, 0.6);
        }
        // pożar: płomienie od dołu ekranu
        if (fire) for (let i = 0; i < 6 * amount; i++) flame(random(-40, width + 40), height + 30);
      }

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        const t = p.life / p.max;
        if (t >= 1 || p.y > height + 120) {
          particles.splice(i, 1);
          continue;
        }

        if (p.type === "spark") {
          p.px = p.x;
          p.py = p.y;
          p.vy += 900 * dt; // grawitacja
          p.vx *= 1 - dt * 0.8;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          // iskra stygnie: biała → żółta → pomarańczowa → czerwona
          const hue = 50 - t * 40;
          ctx.strokeStyle = `hsla(${hue}, 100%, ${90 - t * 45}%, ${1 - t})`;
          ctx.lineWidth = p.size;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.px - (p.x - p.px) * 1.5, p.py - (p.y - p.py) * 1.5);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else if (p.type === "ember") {
          p.x += (p.vx + Math.sin(p.life * 3 + p.phase) * 25) * dt;
          p.y += p.vy * dt;
          const alpha = Math.sin(t * Math.PI) * 0.9;
          ctx.fillStyle = `hsla(${30 - t * 15}, 100%, 60%, ${alpha})`;
          ctx.shadowColor = "#ff7a1a";
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const size = p.size * (1 - t * 0.6);
          const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
          gradient.addColorStop(0, `hsla(${50 - t * 45}, 100%, ${70 - t * 30}%, ${0.55 * (1 - t)})`);
          gradient.addColorStop(1, "hsla(10, 100%, 40%, 0)");
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      forgeRef.current = null;
    };
  }, [forgeRef]);

  return <canvas className="forge__particles" ref={canvasRef} aria-hidden="true" />;
}

/* ---------- Fabryka w tle ---------- */

// Koło zębate jako ścieżka SVG: zęby na obwodzie, otwór i piasta w środku
function gearPath(teeth, outer = 50, inner = 41, hole = 12) {
  const points = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    points.push([a - step * 0.28, inner], [a - step * 0.16, outer], [a + step * 0.16, outer], [a + step * 0.28, inner]);
  }
  const ring = points
    .map(([a, r], i) => `${i ? "L" : "M"}${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)}`)
    .join(" ");
  return `${ring} Z M${50 + hole} 50 A${hole} ${hole} 0 1 0 ${50 - hole} 50 A${hole} ${hole} 0 1 0 ${50 + hole} 50 Z`;
}

function Gear({ teeth, className, style }) {
  return (
    <svg className={`forge-gear ${className}`} viewBox="0 0 100 100" style={style} aria-hidden="true">
      <path d={gearPath(teeth)} fillRule="evenodd" />
      <circle cx="50" cy="50" r="30" className="forge-gear__ring" />
      {[0, 60, 120].map((angle) => (
        <rect key={angle} x="47" y="20" width="6" height="60" rx="2" transform={`rotate(${angle} 50 50)`} className="forge-gear__spoke" />
      ))}
      <circle cx="50" cy="50" r="7" className="forge-gear__hub" />
    </svg>
  );
}

// Kowal przy kowadle: ramię z młotem uderza w rozżarzony pręt, sypią się iskry
function Blacksmith({ className, delay }) {
  return (
    <div className={`forge-smith ${className}`} style={{ "--delay": `${delay}s` }} aria-hidden="true">
      <svg viewBox="0 0 160 140">
        {/* poświata z rozgrzanego pręta */}
        <ellipse cx="82" cy="96" rx="42" ry="20" className="forge-smith__glow" />
        {/* kowal */}
        <circle cx="30" cy="40" r="9" />
        <path d="M18 52 Q30 46 42 52 L46 96 L38 96 L36 130 L28 130 L27 100 L22 130 L14 130 L16 96 Z" />
        {/* fartuch */}
        <path d="M21 62 L41 62 L43 100 L19 100 Z" className="forge-smith__apron" />
        {/* ramię z młotem (obraca się wokół barku) */}
        <g className="forge-smith__arm">
          <path d="M33 54 L62 80 L58 85 L29 60 Z" />
          <rect x="56" y="74" width="5" height="22" rx="2" transform="rotate(-48 58 85)" className="forge-smith__handle" />
          <rect x="68" y="84" width="16" height="10" rx="1.5" transform="rotate(-48 76 89)" />
        </g>
        {/* kowadło i rozżarzony pręt */}
        <rect x="70" y="95" width="30" height="4" rx="2" className="forge-smith__hot" />
        <path d="M54 99 H116 L106 108 H96 V122 H110 V130 H58 V122 H72 V108 H62 Z" />
      </svg>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className="forge-smith__spark" style={{ "--a": `${-160 + i * 17}deg`, "--d": `${40 + (i % 3) * 22}px` }} />
      ))}
    </div>
  );
}

function Factory() {
  return (
    <div className="forge__factory" aria-hidden="true">
      {/* hala fabryczna: dachy piłokształtne, kominy, okna świecące od pieców */}
      <svg className="forge__skyline" viewBox="0 0 1000 320" preserveAspectRatio="none">
        <path
          className="forge__skyline-back"
          d="M0 320 V180 L60 150 V180 L120 150 V180 L180 150 V180 H230 V60 H255 V180 H300 V120 H420 V40 H448 V120 H520 V170 L580 140 V170 L640 140 V170 H700 V80 H722 V170 H780 V130 H880 V70 H902 V130 H1000 V320 Z"
        />
        <path
          className="forge__skyline-front"
          d="M0 320 V230 H90 V200 H170 V230 H260 L300 205 L340 230 H380 V190 H470 V230 H560 L600 210 L640 230 H720 V200 H820 V230 H1000 V320 Z"
        />
        {[
          [110, 245], [135, 245], [400, 205], [425, 205], [450, 205], [740, 215], [765, 215], [790, 215], [880, 250], [905, 250],
          [310, 140], [340, 140], [800, 150], [830, 150],
        ].map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="16" height="12" className="forge__window" style={{ "--i": i }} />
        ))}
      </svg>
      {/* dym z kominów (pozycje jak kominy na sylwetce) */}
      {[24.2, 43.4, 71.1, 89.1].map((left, i) => (
        <span key={left} className="forge__smoke" style={{ left: `${left}%`, "--i": i }}>
          <span />
          <span />
          <span />
        </span>
      ))}
    </div>
  );
}

function ForgeBackground() {
  return (
    <div className="forge" aria-hidden="true">
      <span className="forge__furnace" />
      <Factory />
      <Gear teeth={18} className="forge-gear--big" />
      <Gear teeth={12} className="forge-gear--a" />
      <Gear teeth={8} className="forge-gear--b" />
      <span className="forge-contact forge-contact--top" />
      <Gear teeth={14} className="forge-gear--c" />
      <Gear teeth={9} className="forge-gear--d" />
      <span className="forge-contact forge-contact--bottom" />
      <Blacksmith className="forge-smith--left" delay={0} />
      <Blacksmith className="forge-smith--right" delay={0.55} />
    </div>
  );
}

/* ---------- Rozżarzony metal: napis i portret ---------- */

// Napis wykuty z metalu: najpierw biało-żółty, rozżarzony, stygnie do mosiądzu
function HotText({ text, className = "" }) {
  return (
    <span className={`hot-text ${className}`} data-text={text}>
      {text}
    </span>
  );
}

// Portret w mosiężnej ramie z nitami; pojawia się rozżarzony do białości i stygnie.
// Pozycję uderzenia (iskry) bierze z elementu, więc dostaje ref.
function HotPortrait({ src, alt, portraitRef, burning = false, style }) {
  return (
    <span className={`hot-portrait ${burning ? "hot-portrait--burning" : ""}`} ref={portraitRef} style={style}>
      <span className="hot-portrait__frame">
        <img src={quality(src)} alt={alt} draggable={false} />
        <span className="hot-portrait__heat" />
      </span>
      {burning && (
        <span className="hot-portrait__flames" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} style={{ "--i": i }} />
          ))}
        </span>
      )}
    </span>
  );
}

// Iskry w chwili, gdy element uderza o miejsce
function useSparksOnSlam(forgeRef, elementRef, delay, count = 70, power = 1) {
  useEffect(() => {
    const timer = setTimeout(() => {
      const rect = elementRef.current?.getBoundingClientRect();
      if (!rect) return;
      // iskry sypią się spod dolnej krawędzi i z boków
      forgeRef.current?.burst(rect.left + rect.width / 2, rect.bottom - 6, count, power);
      forgeRef.current?.burst(rect.left + 8, rect.bottom - 10, count / 3, power * 0.7);
      forgeRef.current?.burst(rect.right - 8, rect.bottom - 10, count / 3, power * 0.7);
    }, delay);
    return () => clearTimeout(timer);
  }, [forgeRef, elementRef, delay, count, power]);
}

/* ---------- Kroki ---------- */

function PlayerStep({ player }) {
  return (
    <div className="intro-step intro-player">
      <span className="intro-player__label">{t("Drużyna")}</span>
      <HotText text={player.name} className="intro-player__name" />
      <span className="intro-plaque">{player.team}</span>
    </div>
  );
}

function InventorStep({ inventor, index, total, forgeRef }) {
  const portraitRef = useRef(null);
  useSparksOnSlam(forgeRef, portraitRef, SLAM_AT, 90, 1.1);

  return (
    <div className="intro-step intro-inventor">
      <span className="intro-inventor__count">
        {index + 1} / {total}
      </span>
      <HotPortrait src={imageOf(inventor.name)} alt={inventorName(inventor.name)} portraitRef={portraitRef} />
      <HotText text={inventorName(inventor.name)} className="intro-inventor__name" />
    </div>
  );
}

function TeamMember({ inventor, index, forgeRef }) {
  const portraitRef = useRef(null);
  useSparksOnSlam(forgeRef, portraitRef, TEAM_SLAM_AT + index * TEAM_SLAM_STEP, 40, 0.8);
  return (
    <li style={{ "--i": index }}>
      <HotPortrait
        src={imageOf(inventor.name)}
        alt={inventorName(inventor.name)}
        portraitRef={portraitRef}
        burning
        style={{ "--i": index }}
      />
      <span className="intro-team__name">{inventorName(inventor.name)}</span>
    </li>
  );
}

function TeamStep({ player, forgeRef }) {
  // cała drużyna w ogniu: płomienie od dołu ekranu na czas tego kroku
  useEffect(() => {
    const forge = forgeRef.current;
    forge?.setFire(true);
    return () => forge?.setFire(false);
  }, [forgeRef]);

  return (
    <div className="intro-step intro-team">
      <span className="intro-team__blaze" aria-hidden="true" />
      <HotText text={player.name} className="intro-team__title" />
      <span className="intro-plaque">{player.team}</span>
      <ul className="intro-team__list">
        {player.inventors.map((inventor, i) => (
          <TeamMember key={inventor.id} inventor={inventor} index={i} forgeRef={forgeRef} />
        ))}
      </ul>
    </div>
  );
}

// Wybuch kuźni na środku i wielkie VS z rozżarzonego metalu
function VersusStep({ forgeRef }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      const x = window.innerWidth / 2;
      const y = window.innerHeight / 2;
      forgeRef.current?.burst(x, y, 260, 1.6);
    }, 80);
    return () => clearTimeout(timer);
  }, [forgeRef]);

  return (
    <div className="intro-step intro-vs">
      <span className="intro-vs__flash" />
      <span className="intro-vs__wave" />
      <span className="intro-vs__wave intro-vs__wave--late" />
      <HotText text="VS" className="intro-vs__text" />
    </div>
  );
}

function GoStep({ forgeRef }) {
  const textRef = useRef(null);
  useSparksOnSlam(forgeRef, textRef, 300, 120, 1.2);
  return (
    <div className="intro-step intro-go">
      <span ref={textRef}>
        <HotText text={t("Do dzieła!")} className="intro-go__text" />
      </span>
      <span className="intro-go__sub">{t("Niech wygra najlepszy wynalazca")}</span>
    </div>
  );
}

/* ---------- Całość ---------- */

export default function TeamIntro({ players, onDone }) {
  const [steps] = useState(() => buildSteps(players));
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const forgeRef = useRef(null);
  const step = steps[index];
  useIntroMusic(leaving);

  const finish = () => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(onDone, 450);
  };

  const next = () => {
    if (index + 1 >= steps.length) finish();
    else setIndex(index + 1);
  };

  // Następny krok po czasie trwania bieżącego
  const advance = useEffectEvent(next);
  useEffect(() => {
    const timer = setTimeout(advance, DURATION[step.type]);
    return () => clearTimeout(timer);
  }, [index, step.type]);

  const onKey = useEffectEvent((event) => {
    if (event.key === "Escape") finish();
    else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      next();
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const color = step.player?.color ?? "#e0a84e";
  // podpisy na pasku: od którego kroku zaczyna się każda drużyna
  const sections = steps
    .map((entry, i) => ({ entry, i }))
    .filter(({ entry }) => entry.type === "player")
    .map(({ entry, i }) => ({ player: entry.player, from: i / steps.length }));
  const current = step.player?.id;

  return (
    <div
      className={`intro ${leaving ? "intro--leaving" : ""} ${step.type === "team" ? "intro--blazing" : ""}`}
      style={{ "--player": color }}
      onClick={next}
      role="presentation"
    >
      <ForgeBackground />
      <span className="intro__vignette" aria-hidden="true" />

      <div className="intro__stage" key={index} aria-live="polite">
        {step.type === "player" && <PlayerStep player={step.player} />}
        {step.type === "inventor" && (
          <InventorStep
            inventor={step.inventor}
            index={step.index}
            total={step.player.inventors.length}
            forgeRef={forgeRef}
          />
        )}
        {step.type === "team" && <TeamStep player={step.player} forgeRef={forgeRef} />}
        {step.type === "vs" && <VersusStep forgeRef={forgeRef} />}
        {step.type === "go" && <GoStep forgeRef={forgeRef} />}
      </div>

      {/* iskry i ogień nad wszystkim, ale pod paskiem pomijania */}
      <ForgeParticles forgeRef={forgeRef} />

      <div className="intro__hud">
        <span className="intro__track">
          <span className="intro__progress">
            <span style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
          </span>
          {/* która drużyna kiedy: małe podpisy nad paskiem */}
          {sections.map(({ player, from }) => (
            <span
              key={player.id}
              className={[
                "intro__section",
                player.id === current && "intro__section--current",
                index / steps.length > from && player.id !== current && "intro__section--done",
              ]
                .filter(Boolean)
                .join(" ")}
              style={{ left: `${from * 100}%`, "--player": player.color }}
            >
              {player.name} · {player.team}
            </span>
          ))}
        </span>
        <button
          type="button"
          className="intro__skip"
          onClick={(event) => {
            event.stopPropagation();
            finish();
          }}
        >
          {t("Pomiń")} <kbd>Esc</kbd>
        </button>
      </div>
    </div>
  );
}
