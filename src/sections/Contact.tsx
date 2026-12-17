/**
 * Contact — form + social links.
 *
 * Submitting POSTs to FormSubmit's free AJAX endpoint, which emails the
 * message to Umar — no mail app needed on the visitor's device (the old
 * mailto:-only flow errored for visitors without one, 2026-12-15).
 * If the fetch fails, an honest error shows with a direct-email /
 * mailto fallback so the message can still reach him.
 */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { CONTACT, SITE } from '../config/site';
import ChapterTag from '../components/ChapterTag';

type Status = 'idle' | 'sending' | 'sent' | 'error';

export default function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  const mailtoHref = `mailto:${CONTACT.email}?subject=${encodeURIComponent(
    `Portfolio message from ${name || 'a visitor'}`,
  )}&body=${encodeURIComponent(`${message}\n\n— ${name} (${email})`)}`;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    setStatus('sending');
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${CONTACT.email}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name,
          email,
          message,
          _subject: `Portfolio message from ${name || 'a visitor'}`,
          _template: 'table',
          _captcha: 'false',
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { success?: boolean | string }
        | null;
      if (!res.ok || !(data?.success === true || data?.success === 'true')) {
        throw new Error('FormSubmit did not accept the message');
      }
      setStatus('sent');
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setStatus('error');
    }
  };

  const inputCls =
    'w-full rounded-xl bg-white/[0.05] px-4 py-3 text-white placeholder-white/50 ring-1 ring-white/10 transition focus:outline-none focus:ring-2 focus:ring-[#D99A2B]';

  return (
    <section
      id="contact"
      data-section="contact"
      className="relative py-28"
      aria-label="Contact me"
    >
      <div className="mx-auto max-w-6xl px-5">
        <div className="grid gap-12 pr-0 sm:pr-24 lg:grid-cols-2 lg:pr-0">
          <div className="signal-rings">
            <ChapterTag index="07" name="Transmission" />
            <h2 className="reveal mt-5 text-3xl font-black tracking-tight text-white sm:text-5xl">
              Let&apos;s <span className="text-[#D99A2B]">talk</span>
            </h2>
            <p className="reveal mt-5 leading-relaxed text-white/70 sm:text-lg">
              Internship, job, or a freelance project — my inbox is open and I
              reply fast. Based in {SITE.location}.
            </p>
            <div className="reveal mt-8 space-y-3">
              <a
                href={`mailto:${CONTACT.email}`}
                className="block w-fit rounded-lg font-medium text-white underline decoration-[#D99A2B] decoration-2 underline-offset-4 hover:text-[#D99A2B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A2B]"
              >
                {CONTACT.email}
              </a>
              <a
                href={CONTACT.github}
                target="_blank"
                rel="noreferrer"
                className="block w-fit rounded-lg font-medium text-white underline decoration-[#D99A2B] decoration-2 underline-offset-4 hover:text-[#D99A2B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A2B]"
              >
                github.com/umararif4472-arch
              </a>
              {CONTACT.linkedin && (
                <a
                  href={CONTACT.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="block w-fit rounded-lg font-medium text-white underline decoration-[#D99A2B] decoration-2 underline-offset-4 hover:text-[#D99A2B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A2B]"
                >
                  LinkedIn
                </a>
              )}
              <a
                href={CONTACT.instagram}
                target="_blank"
                rel="noreferrer"
                className="block w-fit rounded-lg font-medium text-white underline decoration-[#D99A2B] decoration-2 underline-offset-4 hover:text-[#D99A2B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A2B]"
              >
                Instagram (@umar_arif_rana_25)
              </a>
            </div>
          </div>

          <form
            onSubmit={onSubmit}
            className="reveal cosmic-card space-y-4 rounded-3xl p-6 ring-1 ring-white/10 sm:p-8"
            aria-label="Send me a message"
          >
            <div>
              <label htmlFor="cf-name" className="mb-1.5 block text-sm font-medium text-white/80">
                Your name
              </label>
              <input
                id="cf-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputCls}
                placeholder="Jane from HR"
                autoComplete="name"
              />
            </div>
            <div>
              <label htmlFor="cf-email" className="mb-1.5 block text-sm font-medium text-white/80">
                Your email
              </label>
              <input
                id="cf-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
                placeholder="you@company.com"
                autoComplete="email"
              />
            </div>
            <div>
              <label htmlFor="cf-message" className="mb-1.5 block text-sm font-medium text-white/80">
                Message
              </label>
              <textarea
                id="cf-message"
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className={inputCls}
                placeholder="Hi Umar, we'd like to talk about…"
              />
            </div>
            <button
              type="submit"
              disabled={status === 'sending'}
              aria-busy={status === 'sending'}
              className="w-full rounded-full bg-[#D99A2B] px-6 py-3 text-sm font-bold text-[#050a14] transition hover:bg-[#e8ab3d] focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-wait disabled:opacity-60"
            >
              {status === 'sending' ? 'Sending…' : 'Send message →'}
            </button>
            {status === 'sent' && (
              <p className="text-center text-sm text-[#D99A2B]" role="status">
                Message sent — Umar will reply soon.
              </p>
            )}
            {status === 'error' && (
              <p className="text-center text-sm text-white/80" role="alert">
                Sorry, the message could not be sent from here. Please email
                me directly at{' '}
                <a
                  href={mailtoHref}
                  className="font-medium text-[#D99A2B] underline underline-offset-4 hover:text-[#e8ab3d] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A2B]"
                >
                  {CONTACT.email}
                </a>{' '}
                — tapping the address opens your email app with your message
                ready.
              </p>
            )}
          </form>
        </div>

        <footer className="mt-24 border-t border-white/10 pt-8 pb-4 text-center text-sm text-white/50">
          <p>
            © {new Date().getFullYear()} {SITE.name} · {SITE.location} · Built
            with React, TypeScript, one brave rope — and a small orbit of stars.
          </p>
        </footer>
      </div>
    </section>
  );
}
