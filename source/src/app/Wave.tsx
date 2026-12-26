import { useEffect, useRef } from 'react';

// Project a folded surface onto the hero grid. Only draw again on resize or theme change.
export default function Wave({ light }: { light: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext('2d')!;
    const draw = () => {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(el.clientWidth * d);
      el.height = Math.round(el.clientHeight * d);
      ctx.setTransform(el.width / 820, 0, 0, el.height / 340, 0, 0);
      const bell = (x: number, w: number) => Math.exp((-x * x) / (w * w));
      function point(x: number, t: number) {
        const y =
          181 +
          107 * t -
          (137 - 28 * t) * bell(x - 385 - 165 * t, 100 + 20 * t) +
          30 * bell(x - 540 - 113 * t, 86) -
          (71 + 68 * t) * bell(x - 716 - 60 * t, 103) -
          46 * t * bell(x - 168, 86) +
          15 * Math.sin(x / 76 + t * 3.7);
        return y;
      }
      const line = light ? '213,73,15' : '255,99,37';
      const hot = light ? '235,81,20' : '255,178,104';
      for (const [x, y] of [
        [201, 96],
        [486, 56],
        [695, 225],
        [322, 264],
        [604, 138],
      ]) {
        ctx.strokeStyle = 'rgba(' + line + ',0.54)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - 4, y);
        ctx.lineTo(x + 4, y);
        ctx.moveTo(x, y - 4);
        ctx.lineTo(x, y + 4);
        ctx.stroke();
      }
      for (let i = 0; i <= 50; i++) {
        const t = i / 50;
        const glow = bell(t - 0.06, 0.19) + 0.88 * bell(t - 0.87, 0.18);
        ctx.beginPath();
        for (let x = 0; x < 825; x += 3) ctx.lineTo(x, point(x, t));
        ctx.strokeStyle = 'rgba(' + line + ',' + (0.09 + 0.26 * glow) + ')';
        ctx.lineWidth = 0.64;
        ctx.stroke();
        for (let j = 0; j < 173; j++) {
          const x = j * 5 + 26 * t;
          const y = point(x, t);
          const peak = bell(x - 385 - 165 * t, 120) + bell(x - 716 - 60 * t, 116);
          const strength = 0.38 + 0.33 * glow + 0.3 * peak;
          ctx.beginPath();
          ctx.arc(x, y, 0.51 + 0.68 * strength, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + (peak * glow > 0.53 ? hot : line) + ',' + strength + ')';
          ctx.fill();
        }
      }
    };
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    draw();
    return () => observer.disconnect();
  }, [light]);
  return (
    <div className="art" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
