'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, rupees } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';

type Item = { key: string; profileId?: string; kind: string; label: string; details: Record<string, string> };

// What we can fill in automatically from a saved profile
const fromProfile = (p: any): Record<string, string> => ({
  FULL_NAME: p.displayName ?? '',
  ...(p.kind === 'PET' ? { PET_NAME: p.displayName } : {}),
  ...(p.kind === 'BUSINESS' ? { BUSINESS_NAME: p.displayName } : {}),
  ...(p.nakshatra ? { NAKSHATRA: p.nakshatra } : {}),
  ...(p.rasi ? { RASI: p.rasi } : {}),
  ...(p.gotra ? { GOTRA: p.gotra } : {}),
  ...(p.attributes?.registrationNo ? { VEHICLE_REGISTRATION: p.attributes.registrationNo } : {}),
  ...(p.attributes?.location ? { PROPERTY_ADDRESS: p.attributes.location } : {}),
});

function Book({ slug, serviceId }: { slug: string; serviceId: string }) {
  const router = useRouter();
  const [temple, setTemple] = useState<any>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [date, setDate] = useState('');
  const [slotId, setSlotId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [idem] = useState(() => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).replace(/-/g, ''));

  useEffect(() => {
    api(`/temples/${slug}`).then(setTemple).catch((e) => setError(e.message));
    api('/me/profiles').then(setProfiles).catch(() => setProfiles([]));
    api(`/services/${serviceId}/slots?from=${new Date().toISOString().slice(0, 10)}`).then(setSlots).catch((e) => setError(e.message));
  }, [slug, serviceId]);

  const service = temple?.services?.find((s: any) => s.id === serviceId);
  const allowed: string[] = service?.allowedEntityKinds ?? [];
  const usable = profiles.filter((p) => allowed.includes(p.kind));
  const dates = useMemo(() => Array.from(new Set(slots.map((s) => s.date))), [slots]);
  const daySlots = slots.filter((s) => s.date === date);
  const reqsFor = (kind: string) => (service?.requirements ?? []).filter((r: any) => r.appliesTo.includes(kind));

  const toggleProfile = (p: any) => {
    setItems((cur) => cur.some((i) => i.profileId === p.id)
      ? cur.filter((i) => i.profileId !== p.id)
      : [...cur, { key: p.id, profileId: p.id, kind: p.kind, label: p.displayName, details: fromProfile(p) }]);
  };
  const addTyped = () => setItems((cur) => [...cur, { key: `t${Date.now()}`, kind: allowed[0] ?? 'PERSON', label: 'New name', details: {} }]);
  const setDetail = (key: string, field: string, value: string) =>
    setItems((cur) => cur.map((i) => (i.key === key ? { ...i, details: { ...i.details, [field]: value } } : i)));

  const submit = async () => {
    setError(''); setBusy(true);
    try {
      const b = await api('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          serviceId, slotId, idempotencyKey: idem, specialNotes: notes || undefined,
          items: items.map((i) => ({ profileId: i.profileId, kind: i.profileId ? undefined : i.kind, details: i.details })),
        }),
      });
      router.push(`/bookings/${b.reference}`);
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  if (error && !temple) return <p className="card mx-auto mt-10 max-w-lg text-center">{error}</p>;
  if (!temple || !service) return <p className="py-20 text-center text-charcoal-muted">Loading…</p>;

  const total = service.priceMinor * Math.max(items.length, 1);
  const ready = items.length > 0 && slotId;

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
      <p className="eyebrow">{temple.name}</p>
      <h1 className="mt-1 text-4xl font-bold">Book {service.name}</h1>

      <div className="mt-8 flex flex-wrap gap-8">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-8">
          {/* 1. who */}
          <section className="card">
            <h2 className="text-2xl font-bold">1 · Who is it for?</h2>
            <p className="mt-1 text-sm text-charcoal-muted">This service can be booked for: {allowed.map((k) => k.toLowerCase()).join(', ')}. Up to {service.maxProfilesPerBooking} names.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {usable.map((p) => {
                const on = items.some((i) => i.profileId === p.id);
                return (
                  <button key={p.id} type="button" onClick={() => toggleProfile(p)} aria-pressed={on}
                    className={`rounded-full px-4 py-2 text-sm ring-1 ${on ? 'bg-maroon text-onaccent ring-maroon' : 'ring-maroon/30'}`}>
                    {p.displayName}{p.relationship ? ` · ${p.relationship}` : ''}
                  </button>
                );
              })}
              <button type="button" onClick={addTyped} className="rounded-full px-4 py-2 text-sm text-maroon ring-1 ring-maroon/30">+ Type a name</button>
            </div>
            {usable.length === 0 && <p className="mt-3 text-sm text-charcoal-muted">Tip: save family members once under “My profiles” and pick them here every time.</p>}

            {items.map((i, n) => (
              <div key={i.key} className="mt-5 rounded-2xl border border-maroon/15 p-4">
                <div className="flex items-center justify-between">
                  <b>Name {n + 1}{i.profileId ? ` · ${i.label}` : ''}</b>
                  <button className="text-sm text-maroon" onClick={() => setItems((c) => c.filter((x) => x.key !== i.key))}>Remove</button>
                </div>
                {!i.profileId && allowed.length > 1 && (
                  <select className="input mt-3 max-w-xs" value={i.kind} onChange={(e) => setItems((c) => c.map((x) => (x.key === i.key ? { ...x, kind: e.target.value } : x)))}>
                    {allowed.map((k) => <option key={k} value={k}>{k.toLowerCase()}</option>)}
                  </select>
                )}
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {(reqsFor(i.kind).length ? reqsFor(i.kind) : [{ field: 'FULL_NAME', label: 'Name', isRequired: true }]).map((r: any) => (
                    <label key={r.field + r.label}>
                      <span className="label">{r.label}{r.isRequired ? '' : ' (optional)'}</span>
                      <input className="input" value={i.details[r.field] ?? ''} onChange={(e) => setDetail(i.key, r.field, e.target.value)} />
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </section>

          {/* 2. when */}
          <section className="card">
            <h2 className="text-2xl font-bold">2 · Pick a date and time</h2>
            {dates.length === 0 ? (
              <p className="mt-3 text-charcoal-muted">The temple hasn’t opened any dates yet. Please check back soon.</p>
            ) : (
              <>
                <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
                  {dates.map((d) => {
                    const dt = new Date(`${d}T00:00:00`);
                    return (
                      <button key={d} type="button" onClick={() => { setDate(d); setSlotId(''); }}
                        className={`min-w-[72px] rounded-2xl px-3 py-2 text-center ring-1 ${date === d ? 'bg-maroon text-onaccent ring-maroon' : 'ring-maroon/25'}`}>
                        <span className="block text-xs">{dt.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                        <b className="block text-lg">{dt.getDate()}</b>
                        <span className="block text-xs">{dt.toLocaleDateString(undefined, { month: 'short' })}</span>
                      </button>
                    );
                  })}
                </div>
                {date && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {daySlots.map((s) => (
                      <button key={s.id} type="button" onClick={() => setSlotId(s.id)}
                        className={`rounded-full px-4 py-2 text-sm ring-1 ${slotId === s.id ? 'bg-maroon text-onaccent ring-maroon' : 'ring-maroon/30'}`}>
                        {s.startTime} · {s.seatsLeft} left
                      </button>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-xs text-charcoal-muted">Times are temple time (IST).</p>
              </>
            )}
          </section>

          <section className="card">
            <h2 className="text-2xl font-bold">3 · Anything for the priest? (optional)</h2>
            <textarea className="input mt-3 min-h-20" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Prayer intention, occasion…" />
          </section>
        </div>

        {/* summary */}
        <aside className="card flex h-fit min-w-0 flex-[1_1_300px] flex-col gap-3">
          <h2 className="text-2xl font-bold">Summary</h2>
          <div className="flex justify-between text-sm"><span>{service.name} × {Math.max(items.length, 1)}</span><span>{rupees(total)}</span></div>
          <div className="flex justify-between text-sm text-charcoal-muted"><span>Service fee</span><span>shown at payment</span></div>
          <div className="flex justify-between border-t border-maroon/15 pt-3 text-lg"><b>Total</b><b>{rupees(total)}</b></div>
          {error && <p className="error">{error}</p>}
          <button className="btn-primary w-full" disabled={!ready || busy} onClick={submit}>Hold my seat & pay</button>
          <p className="text-xs text-charcoal-muted">Your seat is held for 15 minutes while you pay. Full refund if the temple can’t perform it.</p>
        </aside>
      </div>
    </div>
  );
}

export default function BookPage({ params }: { params: { slug: string; serviceId: string } }) {
  return <RequireLogin><Book slug={params.slug} serviceId={params.serviceId} /></RequireLogin>;
}
