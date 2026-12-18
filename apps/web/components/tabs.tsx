'use client';
/** Segmented tab switcher with a sliding kumkum pill under the active tab. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export type Tab = { id: string; label: ReactNode; badge?: ReactNode };

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function Tabs({ tabs, value, onChange, className = '', full = false }: {
  tabs: Tab[]; value: string; onChange: (id: string) => void; className?: string; full?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState({ left: 0, width: 0 });

  const measure = () => {
    const el = box.current?.querySelector<HTMLButtonElement>(`[data-tab="${CSS.escape(value)}"]`);
    if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth });
  };
  useIso(measure, [value, tabs.length]);
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  });

  return (
    <div className={`max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}>
      <div ref={box} role="tablist" className={`relative inline-flex gap-1 rounded-full bg-surface p-1 ring-1 ring-maroon/15 ${full ? 'w-full' : ''}`}>
        <span aria-hidden="true" className="absolute bottom-1 top-1 rounded-full bg-maroon shadow-md transition-all duration-300 ease-out"
          style={{ left: pill.left, width: pill.width }} />
        {tabs.map((t) => {
          const on = t.id === value;
          return (
            <button key={t.id} data-tab={t.id} role="tab" aria-selected={on} type="button" onClick={() => onChange(t.id)}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition-colors sm:px-5 ${full ? 'flex-1' : ''} ${on ? 'text-onaccent' : 'text-charcoal-muted hover:text-charcoal'}`}>
              {t.label}
              {t.badge != null && <span className={`rounded-full px-1.5 text-[11px] ${on ? 'bg-white/25' : 'bg-maroon-soft text-maroon'}`}>{t.badge}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
