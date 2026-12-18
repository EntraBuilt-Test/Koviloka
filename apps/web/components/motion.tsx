'use client';
/**
 * Koviloka motion kit: scroll reveal, typewriter, count-up numbers, marquee,
 * scroll progress bar and the drifting Tamil-letter background.
 * Everything switches itself off for visitors who ask their phone for reduced motion.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Fades and lifts its children in the first time they scroll into view. */
export function Reveal({ children, delay = 0, className = '', as: Tag = 'div' }: { children: ReactNode; delay?: number; className?: string; as?: any }) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced() || !('IntersectionObserver' in window)) { setShown(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} style={{ transitionDelay: `${delay}ms` }}
      className={`transition duration-700 ease-out will-change-transform ${shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'} ${className}`}>
      {children}
    </Tag>
  );
}

/** Types each word, waits, deletes it, moves to the next. */
export function Typewriter({ words, className = '' }: { words: string[]; className?: string }) {
  const [i, setI] = useState(0);
  const [text, setText] = useState(words[0]);
  const [del, setDel] = useState(false);
  useEffect(() => {
    if (reduced()) return;
    const w = words[i];
    const t = setTimeout(() => {
      if (!del && text === w) return setDel(true);
      if (del && text === '') { setDel(false); setI((i + 1) % words.length); return; }
      setText(del ? w.slice(0, text.length - 1) : w.slice(0, text.length + 1));
    }, !del && text === w ? 1800 : del ? 35 : 75);
    return () => clearTimeout(t);
  }, [text, del, i, words]);
  return (
    <span className={className}>
      <span>{text}</span>
      <span aria-hidden="true" className="kvl-caret ml-1 inline-block h-[0.85em] w-[3px] translate-y-[0.08em] bg-current align-baseline" />
      <span className="sr-only">{words.join(', ')}</span>
    </span>
  );
}

/** Counts from 0 up to `to` when it comes into view. */
export function CountUp({ to, suffix = '', duration = 1400 }: { to: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced()) { setN(to); return; }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (t: number) => {
        const p = Math.min((t - start) / duration, 1);
        setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to, duration]);
  return <span ref={ref}>{n.toLocaleString('en-IN')}{suffix}</span>;
}

/** Endless sideways strip. Children are rendered twice so the loop is seamless. */
export function Marquee({ children, speed = 40, className = '' }: { children: ReactNode; speed?: number; className?: string }) {
  return (
    <div className={`group relative flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] ${className}`}>
      {[0, 1].map((k) => (
        <div key={k} aria-hidden={k === 1} className="kvl-marquee flex shrink-0 items-center gap-10 pr-10 group-hover:[animation-play-state:paused]"
          style={{ animationDuration: `${speed}s` }}>
          {children}
        </div>
      ))}
    </div>
  );
}

/** Thin kumkum→turmeric bar at the very top showing how far down the page you are. */
export function ScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const h = document.documentElement;
      setP(h.scrollHeight > h.clientHeight ? h.scrollTop / (h.scrollHeight - h.clientHeight) : 0);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return <div aria-hidden="true" className="fixed left-0 top-0 z-50 h-[3px] bg-gradient-to-r from-maroon to-turmeric" style={{ width: `${p * 100}%` }} />;
}

/**
 * Soft field of Tamil letters that slowly shimmer and glow near the finger/mouse,
 * like a kolam of letters. Drawn on one canvas, paused when off screen.
 */
const GLYPHS = 'அஆஇஈஉஊஎஏஐஒஓஔகஙசஞடணதநபமயரலவழளறன ஓம் ௐ'.replace(/\s/g, '').split('');
export function GlyphField({ className = '', rgb }: { className?: string; rgb?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const still = reduced();
    let w = 0, h = 0, cols = 0, rows = 0, raf = 0, visible = true;
    let cells: { g: string; a: number; t: number }[] = [];
    const mouse = { x: -999, y: -999 };
    const S = 26;
    const accent = () => rgb ?? getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().split(/\s+/).join(',');

    const size = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / S); rows = Math.ceil(h / S);
      cells = Array.from({ length: cols * rows }, () => ({ g: GLYPHS[(Math.random() * GLYPHS.length) | 0], a: Math.random(), t: Math.random() * 6 }));
    };
    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.font = '500 14px "Noto Serif Tamil", serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const rgb = accent();
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const c = cells[y * cols + x];
          const px = x * S + S / 2, py = y * S + S / 2;
          const d = Math.hypot(px - mouse.x, py - mouse.y);
          const near = d < 140 ? (1 - d / 140) : 0;
          const wave = still ? 0.5 : (Math.sin(time / 1400 + c.t) + 1) / 2;
          if (!still && Math.random() < 0.0008) c.g = GLYPHS[(Math.random() * GLYPHS.length) | 0];
          ctx.fillStyle = `rgba(${rgb},${0.05 + wave * 0.07 * c.a + near * 0.55})`;
          ctx.fillText(c.g, px, py);
        }
      if (!still && visible) raf = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; if (still) draw(0); };
    const leave = () => { mouse.x = mouse.y = -999; };
    size(); draw(0);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible && !still) raf = requestAnimationFrame(draw); });
    io.observe(cv);
    const parent = cv.parentElement!;
    parent.addEventListener('pointermove', move);
    parent.addEventListener('pointerleave', leave);
    window.addEventListener('resize', size);
    return () => { cancelAnimationFrame(raf); io.disconnect(); parent.removeEventListener('pointermove', move); parent.removeEventListener('pointerleave', leave); window.removeEventListener('resize', size); };
  }, [rgb]);
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}

/**
 * One observer for the whole page: any element with `data-reveal` fades up when it scrolls in.
 * Add `style={{ '--d': '120ms' }}` for a stagger. Content stays visible if JS is off.
 */
export function AutoReveal() {
  useEffect(() => {
    const root = document.documentElement;
    if (reduced() || !('IntersectionObserver' in window)) return;
    root.classList.add('kvl-js');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    const scan = () => document.querySelectorAll('[data-reveal]:not(.in)').forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
  return null;
}
