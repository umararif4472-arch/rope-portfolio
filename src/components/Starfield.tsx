/**
 * Starfield — the cosmic backdrop for the whole portfolio.
 * One fixed canvas, transform-free drawing: stars twinkle and drift
 * very slowly with scroll parallax. Performance rules:
 *  - star count scales with viewport, capped (mobile gets fewer)
 *  - devicePixelRatio capped at 1.5
 *  - pauses when the tab is hidden; static frame under reduced motion
 *  - pointer-events none, sits behind all content (z-0)
 */
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../store/useStore';

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  depth: number;
  gold: boolean;
}

export default function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let stars: Star[] = [];
    let raf = 0;
    let running = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const build = () => {
      const w = document.documentElement.clientWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const count = Math.min(190, Math.max(70, Math.floor((w * h) / 11000)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.3 + 0.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.9,
        depth: 0.25 + Math.random() * 0.75,
        gold: Math.random() < 0.16,
      }));
    };

    const draw = (t: number) => {
      const w = document.documentElement.clientWidth;
      const h = window.innerHeight;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const scroll = window.scrollY || 0;
      for (const s of stars) {
        const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(s.phase + t * 0.001 * s.speed));
        const y = (((s.y - scroll * 0.045 * s.depth) % h) + h) % h;
        ctx.globalAlpha = tw * (0.35 + s.depth * 0.65);
        ctx.fillStyle = s.gold ? '#e8c37a' : '#eaf2ff';
        ctx.beginPath();
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
        // a few bright stars get a tiny cross sparkle
        if (s.r > 1.45) {
          ctx.globalAlpha = tw * 0.5;
          ctx.fillRect(s.x - s.r * 3, y - 0.5, s.r * 6, 1);
          ctx.fillRect(s.x - 0.5, y - s.r * 3, 1, s.r * 6);
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (t: number) => {
      if (!running) return;
      draw(t);
      raf = requestAnimationFrame(loop);
    };

    build();
    if (prefersReducedMotion) {
      draw(0);
    } else {
      raf = requestAnimationFrame(loop);
    }

    const onResize = () => {
      build();
      if (prefersReducedMotion) draw(0);
    };
    const onVis = () => {
      if (prefersReducedMotion) return;
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return (
    <>
      {/* nebula washes — static radial gradients, no blur filters */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 45% at 85% -5%, rgba(23,92,79,0.34) 0%, rgba(5,10,20,0) 60%),' +
            'radial-gradient(ellipse 55% 40% at 8% 30%, rgba(217,154,43,0.10) 0%, rgba(5,10,20,0) 65%),' +
            'radial-gradient(ellipse 65% 45% at 90% 85%, rgba(38,64,120,0.28) 0%, rgba(5,10,20,0) 62%),' +
            'linear-gradient(180deg, #050a14 0%, #060d18 50%, #04080f 100%)',
        }}
      />
      <canvas
        ref={ref}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />
    </>
  );
}
