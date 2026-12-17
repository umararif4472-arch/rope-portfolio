/** Experience — a simple vertical timeline from config (EXPERIENCE). */
import { EXPERIENCE } from '../config/site';
import ChapterTag from '../components/ChapterTag';

export default function Experience() {
  return (
    <section
      id="experience"
      data-section="experience"
      className="relative py-28"
      aria-label="My experience"
    >
      <div className="mx-auto max-w-6xl px-5">
        <div className="max-w-3xl">
          <ChapterTag index="06" name="Journey" />
          <h2 className="reveal mt-5 text-3xl font-black tracking-tight text-white sm:text-5xl">
            My <span className="text-[#D99A2B]">journey</span>
          </h2>
        </div>
        <ol className="relative mt-12 max-w-3xl space-y-10 border-l border-dashed border-[#D99A2B]/35 pl-8 pr-0 sm:mr-24">
          {EXPERIENCE.map((item) => (
            <li key={item.role + item.place} className="reveal relative">
              <span
                className="absolute -left-[38px] top-1 h-5 w-5 rounded-full border border-[#D99A2B]/70 bg-[#050a14] shadow-[0_0_12px_rgba(217,154,43,0.45)] after:absolute after:left-1/2 after:top-1/2 after:h-2 after:w-2 after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:bg-[#D99A2B]"
                aria-hidden="true"
              />
              <p className="text-xs font-semibold uppercase tracking-widest text-[#D99A2B]">
                {item.period}
              </p>
              <h3 className="mt-1 text-xl font-bold text-white">{item.role}</h3>
              <p className="font-medium text-white/60">{item.place}</p>
              <ul className="mt-3 space-y-1.5 text-white/75">
                {item.points.map((pt) => (
                  <li key={pt} className="flex gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D99A2B]" aria-hidden="true" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
