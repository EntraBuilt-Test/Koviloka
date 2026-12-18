'use client';
/** Temple page tabs for devotees: Donate, Music, Prasadam, Live darshan. */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, rupees, useAuth } from '@/lib/api';
import { Icon, type IconName } from '@/lib/icons';
import { usePlayer, type Track } from '@/lib/player';
import { loadRazorpay } from '@/lib/razorpay';

const PURPOSES: [string, string, string, IconName][] = [
  ['HUNDI', 'Hundi', 'உண்டியல்', 'flame'],
  ['ANNADANAM', 'Annadanam', 'அன்னதானம்', 'users'],
  ['ABHISHEKAM', 'Abhishekam', 'அபிஷேகம்', 'star'],
  ['RENOVATION', 'Renovation', 'திருப்பணி', 'temple'],
  ['GO_SEVA', 'Go seva', 'கோ சேவை', 'paw'],
];
const AMOUNTS = [101, 251, 501, 1001, 2501, 5001];

export function DonatePanel({ temple }: { temple: any }) {
  const { user } = useAuth();
  const router = useRouter();
  const [amount, setAmount] = useState(501);
  const [custom, setCustom] = useState('');
  const [purpose, setPurpose] = useState('HUNDI');
  const [name, setName] = useState('');
  const [anon, setAnon] = useState(false);
  const [message, setMessage] = useState('');
  const [info, setInfo] = useState<{ count: number; kovilokaFeePct: number; recent: any[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (user?.fullName && !name) setName(user.fullName); }, [user, name]);
  useEffect(() => { api(`/temples/by-slug/${temple.slug}/donors`).then(setInfo).catch(() => undefined); }, [temple.slug]);

  if (temple.donationsEnabled === false) return <p className="card mt-6 text-charcoal-muted">This temple is not accepting online donations right now.</p>;

  const rupeesValue = custom ? Number(custom) : amount;
  const valid = Number.isFinite(rupeesValue) && rupeesValue >= 10 && rupeesValue <= 500000 && name.trim().length >= 2;
  const fee = info ? Math.floor(rupeesValue * 100 * info.kovilokaFeePct / 100) : 0;

  const give = async () => {
    setError(''); setBusy(true);
    try {
      const c = await api(`/temples/${temple.id}/donations`, {
        method: 'POST',
        body: JSON.stringify({ amountMinor: Math.round(rupeesValue * 100), purpose, donorName: name.trim(), anonymous: anon, message: message || undefined }),
      });
      if (c.provider === 'sandbox') { router.push(`/donations/${c.reference}`); return; }
      if (!(await loadRazorpay())) throw new Error('Could not load the payment window. Check your connection.');
      new window.Razorpay({
        key: c.keyId, order_id: c.orderId, amount: c.amount, currency: c.currency, name: 'Koviloka', description: c.description,
        prefill: { name: name.trim(), email: user?.email ?? undefined, contact: user?.phone ?? undefined }, theme: { color: '#C8102E' },
        handler: async (r: any) => {
          try { await api('/donations/verify', { method: 'POST', body: JSON.stringify({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }) }); } catch { /* receipt page re-checks */ }
          router.push(`/donations/${c.reference}`);
        },
        modal: { ondismiss: () => setBusy(false) },
      }).open();
    } catch (e: any) { setError(e.message); setBusy(false); }
  };

  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="card flex flex-col gap-6 !p-5 sm:!p-6">
        <div>
          <p className="label">What is it for?</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {PURPOSES.map(([v, en, ta, ic]) => (
              <button key={v} type="button" onClick={() => setPurpose(v)} aria-pressed={purpose === v}
                className={`flex flex-col items-center gap-1 rounded-2xl px-2 py-3 text-center ring-1 transition ${purpose === v ? 'bg-maroon text-onaccent ring-maroon shadow-md' : 'bg-ivory ring-maroon/20 hover:ring-maroon'}`}>
                <Icon name={ic} size={22} />
                <b className="text-sm">{en}</b>
                <span className="font-tamil text-[11px] opacity-80">{ta}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="label">Amount</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {AMOUNTS.map((a) => (
              <button key={a} type="button" onClick={() => { setAmount(a); setCustom(''); }}
                className={`rounded-2xl py-3 font-display text-lg font-bold ring-1 transition ${!custom && amount === a ? 'bg-maroon text-onaccent ring-maroon shadow-md' : 'bg-ivory ring-maroon/20 hover:ring-maroon'}`}>₹{a.toLocaleString('en-IN')}</button>
            ))}
          </div>
          <label className="mt-2 flex h-12 items-center gap-2 rounded-xl border border-maroon/25 bg-ivory px-4 focus-within:border-maroon">
            <span className="font-bold text-charcoal-muted">₹</span>
            <input inputMode="numeric" value={custom} onChange={(e) => setCustom(e.target.value.replace(/[^\d]/g, ''))} placeholder="Other amount" className="min-w-0 flex-1 bg-transparent outline-none" />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="label">Your name (for the temple’s records)</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
          <label><span className="label">Prayer or message (optional)</span><input className="input" value={message} maxLength={300} onChange={(e) => setMessage(e.target.value)} placeholder="e.g. In memory of Thatha" /></label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-maroon" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> Don’t show my name on the temple page</label>
      </div>

      <aside className="card flex h-fit flex-col gap-4 lg:sticky lg:top-24">
        <b className="text-lg">Your offering</b>
        <div className="flex items-baseline justify-between"><span className="text-charcoal-muted">{PURPOSES.find((p) => p[0] === purpose)?.[1]}</span><b className="font-display text-3xl">₹{(rupeesValue || 0).toLocaleString('en-IN')}</b></div>
        {info && rupeesValue >= 10 && (
          <ul className="flex flex-col gap-1.5 rounded-2xl bg-ivory p-3 text-sm">
            <li className="flex justify-between"><span>Goes to {temple.name.split('(')[0].trim()}</span><b>{rupees(rupeesValue * 100 - fee)}</b></li>
            <li className="flex justify-between text-charcoal-muted"><span>Koviloka fee ({info.kovilokaFeePct}%)</span><span>{rupees(fee)}</span></li>
          </ul>
        )}
        {error && <p className="error">{error}</p>}
        <button className="btn-primary w-full !py-3.5" disabled={!valid || busy} onClick={give}><Icon name="lock" size={18} /> {busy ? 'Opening payment…' : 'Give securely'}</button>
        <p className="text-xs text-charcoal-muted">Paid through Razorpay (UPI, cards, net banking). The temple’s share is sent to the temple’s own bank account.</p>
        {info && info.count > 0 && (
          <div className="border-t border-maroon/15 pt-3">
            <p className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">{info.count} devotee{info.count > 1 ? 's have' : ' has'} given</p>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {info.recent.slice(0, 5).map((r, i) => <li key={i} className="flex items-center gap-2"><Icon name="flame" size={14} className="text-maroon" /> {r.name} · {PURPOSES.find((p) => p[0] === r.purpose)?.[1] ?? 'Offering'}</li>)}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}

export function MusicPanel({ temple }: { temple: any }) {
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const { current, playing, play } = usePlayer();
  useEffect(() => {
    api(`/temples/by-slug/${temple.slug}/tracks`).then((r: any[]) => setTracks(r.map((x) => ({ ...x, templeName: temple.name })))).catch(() => setTracks([]));
  }, [temple.slug, temple.name]);

  if (!tracks) return <div className="mt-6 h-40 animate-pulse rounded-3xl bg-surface" />;
  if (tracks.length === 0)
    return (
      <div className="card mt-6 flex flex-col items-center gap-2 py-10 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-maroon to-turmeric text-white"><Icon name="sunrise" size={26} /></span>
        <b className="text-lg">No songs released yet</b>
        <p className="max-w-md text-sm text-charcoal-muted">When this temple releases its own devotional songs, suprabhatam or nadaswaram recordings, you can listen here, wherever you are.</p>
      </div>
    );
  const isNew = (d: string) => Date.now() - new Date(d).getTime() < 14 * 86_400_000;
  return (
    <div className="mt-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-maroon to-maroon-light p-6 text-white">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-turmeric">Temple music</p>
        <h3 className="!text-white mt-1 text-2xl font-bold">Songs from {temple.name.split('(')[0].trim()}</h3>
        <button className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-bold text-maroon" onClick={() => play(tracks[0], tracks)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg> Play all
        </button>
      </div>
      <ol className="mt-3 flex flex-col">
        {tracks.map((t, i) => {
          const on = current?.id === t.id;
          return (
            <li key={t.id}>
              <button onClick={() => play(t, tracks)} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-surface ${on ? 'bg-maroon-soft' : ''}`}>
                <span className="w-6 text-center font-mono text-sm text-charcoal-muted">{on && playing ? '♪' : i + 1}</span>
                {t.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.coverUrl} alt="" className="h-11 w-11 rounded-xl object-cover" />
                ) : (
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-maroon to-turmeric text-white"><Icon name="sunrise" size={18} /></span>
                )}
                <span className="min-w-0 flex-1">
                  <b className={`block truncate ${on ? 'text-maroon' : ''}`}>{t.title}</b>
                  <span className="block truncate text-sm text-charcoal-muted">{[t.artist, t.deityName].filter(Boolean).join(' · ')}</span>
                </span>
                {isNew((t as any).releasedAt) && <span className="rounded-full bg-turmeric px-2 py-0.5 text-[11px] font-bold text-[#1A1A1A]">NEW</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function PrasadamPanel({ temple }: { temple: any }) {
  const [items, setItems] = useState<any[] | null>(null);
  useEffect(() => { api(`/temples/by-slug/${temple.slug}/prasadam`).then(setItems).catch(() => setItems([])); }, [temple.slug]);
  if (!items) return <div className="mt-6 h-40 animate-pulse rounded-3xl bg-surface" />;
  if (items.length === 0) return <p className="card mt-6 text-center text-charcoal-muted">This temple hasn’t listed prasadam for posting yet.</p>;
  const service = temple.services?.find((s: any) => s.prasadamAvailable) ?? temple.services?.[0];
  return (
    <div className="mt-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p, i) => (
          <article key={p.id} data-reveal style={{ '--d': `${i * 70}ms` } as any} className="lift card flex flex-col gap-2 !p-5">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-turmeric to-maroon text-white"><Icon name="flame" size={22} /></span>
            <b className="text-lg">{p.name}</b>
            {p.description && <p className="text-sm text-charcoal-muted">{p.description}</p>}
            <div className="mt-auto flex items-center justify-between pt-2">
              <b className="font-display text-xl text-maroon">{rupees(p.priceMinor)}</b>
              <span className="text-xs text-charcoal-muted">{p.internationalAllowed ? 'Ships worldwide' : 'India only'}</span>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-4 flex items-center gap-2 rounded-2xl bg-maroon-soft p-4 text-sm text-maroon">
        <Icon name="note" size={18} /> Prasadam is posted after your Archanai.
        {service && <Link href={`/book/${temple.slug}/${service.id}`} className="font-bold underline">Book an Archanai</Link>} and write the prasadam you want in “A word for the priest”.
      </p>
    </div>
  );
}

export function LivePanel({ temple }: { temple: any }) {
  const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => {
    const load = () => api(`/temples/by-slug/${temple.slug}/live`).then(setRows).catch(() => setRows([]));
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [temple.slug]);
  if (!rows) return <div className="mt-6 h-40 animate-pulse rounded-3xl bg-surface" />;
  const live = rows.find((r) => r.status === 'LIVE');
  const upcoming = rows.filter((r) => r.status === 'SCHEDULED');
  const past = rows.filter((r) => r.status === 'ENDED' && r.embedUrl);
  const fmt = (d: string) => new Date(d).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  return (
    <div className="mt-6 flex flex-col gap-5">
      {live ? (
        <div className="overflow-hidden rounded-3xl bg-black shadow-xl">
          <div className="flex items-center gap-2 bg-maroon px-4 py-2 text-sm font-bold text-white"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white" /> LIVE NOW · {live.title}</div>
          {live.embedUrl ? (
            <iframe src={live.embedUrl} title={live.title} className="aspect-video w-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          ) : <p className="p-6 text-white/80">The temple is setting up the stream. Please stay on this page.</p>}
        </div>
      ) : (
        <div className="card flex items-center gap-3 !p-5">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-maroon-soft text-maroon"><Icon name="sun" size={22} /></span>
          <div><b>Nothing live right now</b><p className="text-sm text-charcoal-muted">{upcoming.length ? 'The next darshan is below. This page updates by itself.' : 'The temple hasn’t scheduled a live darshan yet.'}</p></div>
        </div>
      )}
      {upcoming.length > 0 && (
        <div>
          <p className="label">Coming up (India time)</p>
          <ul className="flex flex-col gap-2">
            {upcoming.map((s) => (
              <li key={s.id} className="card flex items-center gap-3 !p-4">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-turmeric/25 text-maroon"><Icon name="calendar" size={18} /></span>
                <div className="min-w-0 flex-1"><b className="block truncate">{s.title}</b><span className="text-sm text-charcoal-muted">{fmt(s.scheduledAt)}</span></div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {past.length > 0 && (
        <div>
          <p className="label">Watch again</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {past.map((s) => (
              <div key={s.id} className="overflow-hidden rounded-2xl bg-surface ring-1 ring-maroon/10">
                <iframe src={s.embedUrl} title={s.title} className="aspect-video w-full" loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen />
                <p className="p-3 text-sm"><b>{s.title}</b> · {fmt(s.scheduledAt)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
