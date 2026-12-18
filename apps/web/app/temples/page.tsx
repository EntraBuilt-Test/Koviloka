'use client';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { INDIAN_STATES } from '@/lib/states';
import { AutoReveal } from '@/components/motion';

function TemplesInner() {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [state, setState] = useState('');
  const [live, setLive] = useState(false);
  const [temples, setTemples] = useState<any[] | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (state) qs.set('state', state);
    if (live) qs.set('liveDarshan', 'true');
    const t = setTimeout(() => api(`/temples?${qs}`).then((r) => { setOffline(false); setTemples(r); }).catch(() => { setOffline(true); setTemples([]); }), 250);
    return () => clearTimeout(t);
  }, [q, state, live]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <AutoReveal />
      <h1 className="text-4xl">Explore temples</h1>
      <p className="mt-2 text-charcoal-muted">Only verified partner temples are shown.</p>

      <div className="card mt-6 grid gap-3 !p-4 sm:grid-cols-[1fr_200px_auto]">
        <input className="input" placeholder="Temple, deity or city" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select className="input" value={state} onChange={(e) => setState(e.target.value)} aria-label="State">
          <option value="">All states</option>
          {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="flex items-center gap-2 px-2 text-sm">
          <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} className="h-5 w-5 accent-maroon" />
          Live darshan
        </label>
      </div>

      {temples === null ? (
        <p className="py-16 text-center text-charcoal-muted">Loading…</p>
      ) : offline ? (
        <p className="card mt-8 text-center text-maroon">Can&apos;t reach the Koviloka server right now. Please try again in a minute.</p>
      ) : temples.length === 0 ? (
        <p className="card mt-8 text-center text-charcoal-muted">No partner temples match your search yet.</p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {temples.map((t) => (
            <Link key={t.id} href={`/temples/${t.slug}`} data-reveal className="lift card overflow-hidden">
              {t.coverImageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.coverImageUrl} alt={t.name} className="-mx-6 -mt-6 mb-4 aspect-[16/10] w-[calc(100%+3rem)] max-w-none object-cover" />
              )}
              <div className="flex flex-wrap gap-2">
                <span className="chip">Verified partner</span>
                {t.offersLiveDarshan && <span className="chip !bg-maroon-soft">Live darshan</span>}
              </div>
              <h2 className="mt-3 text-2xl">{t.name}</h2>
              <p className="text-sm text-charcoal-muted">{t.city}, {t.state}</p>
              {t.deities?.[0] && <p className="mt-2 text-sm">Main deity: {t.deities[0].name}{t.deities[0].localName ? ` (${t.deities[0].localName})` : ''}</p>}
              <p className="mt-3 text-sm text-maroon">{t._count?.services ?? 0} services available</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TemplesPage() {
  return <Suspense><TemplesInner /></Suspense>;
}
