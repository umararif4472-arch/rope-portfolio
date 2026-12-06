/**
 * DotPortrait — Umar's CLEAR photo with a living layer of golden light
 * dots over it (the front-page effect from the reel he shared): the
 * photo stays fully visible while thousands of tiny lights, sampled from
 * the photo's own brightness, twinkle on top of him. The card turns in
 * 3D toward the visitor's cursor and the light layer parallaxes against
 * the photo, so it feels deep; a tap bursts the lights outward and they
 * settle back. Canvas 2D, no extra dependencies. Dots only exist on
 * Umar himself — the white studio background is masked out by flood
 * fill, so no dust floats on the backdrop.
 */
import { useEffect, useRef, useState } from 'react';

const SRC = '/portrait-dots-v1.jpg'; // sampled for the light dots
const CUTOUT = '/portrait-cutout-v1.webp'; // the visible photo, background removed
const GRID = 120; // sampling resolution (GRID x GRID cells max)
const BG_THRESHOLD = 0.8; // luminance above this can be background

type Dot = {
  nx: number; // 0..1 across the photo
  ny: number; // 0..1 down the photo
  l: number; // luminance 0..1
  phase: number; // twinkle phase
  bx: number; // burst direction x
  by: number; // burst direction y
  burst: number; // burst distance factor
};

function buildDots(img: HTMLImageElement): Dot[] {
  const c = document.createElement('canvas');
  c.width = GRID;
  c.height = GRID;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  // Two-step downscale keeps the subject edge tight (a single big jump
  // smears edges and leaves halo cells).
  const mid = document.createElement('canvas');
  mid.width = 360;
  mid.height = 360;
  const mctx = mid.getContext('2d');
  if (!mctx) return [];
  mctx.drawImage(img, 0, 0, 360, 360);
  ctx.drawImage(mid, 0, 0, GRID, GRID);
  const data = ctx.getImageData(0, 0, GRID, GRID).data;
  const lum = new Float32Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i++) {
    lum[i] =
      (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) /
      255;
  }
  // Flood fill from the borders through bright cells = studio backdrop.
  const isBg = new Uint8Array(GRID * GRID);
  const stack: number[] = [];
  const seed = (idx: number) => {
    if (!isBg[idx] && lum[idx] > BG_THRESHOLD) {
      isBg[idx] = 1;
      stack.push(idx);
    }
  };
  for (let x = 0; x < GRID; x++) {
    seed(x);
    seed((GRID - 1) * GRID + x);
  }
  for (let y = 0; y < GRID; y++) {
    seed(y * GRID);
    seed(y * GRID + GRID - 1);
  }
  while (stack.length) {
    const idx = stack.pop() as number;
    const x = idx % GRID;
    const y = (idx / GRID) | 0;
    if (x > 0) seed(idx - 1);
    if (x < GRID - 1) seed(idx + 1);
    if (y > 0) seed(idx - GRID);
    if (y < GRID - 1) seed(idx + GRID);
  }
  const dots: Dot[] = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const idx = y * GRID + x;
      if (isBg[idx]) continue;
      const nx = x / (GRID - 1);
      const ny = y / (GRID - 1);
      const ang = Math.atan2(ny - 0.45, nx - 0.5);
      dots.push({
        nx,
        ny,
        l: lum[idx],
        phase: Math.random() * Math.PI * 2,
        bx: Math.cos(ang),
        by: Math.sin(ang),
        burst: 0.3 + Math.random() * 0.9,
      });
    }
  }
  return dots;
}

export default function DotPortrait() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dotsRef = useRef<Dot[]>([]);
  const stateRef = useRef({
    rx: 0,
    ry: 0,
    trx: 0,
    try_: 0,
    pointerSeen: false,
    lastPointer: 0,
    burstStart: -1,
  });
  const [failed, setFailed] = useState(false);
  const [imgSrc, setImgSrc] = useState(CUTOUT);

  useEffect(() => {
    const img = new Image();
    img.src = SRC;
    img.onload = () => {
      dotsRef.current = buildDots(img);
    };
    img.onerror = () => setFailed(true);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const card = cardRef.current;
    if (!canvas || !wrap || !card) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;
    let w = 0;
    let h = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(wrap);

    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible || w === 0) return;
      const s = stateRef.current;
      if (!reduced) {
        const idle = !s.pointerSeen || t - s.lastPointer > 2600;
        if (idle) {
          s.try_ = Math.sin(t * 0.00045) * 2.4;
          s.trx = Math.cos(t * 0.00032) * 1.6;
        }
        s.ry += (s.try_ - s.ry) * 0.06;
        s.rx += (s.trx - s.rx) * 0.06;
      } else {
        s.ry = 0;
        s.rx = 0;
      }
      card.style.transform = `rotateX(${(-s.rx).toFixed(3)}deg) rotateY(${s.ry.toFixed(3)}deg)`;
      // Burst: 0 -> 1 -> 0 over ~950 ms after a tap.
      let burst = 0;
      if (s.burstStart > 0) {
        const p = (t - s.burstStart) / 950;
        if (p >= 1) s.burstStart = -1;
        else burst = Math.sin(p * Math.PI);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const dots = dotsRef.current;
      if (!dots.length) return;
      ctx.globalCompositeOperation = 'lighter';
      const parX = s.ry * 2.1; // parallax shift of the light layer, px
      const parY = -s.rx * 1.7;
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const depth = d.l - 0.45; // highlights float closer
        let px = d.nx * w + parX * depth * 6;
        let py = d.ny * h + parY * depth * 6;
        if (burst > 0) {
          const push = burst * d.burst * 46;
          px += d.bx * push;
          py += d.by * push;
        }
        const tw = reduced ? 0.9 : 0.7 + 0.3 * Math.sin(t * 0.0022 + d.phase);
        const alpha = (0.3 + d.l * 0.45) * tw * (1 - burst * 0.45);
        if (alpha <= 0.01) continue;
        const r = Math.max(0.5, (0.5 + d.l * 1.35) * (w / 300));
        const red = Math.round(196 + (255 - 196) * d.l);
        const green = Math.round(142 + (240 - 142) * d.l);
        const blue = Math.round(52 + (196 - 52) * d.l);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = `rgb(${red},${green},${blue})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  const onPointer = (e: React.PointerEvent) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const s = stateRef.current;
    s.try_ = nx * 9;
    s.trx = ny * 7;
    s.pointerSeen = true;
    s.lastPointer = performance.now();
  };

  const burst = () => {
    stateRef.current.burstStart = performance.now();
  };

  return (
    <figure className="relative w-full max-w-[430px]">
      {/* The reel's giant backdrop word, behind the portrait. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-6 -translate-x-1/2 select-none whitespace-nowrap text-[6.2rem] font-black leading-none tracking-tight text-white/[0.05]"
      >
        DEVELOPER
      </span>
      <div style={{ perspective: '900px' }} className="relative">
        <div
          ref={cardRef}
          className="relative will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <div
            ref={wrapRef}
            role="button"
            tabIndex={0}
            aria-label="Clear portrait of Umar Arif Rana, background removed, with golden dotted light over it. Activate to burst the lights."
            className="relative aspect-square w-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A2B]"
            onPointerMove={onPointer}
            onClick={burst}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                burst();
              }
            }}
          >
            {/* soft gold glow behind him, now that the backdrop is gone */}
            <div
              aria-hidden="true"
              className="absolute inset-x-10 top-16 bottom-4 rounded-full bg-[#D99A2B]/15 blur-3xl"
            />
            <img
              src={imgSrc}
              alt="Umar Arif Rana in a black suit, white shirt and black tie, background removed"
              className="absolute inset-0 h-full w-full object-cover"
              draggable={false}
              onError={() => {
                if (imgSrc !== SRC) setImgSrc(SRC);
                else setFailed(true);
              }}
            />
            {!failed && (
              <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
            )}
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-sm text-white/50">
        My clear picture — background removed, lit by golden dotted light.
        Move to turn · tap for a burst.
      </figcaption>
    </figure>
  );
}
