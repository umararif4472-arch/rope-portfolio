/**
 * IntroOverlay — the cinematic name intro (added 2026-12-04 at Umar's
 * request, modelled on a portfolio-intro reel he shared):
 *
 *   black screen → "UMAR ARIF RANA" slams in letter by letter in
 *   metallic gold → a gold rule + role line fade in → the whole curtain
 *   lifts away and the site (and his guide) take over.
 *
 * Rules it lives by:
 *  - Total run ≈ 2.1 s, then a 0.7 s curtain lift. Click / tap / any key
 *    skips straight to the lift.
 *  - onReveal fires when the lift STARTS (App starts the welcome
 *    sequence + re-enables scroll then, so his wave lands just as the
 *    curtain clears); onFinished fires when the lift ends and App
 *    unmounts us.
 *  - prefers-reduced-motion: App never mounts this component at all.
 *  - Pure overlay: it touches nothing in the guide/choreography code.
 */
import { useEffect, useRef, useState } from 'react';
import { SITE } from '../config/site';

const EXIT_MS = 2100; // when the curtain starts lifting
const LIFT_MS = 700; // curtain lift duration (matches the CSS transition)

export default function IntroOverlay({
  onReveal,
  onFinished,
}: {
  onReveal: () => void;
  onFinished: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const startExit = () => {
      if (leavingRef.current) return;
      leavingRef.current = true;
      setLeaving(true);
      onReveal();
      timers.current.push(window.setTimeout(onFinished, LIFT_MS));
    };
    timers.current.push(window.setTimeout(startExit, EXIT_MS));
    const skip = () => startExit();
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
    };
    // onReveal/onFinished are stable setState wrappers in App.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const letters = SITE.name.toUpperCase().split('');

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#04080a]"
      style={{
        transform: leaving ? 'translateY(-100%)' : 'translateY(0)',
        transition: `transform ${LIFT_MS}ms cubic-bezier(0.76, 0, 0.24, 1)`,
      }}
      role="presentation"
      aria-hidden={leaving}
    >
      {/* faint amber glow behind the name */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[46vmin] w-[86vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(closest-side, rgba(217,154,43,0.13), transparent)',
        }}
      />
      <p className="sr-only">{SITE.name} — portfolio</p>
      <h1
        aria-hidden
        className="intro-name relative px-4 text-center text-[clamp(2rem,9vw,5.25rem)] font-extrabold leading-none tracking-[0.08em]"
      >
        {letters.map((ch, i) =>
          ch === ' ' ? (
            <span key={i} className="inline-block w-[0.45em]" />
          ) : (
            <span
              key={i}
              className="intro-letter"
              style={{ animationDelay: `${i * 55}ms` }}
            >
              {ch}
            </span>
          ),
        )}
      </h1>
      <div
        className="intro-line mt-6 h-[2px] w-[min(420px,64vw)] bg-[#D99A2B]"
        style={{ animationDelay: '950ms' }}
      />
      <p
        className="intro-fade-in mt-5 px-4 text-center text-[clamp(0.65rem,2.4vw,0.85rem)] font-semibold uppercase tracking-[0.42em] text-white/60"
        style={{ animationDelay: '1100ms' }}
      >
        Web &amp; Mobile Developer
      </p>
      <p className="intro-fade-in absolute bottom-8 text-[11px] uppercase tracking-[0.3em] text-white/30" style={{ animationDelay: '1400ms' }}>
        Tap to skip
      </p>
    </div>
  );
}
