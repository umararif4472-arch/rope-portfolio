/**
 * DotPortrait — Umar's portrait as a 3D dot sculpture (inspired by the
 * classic dot-matrix portfolio effect): thousands of gold dots sampled
 * from his photo form the portrait, the cloud turns to follow the
 * visitor's cursor, and a click dissolves the dots into the real photo.
 * Canvas 2D, no extra dependencies. The white studio background is
 * removed by flood-filling from the frame edges, so enclosed whites
 * (his shirt) stay part of the portrait.
 */
import { useEffect, useRef, useState } from 'react';

const SRC = '/portrait-dots-v1.jpg';
const GRID = 132; // sampling resolution (GRID x GRID cells max)
const BG_THRESHOLD = 0.8; // luminance above this can be background (also eats the photo's soft halo)

type Dot = {
  x: number;
  y: number;
  z: number;
  l: number;
  scatter: number;
  angle: number;
};

function buildDots(img: HTMLImageElement): Dot[] {
  const c = document.createElement('canvas');
  c.width = GRID;
  c.height = GRID;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  // Two-step downscale: a single 1000->132 drawImage smears the subject
  // edge over ~2 cells and leaves a dashed halo of barely-touched cells;
  // stepping through an intermediate size keeps edges tight.
  const mid = document.createElement('canvas');
  mid.width = 396;
  mid.height = 396;
  const mctx = mid.getContext('2d');
  if (!mctx) return [];
  mctx.drawImage(img, 0, 0, 396, 396);
  ctx.drawImage(mid, 0, 0, GRID, GRID);
  const data = ctx.getImageData(0, 0, GRID, GRID).data;
  const lum = new Float32Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    lum[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }
  // Flood fill from every border cell through near-white cells = the true
  // background. Enclosed whites (shirt, collar) are never reached.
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
  // Cleanup: drop isolated subject cells (JPEG speckles and anti-aliased
  // crumbs around the silhouette) — a real part of the portrait always
  // has neighbours. Two passes catch pairs as well as singles.
  const subject = new Uint8Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i++) subject[i] = isBg[i] ? 0 : 1;
  for (let pass = 0; pass < 2; pass++) {
    const drop: number[] = [];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const idx = y * GRID + x;
        if (!subject[idx]) continue;
        let n = 0;
        if (x > 0 && subject[idx - 1]) n++;
        if (x < GRID - 1 && subject[idx + 1]) n++;
        if (y > 0 && subject[idx - GRID]) n++;
        if (y < GRID - 1 && subject[idx + GRID]) n++;
        if (n < 2) drop.push(idx);
      }
    }
    for (const idx of drop) subject[idx] = 0;
  }
  // Bright-boundary trim: barely-touched edge cells are bright AND on the
  // boundary (few subject neighbours in 8-connectivity), while real bright
  // areas (face, shirt) are wide and surrounded — a bright cell must be
  // well inside the portrait to survive.
  for (let pass = 0; pass < 2; pass++) {
    const drop: number[] = [];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const idx = y * GRID + x;
        if (!subject[idx] || lum[idx] <= 0.7) continue;
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue;
            if (subject[ny * GRID + nx]) n++;
          }
        }
        if (n < 6) drop.push(idx);
      }
    }
    for (const idx of drop) subject[idx] = 0;
  }
  // Keep only the largest connected subject blob (the portrait itself);
  // any halo remnants are separate islands and get dropped.
  const comp = new Int32Array(GRID * GRID).fill(-1);
  let bestComp = -1;
  let bestSize = 0;
  let compCount = 0;
  for (let i = 0; i < GRID * GRID; i++) {
    if (!subject[i] || comp[i] !== -1) continue;
    const id = compCount++;
    let size = 0;
    const stack2 = [i];
    comp[i] = id;
    while (stack2.length) {
      const idx = stack2.pop() as number;
      size++;
      const x = idx % GRID;
      const y = (idx / GRID) | 0;
      const tryPush = (n: number) => {
        if (subject[n] && comp[n] === -1) {
          comp[n] = id;
          stack2.push(n);
        }
      };
      if (x > 0) tryPush(idx - 1);
      if (x < GRID - 1) tryPush(idx + 1);
      if (y > 0) tryPush(idx - GRID);
      if (y < GRID - 1) tryPush(idx + GRID);
    }
    if (size > bestSize) {
      bestSize = size;
      bestComp = id;
    }
  }
  for (let i = 0; i < GRID * GRID; i++) {
    if (subject[i] && comp[i] !== bestComp) subject[i] = 0;
  }
  const dots: Dot[] = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const idx = y * GRID + x;
      if (!subject[idx]) continue;
      const l = lum[idx];
      dots.push({
        x: (x / (GRID - 1)) * 2 - 1,
        y: (y / (GRID - 1)) * 2 - 1,
        z: (l - 0.45) * 0.55,
        l,
        scatter: 0.4 + Math.random() * 0.9,
        angle: Math.random() * Math.PI * 2,
      });
    }
  }
  return dots;
}

export default function DotPortrait() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dotsRef = useRef<Dot[]>([]);
  const stateRef = useRef({
    rx: 0,
    ry: 0,
    trx: 0,
    try_: 0,
    reveal: 0,
    revealTarget: 0,
    pointerSeen: false,
    lastPointer: 0,
  });
  const [revealed, setRevealed] = useState(false);
  const [failed, setFailed] = useState(false);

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
    if (!canvas || !wrap) return;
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
      const idle = !s.pointerSeen || t - s.lastPointer > 2600;
      if (!reduced) {
        if (idle && s.revealTarget === 0) s.try_ = Math.sin(t * 0.0004) * 0.16;
        s.ry += (s.try_ - s.ry) * 0.055;
        s.rx += (s.trx - s.rx) * 0.055;
        const dir = s.revealTarget > s.reveal ? 1 : -1;
        if (s.reveal !== s.revealTarget) {
          s.reveal = Math.min(1, Math.max(0, s.reveal + dir * 0.022));
        }
      } else {
        s.ry = 0.22;
        s.rx = 0.05;
        s.reveal = s.revealTarget;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const dots = dotsRef.current;
      if (!dots.length) return;
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.46;
      const cosY = Math.cos(s.ry);
      const sinY = Math.sin(s.ry);
      const cosX = Math.cos(s.rx);
      const sinX = Math.sin(s.rx);
      const rev = s.reveal * s.reveal;
      const alphaBase = 1 - s.reveal;
      if (alphaBase <= 0.01) return;
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        let px = d.x;
        let py = d.y;
        let pz = d.z;
        if (rev > 0) {
          const push = rev * d.scatter * 0.85;
          px += Math.cos(d.angle) * push;
          py += Math.sin(d.angle) * push;
          pz += rev * d.scatter * 0.4;
        }
        // rotate around Y, then X
        const x1 = px * cosY + pz * sinY;
        const z1 = -px * sinY + pz * cosY;
        const y2 = py * cosX - z1 * sinX;
        const z2 = py * sinX + z1 * cosX;
        const persp = 2.6 / (2.6 - z2);
        const sx = cx + x1 * R * persp;
        const sy = cy + y2 * R * persp;
        const r = Math.max(0.4, (0.8 + d.l * 0.95) * (R / 118) * persp);
        const l = d.l;
        const red = Math.round(146 + (247 - 146) * l);
        const green = Math.round(98 + (231 - 98) * l);
        const blue = Math.round(28 + (186 - 28) * l);
        ctx.globalAlpha = alphaBase * (0.35 + 0.65 * Math.min(1, persp - 0.25));
        ctx.fillStyle = `rgb(${red},${green},${blue})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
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
    s.try_ = nx * 0.55;
    s.trx = -ny * 0.3;
    s.pointerSeen = true;
    s.lastPointer = performance.now();
  };

  const toggle = () => {
    const next = stateRef.current.revealTarget === 0 ? 1 : 0;
    stateRef.current.revealTarget = next;
    setRevealed(next === 1);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stateRef.current.reveal = next;
    }
  };

  const showPhoto = failed || revealed;

  return (
    <figure className="w-full max-w-[430px]">
      <div
        ref={wrapRef}
        role="button"
        tabIndex={0}
        aria-label="Portrait of Umar Arif Rana made of golden dots. Activate to reveal the photo."
        className="relative aspect-square w-full cursor-pointer overflow-hidden rounded-3xl bg-white/[0.03] ring-1 ring-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A2B]"
        onPointerMove={onPointer}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
          }
        }}
      >
        <img
          src={SRC}
          alt="Umar Arif Rana in a black suit, white shirt and black tie"
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
          style={{
            opacity: failed ? 1 : revealed ? 1 : 0,
            transform: revealed ? 'scale(1)' : 'scale(0.97)',
          }}
          draggable={false}
        />
        {!failed && (
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        )}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-black/55 to-transparent px-4 pb-3 pt-8 text-[11px] font-medium uppercase tracking-widest text-white/85">
          <span className="shrink-0">{showPhoto ? 'The real me' : 'Made of dots'}</span>
          <span className="text-right">{showPhoto ? 'Tap to rebuild' : 'Move to turn · Tap to reveal'}</span>
        </span>
      </div>
      <figcaption className="mt-3 text-sm text-white/50">
        My portrait, drawn by a few thousand golden dots — they follow your
        cursor, and one click turns them into the real photo.
      </figcaption>
    </figure>
  );
}
