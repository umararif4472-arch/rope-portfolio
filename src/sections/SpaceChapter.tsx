/**
 * SpaceChapter — "In Orbit": a scroll-driven space chapter between
 * Projects and Experience.
 *
 * The section is a tall scroll track (280vh) with a sticky full-screen
 * stage: a Three.js planet with orbital rings, an asteroid belt and
 * seven small moons — one per real project. As the visitor scrolls,
 * GSAP ScrollTrigger reports progress; the camera dollies in, the
 * planet turns, and each project card swings into view in turn while
 * its moon lights up. Facts only — every line below is a real build.
 *
 * Performance / accessibility:
 *  - SpaceScene (Three.js) is lazy-loaded and only mounted when the
 *    section approaches the viewport — main bundle stays lean.
 *  - No WebGL / context failure → a CSS planet fallback, same copy.
 *  - prefers-reduced-motion → no sticky scroll-jacking, no scrub:
 *    a static planet frame with all seven projects listed as a grid.
 */
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../store/useStore';
import { lenisRef } from '../hooks/lenisRef';
import { PlanetMark } from '../components/ChapterTag';

gsap.registerPlugin(ScrollTrigger);

const SpaceScene = lazy(() => import('../three/SpaceScene'));

interface OrbitProject {
  name: string;
  tagline: string;
  detail: string;
  tech: string[];
  href?: string;
  hrefLabel?: string;
}

/** Real projects only — order matches the moon colours in SpaceScene. */
const ORBIT_PROJECTS: OrbitProject[] = [
  {
    name: 'NeighborMart',
    tagline: 'Live marketplace — the flagship',
    detail:
      'Four sections — Items & Tools, Vehicles, Properties and Arenas & Venues — where neighbours borrow, rent and sell in PKR. Flutter app plus React web on Firebase, designed, built and shipped solo, live in production.',
    tech: ['Flutter', 'React', 'Firebase'],
    href: 'https://neighbormart-7eff0.web.app',
    hrefLabel: 'Visit NeighborMart',
  },
  {
    name: 'PaperPilot',
    tagline: 'Offline-first study toolkit, growing into an AI Study OS',
    detail:
      'A Flutter Android app for students: PDFs and documents organised by the subjects each user creates, with revision planning on the roadmap. Offline-first, so studying never waits for a signal.',
    tech: ['Flutter', 'Android', 'Offline-first'],
  },
  {
    name: 'SmileCare Dental',
    tagline: 'Full-stack dental clinic website',
    detail:
      'A complete clinic site — services, dentists, FAQs, testimonials and appointment booking — with a React front end and a Django back end behind it.',
    tech: ['React', 'Django', 'Python'],
    href: 'https://smilecare-dental-clinic.web.app/',
    hrefLabel: 'Visit SmileCare Dental',
  },
  {
    name: 'Target Reviews Scraper',
    tagline: 'Built during my Artistic Milliners IT internship',
    detail:
      'An API-first Python/Flask scraper that calls the site’s own public APIs instead of driving a browser — 581+ product reviews into clean spreadsheets, delivered free instead of a paid scraping service.',
    tech: ['Python', 'Flask', 'Web scraping'],
    href: 'https://github.com/umararif4472-arch/target-reviews-scraper',
    hrefLabel: 'See the code',
  },
  {
    name: 'HomeSplit (SharedNest)',
    tagline: 'Shared-living expenses, split exactly — built in 5 hours',
    detail:
      'Exact integer-paisa maths (no rounding errors, ever), smart settlement suggestions and JazzCash / Easypaisa / bank payment requests. Built from scratch at the Riphah Computing Challenge Cup.',
    tech: ['Flutter', 'Node.js', 'REST API'],
    href: 'https://umararif4472-arch.github.io/homesplit-web/',
    hrefLabel: 'Try the demo',
  },
  {
    name: 'Umar’s World',
    tagline: 'This portfolio as a playable 3D city',
    detail:
      'A Three.js city you can explore: ride the scooter, take the tower lift, and find my projects floating in the clouds. The playful twin of the site you are reading.',
    tech: ['Three.js', 'TypeScript', 'WebGL'],
    href: '/world/',
    hrefLabel: 'Enter Umar’s World',
  },
  {
    name: 'RIUS Adventure',
    tagline: 'A Unity game set on my own campus',
    detail:
      'A Unity 6 campus game built around Riphah International University, Sahiwal — 20 missions and 100 objectives across the university I study at.',
    tech: ['Unity 6', 'C#', 'Game design'],
  },
];

/** CSS planet shown before the 3D scene loads, or if WebGL is unavailable. */
function CssPlanet() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute right-[6%] top-1/2 hidden h-[340px] w-[340px] -translate-y-1/2 sm:block lg:right-[12%]">
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 32% 30%, #1d7a68 0%, #0b4f45 38%, #072a25 72%, #041713 100%)',
            boxShadow:
              'inset -38px -24px 70px rgba(0,0,0,0.65), 0 0 90px rgba(46,143,122,0.35)',
          }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-[120px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-[#D99A2B]/45"
          style={{ transform: 'translate(-50%, -50%) rotate(-14deg)' }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-[150px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-white/15"
          style={{ transform: 'translate(-50%, -50%) rotate(-14deg)' }}
        />
      </div>
    </div>
  );
}

function ProjectCard({ project, index }: { project: OrbitProject; index: number }) {
  return (
    <article
      key={project.name}
      className="space-card max-w-md rounded-3xl bg-[#071512]/75 p-6 ring-1 ring-white/10 backdrop-blur-md sm:p-7"
    >
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D99A2B]">
        Orbit {String(index + 1).padStart(2, '0')} / {String(ORBIT_PROJECTS.length).padStart(2, '0')}
      </p>
      <h3 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
        {project.name}
      </h3>
      <p className="mt-1 font-semibold text-[#e8ab3d]">{project.tagline}</p>
      <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">
        {project.detail}
      </p>
      <p className="mt-4 flex flex-wrap gap-1.5">
        {project.tech.map((t) => (
          <span
            key={t}
            className="rounded-full bg-white/8 px-2.5 py-0.5 text-[11px] font-medium text-white/75 ring-1 ring-white/10"
          >
            {t}
          </span>
        ))}
      </p>
      {project.href && (
        <a
          href={project.href}
          {...(project.href.startsWith('http')
            ? { target: '_blank', rel: 'noreferrer' }
            : {})}
          className="mt-5 inline-block rounded-full bg-[#D99A2B] px-5 py-2.5 text-sm font-bold text-[#071512] transition-colors hover:bg-[#e8ab3d] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {project.hrefLabel} →
        </a>
      )}
    </article>
  );
}

export default function SpaceChapter() {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [shouldMount, setShouldMount] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const reduced = prefersReducedMotion;

  // Mount the lazy Three.js scene only as the chapter approaches.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || shouldMount) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) setShouldMount(true);
      },
      { rootMargin: '900px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldMount]);

  // Scroll progress → planet + active project. Skipped for reduced
  // motion (the grid layout below needs no scrub at all).
  useEffect(() => {
    if (reduced) return;
    const el = sectionRef.current;
    if (!el) return;
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        progressRef.current = self.progress;
        const idx = Math.min(
          ORBIT_PROJECTS.length - 1,
          Math.floor(self.progress * ORBIT_PROJECTS.length),
        );
        if (idx !== activeRef.current) {
          activeRef.current = idx;
          setActive(idx);
        }
      },
    });
    // Screenshot / test hook: lets tooling read the chapter state.
    const w = window as unknown as Record<string, unknown>;
    w.__orbitChapter = {
      get progress() {
        return progressRef.current;
      },
      get active() {
        return activeRef.current;
      },
    };
    return () => trigger.kill();
  }, [reduced]);

  const jumpTo = (index: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const track = el.offsetHeight - window.innerHeight;
    const y = el.offsetTop + (track * (index + 0.5)) / ORBIT_PROJECTS.length;
    if (lenisRef.current) lenisRef.current.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const stage = (
    <>
      {/* Deep-space backdrop: near-black teal with a faint amber horizon. */}
      <div
        className="absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 90% 65% at 72% 42%, rgba(23,92,79,0.5) 0%, rgba(5,10,20,0) 60%), radial-gradient(ellipse 60% 40% at 85% 90%, rgba(217,154,43,0.12) 0%, rgba(5,10,20,0) 65%), linear-gradient(180deg, #04080f 0%, #050a14 45%, #04080f 100%)',
        }}
      />
      {shouldMount && !sceneFailed ? (
        <Suspense fallback={<CssPlanet />}>
          <SpaceScene
            progressRef={progressRef}
            activeRef={activeRef}
            reducedMotion={reduced}
            onFail={() => setSceneFailed(true)}
          />
        </Suspense>
      ) : (
        <CssPlanet />
      )}
      {/* Left-side scrim so copy stays readable over the stars. */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050a14]/85 via-[#050a14]/35 to-transparent"
        aria-hidden="true"
      />
    </>
  );

  const heading = (
    <div className="max-w-xl">
      <p className="chapter-tag">
        <PlanetMark />
        <span className="chapter-tag-index">05</span>
        <span className="chapter-tag-line" aria-hidden="true" />
        <span>In Orbit</span>
      </p>
      <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-5xl">
        Seven builds, <span className="text-[#D99A2B]">one orbit.</span>
      </h2>
      <p className="mt-3 max-w-md text-white/65 sm:text-lg">
        Everything I have shipped, circling one planet.
        {reduced ? '' : ' Keep scrolling — each project swings into view.'}
      </p>
    </div>
  );

  if (reduced) {
    // Static, honest layout: one planet frame, every project listed.
    return (
      <section
        id="orbit"
        data-section="orbit"
        ref={sectionRef}
        className="relative overflow-hidden py-28"
        aria-label="My projects in orbit"
      >
        <div className="absolute inset-x-0 top-0 h-[560px]">{stage}</div>
        <div className="relative mx-auto max-w-6xl px-5">
          {heading}
          <ul className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {ORBIT_PROJECTS.map((p, i) => (
              <li key={p.name}>
                <ProjectCard project={p} index={i} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  return (
    <section
      id="orbit"
      data-section="orbit"
      ref={sectionRef}
      className="relative h-[300vh]"
      aria-label="My projects in orbit"
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {stage}
        <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-between px-5 pb-20 pt-[92px] sm:justify-center sm:pb-16 sm:pt-[76px]">
          {heading}
          <div className="mt-7 sm:mt-9">
            <ProjectCard project={ORBIT_PROJECTS[active]} index={active} />
          </div>

          {/* Orbit progress: one stop per project, clickable. */}
          <div className="absolute bottom-7 left-5 right-5 flex items-center gap-4 sm:left-auto sm:right-auto sm:gap-5">
            <ol className="flex items-center gap-2" aria-label="Projects in this chapter">
              {ORBIT_PROJECTS.map((p, i) => (
                <li key={p.name}>
                  <button
                    onClick={() => jumpTo(i)}
                    aria-label={`Go to ${p.name}`}
                    aria-current={i === active ? 'true' : undefined}
                    className={`block rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A2B] ${
                      i === active
                        ? 'h-2.5 w-8 bg-[#D99A2B]'
                        : 'h-2.5 w-2.5 bg-white/25 hover:bg-white/50'
                    }`}
                  />
                </li>
              ))}
            </ol>
            <p className="text-xs font-medium uppercase tracking-widest text-white/45">
              {ORBIT_PROJECTS[active].name}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
