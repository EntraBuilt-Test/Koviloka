'use client';
import Link from 'next/link';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { INDIAN_STATES } from '@/lib/states';
import { usePrefs } from '@/lib/preferences';
import { AutoReveal } from '@/components/motion';
import { Select } from '@/components/select';
import { Tabs } from '@/components/tabs';
import { Icon } from '@/lib/icons';

/** [state, district, town, temple, deity, sacredSets, festival] from the Koviloka temple directory sheet */
type Row = [string, string, string, string, string, string, string];

const SETS = [
  'Paadal Petra Sthalam', 'Divya Desam', 'Jyotirlinga', 'Shakti Peetha', 'Navagraha', 'Arupadai Veedu',
  'Pancha Bhoota Sthalam', 'Ashtavinayak', 'Char Dham', 'Chota Char Dham', 'State highlight',
];
const setsOf = (s: string) => s.split(/[;,]\s*/).filter(Boolean).map((x) => x.replace(/ #\d+$/, '').replace('Maha Shakti Peetha (18)', 'Shakti Peetha'));
const PAGE = 24;

function TemplesInner() {
  const { tr } = usePrefs();
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState(params.get('tab') === 'all' ? 'all' : 'partners');
  const [q, setQ] = useState(params.get('q') ?? '');
  const [service, setService] = useState(params.get('service') ?? '');
  const [state, setState] = useState('');
  const [set, setSet] = useState('');
  const [live, setLive] = useState(false);
  const [temples, setTemples] = useState<any[] | null>(null);
  const [offline, setOffline] = useState(false);
  const [dir, setDir] = useState<Row[] | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [asked, setAsked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try { setAsked(JSON.parse(localStorage.getItem('kvl-asked') ?? '{}')); } catch { /* private mode */ }
    fetch('/directory.json').then((r) => r.json()).then(setDir).catch(() => setDir([]));
  }, []);

  useEffect(() => {
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (service) qs.set('service', service);
    if (state) qs.set('state', state);
    if (live) qs.set('liveDarshan', 'true');
    const t = setTimeout(() => api(`/temples?${qs}`).then((r) => { setOffline(false); setTemples(r); }).catch(() => { setOffline(true); setTemples([]); }), 250);
    return () => clearTimeout(t);
  }, [q,service, state, live]);

  useEffect(() => setLimit(PAGE), [q, state, set, tab]);

  const switchTab = (id: string) => {
    setTab(id);
    const sp = new URLSearchParams(params.toString());
    id === 'all' ? sp.set('tab', 'all') : sp.delete('tab');
    router.replace(`/temples?${sp}`, { scroll: false });
  };

  const filtered = useMemo(() => {
    if (!dir) return [];
    const s = q.trim().toLowerCase();
    return dir.filter((r) =>
      (!state || r[0] === state) &&
      (!set || setsOf(r[5]).includes(set)) &&
      (!s || `${r[3]} ${r[4]} ${r[2]} ${r[1]} ${r[6]}`.toLowerCase().includes(s)));
  }, [dir, q, state, set]);

  const ask = async (r: Row) => {
    const key = `${r[0]}|${r[2]}|${r[3]}`;
    setAsked((a) => { const n = { ...a, [key]: true }; try { localStorage.setItem('kvl-asked', JSON.stringify(n)); } catch { /* ignore */ } return n; });
    api('/directory/requests', { method: 'POST', body: JSON.stringify({ state: r[0], town: r[2], temple: r[3] }) }).catch(() => undefined);
  };

  const dirStates = useMemo(() => {
    const c: Record<string, number> = {};
    (dir ?? []).forEach((r) => { c[r[0]] = (c[r[0]] ?? 0) + 1; });
    return Object.keys(c).sort((a, b) => (a === 'Tamil Nadu' ? -1 : b === 'Tamil Nadu' ? 1 : a.localeCompare(b))).map((s) => ({ value: s, label: s, hint: `${c[s]} temples` }));
  }, [dir]);
  const stateOpts = [{ value: '', label: tr('All states & UTs') }, ...(tab === 'all' ? dirStates : INDIAN_STATES.map((s) => ({ value: s, label: s })))];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <AutoReveal />
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-maroon">{tr('Temples of India')}</p>
      <h1 className="mt-1 text-4xl font-bold sm:text-5xl">{tr('Explore temples')}</h1>

      <Tabs className="mt-6" value={tab} onChange={switchTab} tabs={[
        { id: 'partners', label: <><Icon name="shield" size={16} /> {tr('Book now')}</>, badge: temples?.length ?? undefined },
        { id: 'all', label: <><Icon name="temple" size={16} /> {tr('All temples')}</>, badge: dir?.length ?? undefined },
      ]} />
      <p className="mt-3 text-sm text-charcoal-muted">
        {tab === 'partners'
          ? tr('Temples that have joined Koviloka. Book Archanai, donate and watch darshan.')
          : tr('Famous and sacred temples across India. Not on Koviloka yet: tap “Request this temple” and we’ll invite them.')}
      </p>

      <div className="card mt-5 grid gap-3 !p-3 sm:!p-4 md:grid-cols-[1fr_220px_220px]">
        <label className="flex h-12 items-center gap-2 rounded-xl border border-maroon/25 bg-ivory px-4 focus-within:border-maroon focus-within:ring-2 focus-within:ring-maroon/20">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-charcoal-muted" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input className="min-w-0 flex-1 bg-transparent text-charcoal outline-none" placeholder={tr('Temple, deity, town or festival')} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        </label>
        <Select value={state} onChange={setState} options={stateOpts} />
        {tab === 'all' ? (
          <Select value={set} onChange={setSet} options={[{ value: '', label: tr('All sacred sets') }, ...SETS.map((s) => ({ value: s, label: s }))]} />
        ) : (
          <button type="button" onClick={() => setLive((l) => !l)} aria-pressed={live}
            className={`flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-bold transition ${live ? 'border-maroon bg-maroon text-onaccent' : 'border-maroon/25 text-charcoal hover:border-maroon'}`}>
            <span className={`h-2.5 w-2.5 rounded-full ${live ? 'bg-white' : 'bg-maroon'} ${live ? 'animate-pulse' : ''}`} /> {tr('Live darshan only')}
          </button>
        )}
      </div>

      {tab === 'partners' ? (
        temples === null ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((n) => <div key={n} className="h-56 animate-pulse rounded-3xl bg-surface" />)}</div>
        ) : offline ? (
          <p className="card mt-8 text-center text-maroon">{tr("Can't reach the Koviloka server right now. Please try again in a minute.")}</p>
        ) : temples.length === 0 ? (
          <div className="card mt-8 text-center">
            <p className="text-charcoal-muted">{tr('No partner temples match yet.')}</p>
            <button className="btn-ghost mt-4" onClick={() => switchTab('all')}>{tr('Search all temples instead')}</button>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {temples.map((t, i) => (
              <Link key={t.id} href={`/temples/${t.slug}`} data-reveal style={{ '--d': `${(i % 6) * 60}ms` } as any} className="lift zoom flex flex-col overflow-hidden rounded-3xl bg-surface ring-1 ring-maroon/10">
                {t.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.coverImageUrl} alt={t.name} className="aspect-[16/10] w-full object-cover" />
                ) : (
                  <div className="grid aspect-[16/10] place-items-center bg-gradient-to-br from-maroon to-turmeric p-4 text-center font-display text-lg font-bold text-white">{t.name}</div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap gap-2">
                    <span className="chip gap-1"><Icon name="shield" size={12} /> {tr('Verified partner')}</span>
                    {t.offersLiveDarshan && <span className="chip">{tr('Live darshan')}</span>}
                  </div>
                  <h2 className="mt-3 text-xl font-bold">{t.name}</h2>
                  <p className="text-sm text-charcoal-muted">{t.city}, {t.state}</p>
                  {t.deities?.[0] && <p className="mt-2 text-sm">{t.deities[0].name}{t.deities[0].localName ? ` · ${t.deities[0].localName}` : ''}</p>}
                  <p className="mt-auto pt-4 text-sm font-bold text-maroon">{t._count?.services ?? 0} {tr('services')} · {tr('Book →')}</p>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : dir === null ? (
        <p className="py-16 text-center text-charcoal-muted">{tr('Loading temples…')}</p>
      ) : (
        <>
          <p className="mt-6 text-sm text-charcoal-muted"><b className="text-charcoal">{filtered.length.toLocaleString('en-IN')}</b> {tr('temples')}</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.slice(0, limit).map((r, i) => {
              const key = `${r[0]}|${r[2]}|${r[3]}`;
              const sets = Array.from(new Set(setsOf(r[5])));
              return (
                <article key={key} data-reveal style={{ '--d': `${(i % 6) * 50}ms` } as any} className="lift flex flex-col rounded-3xl bg-surface p-5 ring-1 ring-maroon/10">
                  <div className="flex flex-wrap gap-1.5">
                    {sets.map((s) => <span key={s} className={`chip ${s === 'State highlight' ? '!bg-slot !text-charcoal-muted' : ''}`}>{s}</span>)}
                  </div>
                  <h2 className="mt-3 text-lg font-bold leading-snug">{r[3]}</h2>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-charcoal-muted"><Icon name="home" size={14} /> {[r[2], r[1], r[0]].filter(Boolean).join(', ')}</p>
                  {r[4] && <p className="mt-2 inline-flex items-center gap-1.5 text-sm"><Icon name="star" size={14} className="text-maroon" /> {r[4]}</p>}
                  {r[6] && <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-charcoal-muted"><Icon name="calendar" size={14} className="text-maroon" /> {r[6]}</p>}
                  <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                    <span className="text-xs text-charcoal-muted">{tr('Not on Koviloka yet')}</span>
                    {asked[key] ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-maroon-soft px-3 py-1.5 text-xs font-bold text-maroon"><Icon name="check" size={14} strokeWidth={2.4} /> {tr('Requested')}</span>
                    ) : (
                      <button type="button" onClick={() => ask(r)} className="rounded-full border border-maroon/40 px-3 py-1.5 text-xs font-bold text-maroon hover:bg-maroon hover:text-onaccent">{tr('Request this temple')}</button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          {filtered.length > limit && (
            <div className="mt-8 text-center">
              <button className="btn-ghost" onClick={() => setLimit((l) => l + PAGE * 2)}>{tr('Show more')} ({(filtered.length - limit).toLocaleString('en-IN')} {tr('left')})</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function TemplesPage() {
  return <Suspense><TemplesInner /></Suspense>;
}