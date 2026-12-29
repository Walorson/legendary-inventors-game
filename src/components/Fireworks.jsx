import { useEffect, useEffectEvent, useRef } from "react";
import { particleFactor } from "../settings";
import { FIREWORKS, playEffect } from "../sounds";
import { reducedMotion } from "../utilities/reducedMotion";

const GRAVITY = 0.09;
const SPARKS = 90;

const random = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Fajerwerki na całym ekranie, dopóki komponent jest zamontowany.
// colors: kolory iskier. Przy wyłączonych animacjach nic nie rysuje.
export default function Fireworks({ colors }) {
  const canvasRef = useRef(null);
  const nextColor = useEffectEvent(() => pick(colors));

  useEffect(() => {
    if (reducedMotion()) return undefined;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    let rockets = [];
    let sparks = [];
    let frame = 0;
    let last = performance.now();
    let nextLaunch = last + 150;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const launch = () => {
      // środek zajmuje zwycięzca, więc rakiety częściej lecą po bokach
      const x = canvas.width * (Math.random() < 0.8 ? pick([random(0.06, 0.3), random(0.7, 0.94)]) : random(0.3, 0.7));
      const height = canvas.height * random(0.55, 0.85);
      rockets.push({
        x,
        y: canvas.height,
        vx: random(-0.8, 0.8),
        vy: -Math.sqrt(2 * GRAVITY * height),
        color: nextColor(),
      });
    };

    const explode = ({ x, y, color }) => {
      const count = Math.round(SPARKS * random(0.7, 1.2) * particleFactor());
      const speed = (canvas.height / 768) * random(3.6, 5.6);
      const second = nextColor();
      const isRing = Math.random() < 0.3;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const v = speed * (isRing ? random(0.94, 1) : Math.sqrt(Math.random()));
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v,
          color: i % 3 === 0 ? second : color,
          life: 1,
          fade: random(0.009, 0.017),
          size: random(1.4, 2.8),
        });
      }
      playEffect(pick(FIREWORKS), { volume: random(0.22, 0.5) });
    };

    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      // krok w klatkach 60 Hz; po powrocie z innej karty bez skoku
      const step = Math.min(3, (now - last) / 16.7);
      last = now;
      if (now > nextLaunch) {
        launch();
        nextLaunch = now + random(280, 800);
      }

      // poprzednia klatka gaśnie, więc iskry zostawiają smugi
      context.globalCompositeOperation = "destination-out";
      context.fillStyle = `rgba(0, 0, 0, ${1 - 0.8 ** step})`;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.globalCompositeOperation = "lighter";

      rockets = rockets.filter((rocket) => {
        rocket.x += rocket.vx * step;
        rocket.y += rocket.vy * step;
        rocket.vy += GRAVITY * step;
        if (rocket.vy > -0.8) {
          explode(rocket);
          return false;
        }
        context.fillStyle = "#ffe2ae";
        context.fillRect(rocket.x - 1.2, rocket.y - 1.2, 2.4, 6);
        return true;
      });

      const drag = 0.982 ** step;
      sparks = sparks.filter((spark) => {
        const { x, y } = spark;
        spark.vx *= drag;
        spark.vy = spark.vy * drag + GRAVITY * 0.55 * step;
        spark.x += spark.vx * step;
        spark.y += spark.vy * step;
        spark.life -= spark.fade * step;
        if (spark.life <= 0) return false;
        context.globalAlpha = spark.life;
        context.strokeStyle = spark.color;
        context.lineWidth = spark.size;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(spark.x, spark.y);
        context.stroke();
        return true;
      });
      context.globalAlpha = 1;
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas className="finale__fireworks" ref={canvasRef} aria-hidden="true" />;
}
