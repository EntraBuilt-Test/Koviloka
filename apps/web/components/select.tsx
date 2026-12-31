'use client';
/**
 * Koviloka dropdown: replaces the computer's default <select>.
 * Rounded pill button → soft card list (bottom sheet on phones), with search for long lists,
 * a tick on the chosen option, and full keyboard support (↑ ↓ Enter Esc, type to search).
 */
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/lib/icons';

export type Option = { value: string; label: string; hint?: string; icon?: ReactNode };

export function Select({
  value, onChange, options, placeholder = 'Choose…', label, searchable, className = '', size = 'md', id, align = 'left',
}: {
  value: string; onChange: (v: string) => void; options: Option[]; placeholder?: string; label?: string;
  searchable?: boolean; className?: string; size?: 'sm' | 'md'; id?: string; align?: 'left' | 'right';
}) {
  const auto = useId();
  const listId = `${id ?? auto}-list`;
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<CSSProperties | null>(null);
  const canSearch = searchable ?? options.length > 12;
  const current = options.find((o) => o.value === value);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? options.filter((o) => `${o.label} ${o.hint ?? ''}`.toLowerCase().includes(s)) : options;
  }, [q, options]);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setHi(Math.max(0, options.findIndex((o) => o.value === value)));
    const wideScreen = window.matchMedia('(min-width: 640px)').matches;
    setTimeout(() => (canSearch && wideScreen ? search.current?.focus() : list.current?.focus()), 10);
    // The list is drawn in <body> (a portal) so headers with blur or overflow can never clip it.
    const place = () => {
      const r = btn.current?.getBoundingClientRect();
      if (!r || !window.matchMedia('(min-width: 640px)').matches) return setPos(null); // phone: bottom sheet
      const width = Math.max(r.width, 260);
      const below = window.innerHeight - r.bottom > 320 || r.top < 320;
      setPos({
        position: 'fixed', width, zIndex: 60,
        ...(align === 'right' ? { left: Math.max(8, r.right - width) } : { left: Math.min(r.left, window.innerWidth - width - 8) }),
        ...(below ? { top: r.bottom + 6 } : { bottom: window.innerHeight - r.top + 6 }),
      });
    };
    place();
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!wrap.current?.contains(t) && !panel.current?.contains(t)) setOpen(false);
    };
    const width = window.innerWidth;
    const close = () => { if (window.innerWidth !== width) setOpen(false); };
    document.addEventListener('pointerdown', away);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', place, true);
    return () => { document.removeEventListener('pointerdown', away); window.removeEventListener('resize', close); window.removeEventListener('scroll', place, true); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => { list.current?.querySelector(`[data-i="${hi}"]`)?.scrollIntoView({ block: 'nearest' }); }, [hi]);

  const pick = (o?: Option) => { if (!o) return; onChange(o.value); setOpen(false); };
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, shown.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(shown[hi]); }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
  };

  const pad = size === 'sm' ? 'h-10 rounded-full px-4 text-sm' : 'h-12 rounded-xl px-4 text-base';

  return (
    <div ref={wrap} className={`relative ${className}`}>
      {label && <span className="label">{label}</span>}
      <button
        ref={btn} id={id} type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (['ArrowDown', 'Enter', ' '].includes(e.key) && !open) { e.preventDefault(); setOpen(true); } }}
        className={`flex w-full items-center gap-2 border bg-surface text-left text-charcoal transition ${pad} ${open ? 'border-maroon ring-2 ring-maroon/20' : 'border-maroon/25 hover:border-maroon/60'}`}
      >
        {current?.icon}
        <span className={`min-w-0 flex-1 truncate ${current ? '' : 'text-charcoal-muted'}`}>{current ? current.label : placeholder}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"
          className={`shrink-0 text-maroon transition-transform duration-200 ${open ? 'rotate-180' : ''}`}><path d="M6 9l6 6 6-6" /></svg>
      </button>

      {open && typeof document !== 'undefined' && createPortal(
        <>
          {!pos && <div className="fixed inset-0 z-[55] bg-black/35" aria-hidden="true" onClick={() => setOpen(false)} />}
          <div ref={panel} style={pos ?? undefined}
            className={`kvl-pop border border-maroon/15 bg-ivory p-2 shadow-2xl ${pos ? 'rounded-2xl' : 'fixed inset-x-0 bottom-0 z-[60] max-h-[80vh] rounded-t-3xl pb-[max(env(safe-area-inset-bottom),10px)]'}`}>
            {!pos && <div className="mx-auto mb-2 mt-1 h-1.5 w-10 rounded-full bg-slot" aria-hidden="true" />}
            {canSearch && (
              <div className="flex items-center gap-2 rounded-xl bg-surface px-3">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-charcoal-muted" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
                <input ref={search} value={q} onChange={(e) => { setQ(e.target.value); setHi(0); }} onKeyDown={keys}
                  placeholder="Search…" aria-label="Search options" aria-controls={listId}
                  className="h-11 min-w-0 flex-1 bg-transparent text-base text-charcoal outline-none" />
              </div>
            )}
            <ul ref={list} id={listId} role="listbox" tabIndex={-1} onKeyDown={keys}
              aria-activedescendant={shown[hi] ? `${listId}-${hi}` : undefined}
              className={`mt-1 overflow-y-auto overscroll-contain outline-none ${pos ? 'max-h-72' : 'max-h-[60vh]'}`}>
              {shown.length === 0 && <li className="px-3 py-4 text-center text-sm text-charcoal-muted">No match</li>}
              {shown.map((o, i) => {
                const sel = o.value === value;
                return (
                  <li key={o.value || '__empty'} id={`${listId}-${i}`} data-i={i} role="option" aria-selected={sel}
                    onPointerEnter={() => setHi(i)} onClick={() => pick(o)}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${i === hi ? 'bg-maroon-soft' : ''}`}>
                    {o.icon}
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate ${sel ? 'font-bold text-maroon' : 'text-charcoal'}`}>{o.label}</span>
                      {o.hint && <span className="block truncate text-xs text-charcoal-muted">{o.hint}</span>}
                    </span>
                    {sel && <Icon name="check" size={18} strokeWidth={2.4} className="text-maroon" />}
                  </li>
                );
              })}
            </ul>
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}
