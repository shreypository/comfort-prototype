import { Children, forwardRef, useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, reduced } from '../lib/motion.js';
import Logo3D from './Logo.jsx';
import { LogoSvg } from './LogoSvg.jsx';

// The client's own mark: the arc of wavy gold rays, traced from their logo.
export function Mark({ size = 28 }) {
  return <LogoSvg mark className="markico" style={{ width: size, height: size }} />;
}

export function Wordmark({ tone = 'light', height = 70 }) {
  return <Logo3D tone={tone} height={height} />;
}

// A flat rectangle held by four corner brackets. It fills solid on hover. Any <Arrow /> passed as a child is dropped.
export const Btn = forwardRef(function Btn({ to, href, variant = 'primary', children, className = '', ...rest }, fwd) {
  const local = useRef();
  const ref = fwd || local;
  // magnetic: on a mouse the button leans towards the pointer, and its label leans a little further
  const lean = (e) => {
    const el = e.currentTarget;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || reduced()) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
    const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
    el.style.setProperty('--bx', `${(dx * 8).toFixed(2)}px`);
    el.style.setProperty('--by', `${(dy * 6).toFixed(2)}px`);
    el.style.setProperty('--lx', `${(dx * 6).toFixed(2)}px`);
    el.style.setProperty('--ly', `${(dy * 4).toFixed(2)}px`);
  };
  const rest0 = (e) => ['--bx', '--by', '--lx', '--ly'].forEach((k) => e.currentTarget.style.removeProperty(k));
  const lp = { onPointerMove: lean, onPointerLeave: rest0 };

  const cls = `btn btn--${variant} ${className}`;
  const label = Children.toArray(children).filter((c) => c?.type !== Arrow);
  const body = (
    <>
      <span className="btn__label">{label}</span>
      <i className="c c-tl" /><i className="c c-tr" /><i className="c c-bl" /><i className="c c-br" />
    </>
  );
  if (to) return <Link ref={ref} to={to} className={cls} {...lp} {...rest}>{body}</Link>;
  if (href) return <a ref={ref} href={href} className={cls} {...lp} {...rest}>{body}</a>;
  return <button ref={ref} type="button" className={cls} {...lp} {...rest}>{body}</button>;
});

// A small square marker and a wide-tracked caption.
export function Eyebrow({ children, ...rest }) {
  return <p className="eyebrow" {...rest}><i />{children}</p>;
}

// A muted loop that plays only while on screen and holds on its poster for people who prefer reduced motion.
export function Loop({ src, poster, label, className = '' }) {
  const ref = useRef();
  useEffect(() => {
    const v = ref.current;
    if (!v || reduced()) return undefined;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} className={className} src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label} />;
}

export function Arrow() {
  return (
    <svg className="arrow" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
      <path d="M2 9h13M10 3.5 15.5 9 10 14.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
    </svg>
  );
}

// Words come in as you read. The final state is full ink; text is never left faded.
export function ScrubText({ children, as: Tag = 'p', className = '' }) {
  const ref = useRef();
  const words = String(children).split(' ');
  useLayoutEffect(() => {
    if (reduced() || !ref.current) return undefined;
    const spans = ref.current.querySelectorAll('.w');
    const tween = gsap.fromTo(
      spans,
      { opacity: 0.32 },
      { opacity: 1, stagger: 0.12, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top 80%', end: 'bottom 48%', scrub: true } }
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(spans, { clearProps: 'opacity' });
    };
  }, [children]);
  return (
    <Tag ref={ref} className={className}>
      {words.map((w, i) => (
        <span className="w" key={i}>
          {w}{' '}
        </span>
      ))}
    </Tag>
  );
}

// A figure that shuffles through random digits and then lands, one digit at a time from the left, on the real value.
// It plays each time it comes into view. The real value is always in the page (screen readers, reduced motion, no script).
const rnd = () => String((Math.random() * 10) | 0);
export function Count({ value, className = '', duration = 1.7, delay = 0, manual = false }) {
  const text = String(value);
  const host = useRef();
  const live = useRef();
  useEffect(() => {
    const el = host.current;
    const out = live.current;
    if (!el || !out || reduced()) return undefined;
    const chars = Array.from(text);
    const digits = chars.map((c, i) => (/\d/.test(c) ? i : -1)).filter((i) => i >= 0);
    if (!digits.length) return undefined;
    let raf = 0;
    let t0 = 0;
    let tick = 0;
    let shown = chars.slice();
    const settleAt = (i) => delay + 0.35 + (digits.indexOf(i) / Math.max(1, digits.length)) * duration * 0.7 + 0.25 * duration * 0.3;
    const scramble = () => {
      shown = chars.map((c) => (/\d/.test(c) ? rnd() : c));
      out.textContent = shown.join('');
    };
    scramble();
    el.classList.add('is-live');
    const run = (now) => {
      if (!t0) t0 = now;
      const t = (now - t0) / 1000;
      if (now - tick > 55) {
        tick = now;
        shown = chars.map((c, i) => (/\d/.test(c) ? (t >= settleAt(i) ? c : rnd()) : c));
        out.textContent = shown.join('');
      }
      if (t < settleAt(digits[digits.length - 1]) + 0.1) raf = requestAnimationFrame(run);
      else {
        out.textContent = text;
        el.classList.remove('is-live');
      }
    };
    const play = () => {
      cancelAnimationFrame(raf);
      t0 = 0;
      tick = 0;
      el.classList.add('is-live');
      raf = requestAnimationFrame(run);
    };
    // manual figures wait for a 'count:play' event (the story fires it when its figures appear); the rest play on entering the screen
    el.addEventListener('count:play', play);
    const io = manual
      ? null
      : new IntersectionObserver(
          ([e]) => {
            cancelAnimationFrame(raf);
            if (e.isIntersecting) play();
            else {
              scramble();
              el.classList.add('is-live');
            }
          },
          { threshold: 0.6 }
        );
    io?.observe(el);
    return () => {
      io?.disconnect();
      el.removeEventListener('count:play', play);
      cancelAnimationFrame(raf);
      el.classList.remove('is-live');
    };
  }, [text, duration, delay, manual]);
  return (
    <span ref={host} className={`count ${className}`}>
      <span className="count__ghost">{text}</span>
      <span ref={live} className="count__live" aria-hidden="true" />
    </span>
  );
}

// Plain text in which every figure is a <Count>. "1,200 homes in 8 localities" becomes text, Count, text, Count, text.
export function Nums({ children }) {
  const parts = String(children).split(/(\d[\d,.]*)/);
  return parts.map((p, i) => (/^\d/.test(p) ? <Count key={i} value={p} /> : p));
}

export function Field({ label, name, error, children, hint }) {
  return (
    <label className={`field ${error ? 'field--error' : ''}`} htmlFor={name}>
      <span className="field__label">{label}</span>
      {children}
      {hint && !error && <span className="field__hint">{hint}</span>}
      {error && (
        <span className="field__error" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}
