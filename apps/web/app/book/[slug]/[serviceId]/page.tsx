'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, rupees } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';
import { Icon, KIND_ICON, KIND_LABEL, type IconName } from '@/lib/icons';
import { NAKSHATRAS, RASIS } from '@/lib/astro';
import { Select } from '@/components/select';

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

const PLACEHOLDER: Record<string, string> = {
  FULL_NAME: 'e.g. Lakshmi', PET_NAME: 'e.g. Bruno', VEHICLE_REGISTRATION: 'e.g. TN 07 AB 1234',
  BUSINESS_NAME: 'e.g. Sri Murugan Stores', PROPERTY_ADDRESS: 'Door no, street, town', GOTRA: 'e.g. Kashyapa',
};

const time12 = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const partOfDay = (hhmm: string): [string, IconName] => {
  const h = Number(hhmm.slice(0, 2));
  return h < 12 ? ['Morning', 'sunrise'] : h < 16 ? ['Afternoon', 'sun'] : ['Evening', 'moon'];
};
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function Step({ n, icon, title, hint, done, children }: { n: number; icon: IconName; title: string; hint?: string; done?: boolean; children: ReactNode }) {
  return (
    <section className="card !p-5 sm:!p-6">
      <div className="flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${done ? 'bg-maroon text-onaccent' : 'bg-maroon-soft text-maroon'}`}>
          {done ? <Icon name="check" size={20} strokeWidth={2.4} /> : <Icon name={icon} size={20} />}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-maroon">Step {n}</p>
          <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-charcoal-muted">{hint}</p>}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Field({ r, value, onChange }: { r: any; value: string; onChange: (v: string) => void }) {
  const label = <span className="label">{r.label}{r.isRequired ? <span className="text-maroon"> *</span> : <span className="font-normal"> (optional)</span>}</span>;
  const list = r.field === 'NAKSHATRA' ? NAKSHATRAS : r.field === 'RASI' ? RASIS : null;
  if (list)
    return (
      <div className="block">
        {label}
        <Select value={value} onChange={onChange} searchable placeholder={r.isRequired ? 'Choose…' : 'Not sure / skip'}
          options={[...(r.isRequired ? [] : [{ value: '', label: 'Not sure / skip' }]), ...list.map(([en, ta]) => ({ value: en, label: en, hint: ta }))]} />
      </div>
    );
  return (
    <label className="block">
      {label}
      <input className="input !bg-surface" value={value} onChange={(e) => onChange(e.target.value)}
        type={r.field === 'DATE_OF_BIRTH' ? 'date' : 'text'} placeholder={PLACEHOLDER[r.field] ?? ''}
        autoComplete={r.field === 'FULL_NAME' ? 'name' : 'off'} />
    </label>
  );
}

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
    api(`/services/${serviceId}/slots?from=${ymd(new Date())}`).then(setSlots).catch((e) => setError(e.message));
  }, [slug, serviceId]);

  const service = temple?.services?.find((s: any) => s.id === serviceId);
  const allowed: string[] = service?.allowedEntityKinds ?? [];
  const usable = profiles.filter((p) => allowed.includes(p.kind));
  const dates = useMemo(() => Array.from(new Set(slots.map((s) => s.date))), [slots]);
  const daySlots = slots.filter((s) => s.date === date);
  const reqsFor = (kind: string) => {
    const r = (service?.requirements ?? []).filter((x: any) => x.appliesTo.includes(kind));
    return r.length ? r : [{ field: 'FULL_NAME', label: 'Name', isRequired: true }];
  };

  // Open with one empty name card and the first open date, so nothing looks empty.
  useEffect(() => {
    if (service && items.length === 0) setItems([{ key: 't0', kind: allowed[0] ?? 'PERSON', label: '', details: {} }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service]);
  useEffect(() => { if (!date && dates.length) setDate(dates[0]); }, [dates, date]);

  const max = service?.maxProfilesPerBooking ?? 5;
  const toggleProfile = (p: any) => {
    setItems((cur) => {
      if (cur.some((i) => i.profileId === p.id)) return cur.filter((i) => i.profileId !== p.id);
      const kept = cur.filter((i) => i.profileId || Object.values(i.details).some(Boolean)); // drop the untouched empty card
      return kept.length >= max ? kept : [...kept, { key: p.id, profileId: p.id, kind: p.kind, label: p.displayName, details: fromProfile(p) }];
    });
  };
  const addTyped = () => setItems((cur) => (cur.length >= max ? cur : [...cur, { key: `t${Date.now()}`, kind: allowed[0] ?? 'PERSON', label: '', details: {} }]));
  const setDetail = (key: string, field: string, value: string) =>
    setItems((cur) => cur.map((i) => (i.key === key ? { ...i, details: { ...i.details, [field]: value } } : i)));

  const missing = items.flatMap((i) => reqsFor(i.kind).filter((r: any) => r.isRequired && !(i.details[r.field] ?? '').trim()));
  const whoDone = items.length > 0 && missing.length === 0;
  const slot = slots.find((s) => s.id === slotId);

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
  if (!temple || !service)
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        {[0, 1, 2].map((n) => <div key={n} className="mb-5 h-40 animate-pulse rounded-3xl bg-surface" />)}
      </div>
    );

  const count = Math.max(items.length, 1);
  const total = service.priceMinor * count;
  const ready = whoDone && !!slotId;
  const cta = !whoDone ? 'Fill in the name details' : !slotId ? 'Pick a time' : busy ? 'Holding your seat…' : 'Hold my seat & pay';
  const today = ymd(new Date());
  const tomorrow = ymd(new Date(Date.now() + 86400000));
  const groups = daySlots.reduce<Record<string, any[]>>((g, s) => { (g[partOfDay(s.startTime)[0]] ??= []).push(s); return g; }, {});

  return (
    <div className="mx-auto max-w-5xl px-4 pb-32 pt-6 sm:px-8 lg:pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <Link href={`/temples/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-maroon">
            <Icon name="temple" size={16} /> {temple.name}
          </Link>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{service.name}</h1>
          <div className="mt-2 flex flex-wrap gap-2 text-sm">
            <span className="chip inline-flex items-center gap-1"><Icon name="flame" size={14} /> {rupees(service.priceMinor)} per name</span>
            <span className="chip inline-flex items-center gap-1"><Icon name="clock" size={14} /> about {service.durationMinutes} min</span>
            {service.prasadamAvailable && <span className="chip">Prasadam available</span>}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          {/* 1. Who */}
          <Step n={1} icon="users" title="Who is this prayer for?" done={whoDone}
            hint={`Up to ${max} names in one booking · ${rupees(service.priceMinor)} each`}>
            {usable.length > 0 && (
              <>
                <p className="label">Your saved family</p>
                <div className="mb-4 flex flex-wrap gap-2">
                  {usable.map((p) => {
                    const on = items.some((i) => i.profileId === p.id);
                    return (
                      <button key={p.id} type="button" onClick={() => toggleProfile(p)} aria-pressed={on}
                        className={`inline-flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm ring-1 transition ${on ? 'bg-maroon text-onaccent ring-maroon' : 'bg-surface ring-maroon/25 hover:ring-maroon'}`}>
                        <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${on ? 'bg-white/20' : 'bg-maroon-soft text-maroon'}`}>
                          {on ? <Icon name="check" size={14} strokeWidth={2.6} /> : p.displayName.slice(0, 1).toUpperCase()}
                        </span>
                        {p.displayName}{p.relationship ? <span className="opacity-70">· {p.relationship}</span> : null}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <div className="flex flex-col gap-3">
              {items.map((i, n) => (
                <div key={i.key} className="rounded-2xl border border-maroon/15 bg-ivory p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <b className="inline-flex min-w-0 items-center gap-2">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-maroon-soft text-maroon"><Icon name={KIND_ICON[i.kind] ?? 'user'} size={15} /></span>
                      <span className="truncate">{i.profileId ? i.label : `Name ${n + 1}`}</span>
                    </b>
                    {items.length > 1 || i.profileId ? (
                      <button type="button" aria-label="Remove this name" onClick={() => setItems((c) => c.filter((x) => x.key !== i.key))}
                        className="grid h-8 w-8 place-items-center rounded-full text-charcoal-muted hover:bg-maroon-soft hover:text-maroon">
                        <Icon name="x" size={16} />
                      </button>
                    ) : null}
                  </div>
                  {!i.profileId && allowed.length > 1 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {allowed.map((k) => (
                        <button key={k} type="button" onClick={() => setItems((c) => c.map((x) => (x.key === i.key ? { ...x, kind: k } : x)))}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ring-1 ${i.kind === k ? 'bg-maroon text-onaccent ring-maroon' : 'ring-maroon/25'}`}>
                          <Icon name={KIND_ICON[k] ?? 'star'} size={15} /> {KIND_LABEL[k] ?? k}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {reqsFor(i.kind).map((r: any) => (
                      <Field key={r.field + r.label} r={r} value={i.details[r.field] ?? ''} onChange={(v) => setDetail(i.key, r.field, v)} />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {items.length < max && (
              <button type="button" onClick={addTyped}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-maroon/30 py-3 font-medium text-maroon hover:bg-maroon-soft">
                <Icon name="plus" size={18} /> Add another name
              </button>
            )}
            {usable.length === 0 && (
              <p className="mt-3 text-sm text-charcoal-muted">
                Tip: save your family once in <Link href="/account" className="text-maroon underline">My profiles</Link> and pick them here with one tap.
              </p>
            )}
          </Step>

          {/* 2. When */}
          <Step n={2} icon="calendar" title="Pick a date and time" done={!!slotId} hint="Times are temple time (IST)">
            {dates.length === 0 ? (
              <p className="rounded-2xl bg-ivory p-4 text-charcoal-muted">The temple hasn’t opened any dates yet. Please check back soon.</p>
            ) : (
              <>
                <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {dates.map((d) => {
                    const dt = new Date(`${d}T00:00:00`);
                    const on = date === d;
                    const tag = d === today ? 'Today' : d === tomorrow ? 'Tomorrow' : dt.toLocaleDateString('en-IN', { weekday: 'short' });
                    return (
                      <button key={d} type="button" onClick={() => { setDate(d); setSlotId(''); }} aria-pressed={on}
                        className={`w-[74px] shrink-0 snap-start rounded-2xl py-2.5 text-center ring-1 transition ${on ? 'bg-maroon text-onaccent ring-maroon shadow-md' : 'bg-surface ring-maroon/20 hover:ring-maroon'}`}>
                        <span className="block text-[11px] font-medium">{tag}</span>
                        <b className="block font-display text-2xl leading-tight">{dt.getDate()}</b>
                        <span className="block text-[11px]">{dt.toLocaleDateString('en-IN', { month: 'short' })}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-col gap-4">
                  {Object.entries(groups).map(([part, list]) => (
                    <div key={part}>
                      <p className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-charcoal-muted">
                        <Icon name={partOfDay(list[0].startTime)[1]} size={16} /> {part}
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {list.map((s) => {
                          const on = slotId === s.id;
                          const full = s.seatsLeft <= 0;
                          return (
                            <button key={s.id} type="button" disabled={full} onClick={() => setSlotId(s.id)} aria-pressed={on}
                              className={`rounded-2xl px-3 py-3 text-left ring-1 transition disabled:opacity-40 ${on ? 'bg-maroon text-onaccent ring-maroon shadow-md' : 'bg-surface ring-maroon/20 hover:ring-maroon'}`}>
                              <b className="block text-lg">{time12(s.startTime)}</b>
                              <span className={`text-xs ${on ? 'opacity-90' : s.seatsLeft <= 3 ? 'font-bold text-maroon' : 'text-charcoal-muted'}`}>
                                {full ? 'Full' : s.seatsLeft <= 3 ? `Only ${s.seatsLeft} left` : `${s.seatsLeft} seats open`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Step>

          {/* 3. Note */}
          <Step n={3} icon="note" title="A word for the priest" hint="Optional: an occasion or prayer intention">
            <textarea className="input min-h-24" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Amma’s 60th birthday, for good health" />
            <p className="mt-1 text-right text-xs text-charcoal-muted">{notes.length}/500</p>
          </Step>
        </div>

        {/* Summary (desktop: sticky side card) */}
        <aside className="card hidden flex-col gap-4 lg:sticky lg:top-24 lg:flex">
          <Summary service={service} items={items} slot={slot} count={count} total={total} />
          {error && <p className="error">{error}</p>}
          <button className="btn-primary w-full !py-3.5 text-base" disabled={!ready || busy} onClick={submit}>
            {ready && <Icon name="lock" size={18} />} {cta}
          </button>
          <Trust />
        </aside>
      </div>

      {/* Phone: total + button always at the bottom of the screen */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-maroon/15 bg-ivory/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur lg:hidden">
        {error && <p className="error mb-2 text-sm">{error}</p>}
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-charcoal-muted">{count} name{count > 1 ? 's' : ''}{slot ? ` · ${new Date(`${slot.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${time12(slot.startTime)}` : ''}</p>
            <b className="font-display text-xl">{rupees(total)}</b>
          </div>
          <button className="btn-primary !px-5 !py-3" disabled={!ready || busy} onClick={submit}>
            {ready ? 'Hold & pay' : cta}
          </button>
        </div>
      </div>
    </div>
  );
}

function Summary({ service, items, slot, count, total }: any) {
  const names = items.map((i: Item) => i.details.FULL_NAME || i.details.PET_NAME || i.details.BUSINESS_NAME || i.details.VEHICLE_REGISTRATION || i.label).filter(Boolean);
  return (
    <>
      <h2 className="text-xl font-bold">Your booking</h2>
      <ul className="flex flex-col gap-3 text-sm">
        <li className="flex gap-3"><Icon name="flame" className="mt-0.5 text-maroon" /><span><b>{service.name}</b><br /><span className="text-charcoal-muted">{rupees(service.priceMinor)} × {count}</span></span></li>
        <li className="flex gap-3"><Icon name="users" className="mt-0.5 text-maroon" /><span className={names.length ? '' : 'text-charcoal-muted'}>{names.length ? names.join(', ') : 'No names yet'}</span></li>
        <li className="flex gap-3"><Icon name="calendar" className="mt-0.5 text-maroon" />
          <span className={slot ? '' : 'text-charcoal-muted'}>
            {slot ? `${new Date(`${slot.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · ${time12(slot.startTime)}` : 'No time picked yet'}
          </span>
        </li>
      </ul>
      <div className="flex justify-between border-t border-maroon/15 pt-3 text-sm text-charcoal-muted"><span>Service fee</span><span>shown before you pay</span></div>
      <div className="flex items-baseline justify-between"><b className="text-lg">Total</b><b className="font-display text-2xl">{rupees(total)}</b></div>
    </>
  );
}

function Trust() {
  return (
    <ul className="flex flex-col gap-2 border-t border-maroon/15 pt-4 text-xs text-charcoal-muted">
      <li className="flex items-center gap-2"><Icon name="clock" size={16} className="text-maroon" /> Seat held for 15 minutes while you pay</li>
      <li className="flex items-center gap-2"><Icon name="refund" size={16} className="text-maroon" /> Full refund if the temple can’t perform it</li>
      <li className="flex items-center gap-2"><Icon name="shield" size={16} className="text-maroon" /> Performed by the temple’s own priest</li>
    </ul>
  );
}

export default function BookPage({ params }: { params: { slug: string; serviceId: string } }) {
  return <RequireLogin><Book slug={params.slug} serviceId={params.serviceId} /></RequireLogin>;
}
