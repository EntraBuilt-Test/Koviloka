'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, rupees } from '@/lib/api';
import { STATUS_LABEL, STATUS_TONE } from '@/lib/status';
import { RequireLogin } from '@/components/chrome';
import { Select } from '@/components/select';
import { Tabs } from '@/components/tabs';
import { PartnerMusic, PartnerLive, PartnerPrasadam, PartnerDonations, PartnerPayouts } from './extra';

const KINDS = ['PERSON', 'PET', 'VEHICLE', 'PROPERTY', 'BUSINESS', 'OTHER'];
const FIELDS: [string, string][] = [
  ['FULL_NAME', 'Name'], ['NAKSHATRA', 'Nakshatra'], ['RASI', 'Rasi'], ['GOTRA', 'Gotra'],
  ['DATE_OF_BIRTH', 'Date of birth'], ['PET_NAME', 'Pet name'], ['VEHICLE_REGISTRATION', 'Vehicle registration'],
  ['PROPERTY_ADDRESS', 'Property address'], ['BUSINESS_NAME', 'Business name'], ['PRAYER_INTENTION', 'Prayer intention'],
];

function Manage({ templeId }: { templeId: string }) {
  const [temple, setTemple] = useState<any>(null);
  const [tab, setTab] = useState('bookings');
  const [error, setError] = useState('');

  const loadTemple = useCallback(async () => {
    try {
      const mine = await api('/temples/mine');
      const row = mine.find((t: any) => t.id === templeId);
      if (!row) throw new Error('You do not manage this temple.');
      setTemple(await api(`/temples/${row.slug}`));
    } catch (e: any) { setError(e.message); }
  }, [templeId]);
  useEffect(() => { loadTemple(); }, [loadTemple]);

  if (error) return <p className="card mx-auto mt-10 max-w-lg text-center">{error}</p>;
  if (!temple) return <p className="py-20 text-center">Loading…</p>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <p className="chip">{temple.status?.replace('_', ' ')} · {temple.fulfilmentMode?.replace('_', ' ').toLowerCase()}</p>
      {temple.coverImageUrl && (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={temple.coverImageUrl} alt="" className="mb-4 h-48 w-full rounded-2xl object-cover" />
)}
<h1 className="mt-2 text-4xl">{temple.name}</h1>
<a href={`/partner/${temple.id}/offers`} className="btn-ghost mt-3 inline-flex">Offers & events</a>
      {temple.status === 'PENDING_REVIEW' && (
        <p className="mt-3 rounded-xl bg-gold-soft px-4 py-3 text-sm">Awaiting verification by the Koviloka team. Devotees can’t see this temple yet.</p>
      )}
      <Tabs className="mt-6" value={tab} onChange={setTab} tabs={[
        { id: 'bookings', label: 'Bookings' }, { id: 'slots', label: 'Slots' }, { id: 'services', label: 'Services' },
        { id: 'donations', label: 'Donations' }, { id: 'payouts', label: 'Payouts' }, { id: 'music', label: 'Music' },
        { id: 'live', label: 'Live' }, { id: 'prasadam', label: 'Prasadam' }, { id: 'deities', label: 'Deities' }, { id: 'staff', label: 'Staff' },
      ]} />
      {tab === 'bookings' && <Bookings temple={temple} />}
      {tab === 'slots' && <Slots temple={temple} />}
      {tab === 'services' && <Services temple={temple} />}
      {tab === 'deities' && <Deities temple={temple} onChange={loadTemple} />}
      {tab === 'staff' && <Staff templeId={temple.id} />}
      {tab === 'donations' && <PartnerDonations temple={temple} />}
      {tab === 'payouts' && <PartnerPayouts temple={temple} />}
      {tab === 'music' && <PartnerMusic temple={temple} />}
      {tab === 'live' && <PartnerLive temple={temple} />}
      {tab === 'prasadam' && <PartnerPrasadam temple={temple} />}
    </div>
  );
}

function Bookings({ temple }: { temple: any }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [allDates, setAllDates] = useState(false);
  const [list, setList] = useState<any[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(
    () => api(`/temples/${temple.id}/bookings${allDates ? '' : `?date=${date}`}`).then(setList).catch((e) => setError(e.message)),
    [temple.id, date, allDates],
  );
  useEffect(() => { load(); }, [load]);
  const act = async (id: string, action: 'confirm' | 'reject') => {
    setError('');
    try {
      if (action === 'reject') {
        const reason = prompt('Why can’t the temple perform this? (shown to the devotee)');
        if (!reason) return;
        await api(`/bookings/id/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });
      } else {
        await api(`/bookings/id/${id}/confirm`, { method: 'POST', body: '{}' });
      }
      load();
    } catch (e: any) { setError(e.message); }
  };
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">Date
          <input type="date" className="input !w-auto !py-2" value={date} disabled={allDates} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-maroon" checked={allDates} onChange={(e) => setAllDates(e.target.checked)} /> All upcoming</label>
        <button className="btn-ghost !py-2 text-sm" onClick={() => window.print()}>Print list</button>
      </div>
      {error && <p className="error mt-4">{error}</p>}
      <div className="card mt-4 overflow-x-auto !p-0">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-ivory-deep text-charcoal-muted"><tr><th className="p-3">Time</th><th className="p-3">Service</th><th className="p-3">Names for the priest</th><th className="p-3">Status</th><th className="p-3" /></tr></thead>
          <tbody>
            {list.length === 0 && <tr><td className="p-4 text-charcoal-muted" colSpan={5}>No paid bookings for this day.</td></tr>}
            {list.map((b) => (
              <tr key={b.id} className="border-t border-maroon/10 align-top">
                <td className="p-3 whitespace-nowrap">{new Date(b.scheduledDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })}<br /><b>{b.scheduledTime}</b></td>
                <td className="p-3">{b.service.name}<br /><span className="text-xs text-charcoal-muted">{b.reference}</span></td>
                <td className="p-3">
                  {b.profiles.map((p: any, i: number) => (
                    <p key={i}>{Object.entries(p.snapshot).filter(([k]) => k !== 'kind').map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>
                  ))}
                  {b.specialNotes && <p className="text-xs text-charcoal-muted">Note: {b.specialNotes}</p>}
                </td>
                <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_TONE(b.status)}`}>{STATUS_LABEL[b.status] ?? b.status}</span></td>
                <td className="p-3 text-right whitespace-nowrap">
                  {b.status === 'PAID' && <button className="btn-primary !py-1.5 text-xs" onClick={() => act(b.id, 'confirm')}>Confirm</button>}
                  {['PAID', 'TEMPLE_CONFIRMED'].includes(b.status) && <button className="ml-2 text-xs text-maroon" onClick={() => act(b.id, 'reject')}>Can’t perform</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Slots({ temple }: { temple: any }) {
  const [services, setServices] = useState<any[]>([]);
  const [serviceId, setServiceId] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState({ fromDate: today, toDate: new Date(Date.now() + 29 * 86_400_000).toISOString().slice(0, 10), times: '06:30, 10:00, 17:30', capacityPerSlot: '' });
  const [slots, setSlots] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/temples/${temple.id}/services/manage`).then((l) => { setServices(l); if (l[0]) setServiceId(l[0].id); });
  }, [temple.id]);
  const load = useCallback(() => {
    if (serviceId) api(`/services/${serviceId}/slots/manage?from=${today}`).then(setSlots).catch((e) => setError(e.message));
  }, [serviceId, today]);
  useEffect(() => { load(); }, [load]);

  const generate = async () => {
    setError(''); setMsg('');
    try {
      const times = f.times.split(',').map((t) => t.trim()).filter(Boolean);
      const r = await api(`/services/${serviceId}/slots/generate`, { method: 'POST', body: JSON.stringify({
        fromDate: f.fromDate, toDate: f.toDate, times, ...(f.capacityPerSlot ? { capacityPerSlot: Number(f.capacityPerSlot) } : {}) }) });
      setMsg(`${r.created} slots opened${r.skippedExisting ? `, ${r.skippedExisting} already existed` : ''}.`);
      load();
    } catch (e: any) { setError(e.message); }
  };
  const toggle = async (s: any) => {
    await api(`/slots/${s.isBlocked ? 'open' : 'block'}`, { method: 'POST', body: JSON.stringify({ slotId: s.id }) });
    load();
  };

  return (
    <div className="mt-6">
      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        <div className="lg:col-span-2"><span className="label">Service</span>
          <Select value={serviceId} onChange={setServiceId} options={services.map((s) => ({ value: s.id, label: s.name }))} /></div>
        <label><span className="label">From</span><input type="date" className="input" value={f.fromDate} onChange={(e) => setF({ ...f, fromDate: e.target.value })} /></label>
        <label><span className="label">To</span><input type="date" className="input" value={f.toDate} onChange={(e) => setF({ ...f, toDate: e.target.value })} /></label>
        <label><span className="label">People per slot</span><input className="input" inputMode="numeric" placeholder="auto" value={f.capacityPerSlot} onChange={(e) => setF({ ...f, capacityPerSlot: e.target.value.replace(/\D/g, '') })} /></label>
        <label className="sm:col-span-2 lg:col-span-4"><span className="label">Times each day (24-hour, comma separated)</span><input className="input" value={f.times} onChange={(e) => setF({ ...f, times: e.target.value })} /></label>
        <button className="btn-primary" onClick={generate} disabled={!serviceId}>Open slots</button>
        {msg && <p className="text-sm text-green-700 dark:text-green-300 sm:col-span-2 lg:col-span-5">{msg}</p>}
        {error && <p className="error sm:col-span-2 lg:col-span-5">{error}</p>}
      </div>
      <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2">
        {slots.map((s) => (
          <div key={s.id} className={`rounded-xl border p-3 text-sm ${s.isBlocked ? 'border-slot opacity-60' : 'border-maroon/20'}`}>
            <b>{new Date(s.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })} · {s.startTime}</b>
            <p className="text-charcoal-muted">{s.booked}/{s.capacity} booked</p>
            <button className="mt-1 text-xs text-maroon" onClick={() => toggle(s)}>{s.isBlocked ? 'Re-open' : 'Close this slot'}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Services({ temple }: { temple: any }) {
  const [list, setList] = useState<any[]>([]);
  const [cats, setCats] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const blank = { name: '', categoryId: '', deityId: '', description: '', priceRupees: 101, dailyCapacity: 50, durationMinutes: 15,
    allowedEntityKinds: ['PERSON'], darshanLevel: 'STANDARD', requirements: [{ field: 'FULL_NAME', label: 'Name', isRequired: true }] as any[] };
  const [f, setF] = useState<any>(blank);

  const load = useCallback(() => api(`/temples/${temple.id}/services/manage`).then(setList), [temple.id]);
  useEffect(() => { load(); api('/service-categories').then(setCats); }, [load]);

  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const save = async () => {
    setError('');
    try {
      const body = { ...f, deityId: f.deityId || undefined, description: f.description || undefined,
        priceRupees: Number(f.priceRupees), dailyCapacity: Number(f.dailyCapacity), durationMinutes: Number(f.durationMinutes) };
      await api(`/temples/${temple.id}/services`, { method: 'POST', body: JSON.stringify(body) });
      setF(blank); setOpen(false); load();
    } catch (e: any) { setError(e.message); }
  };

  const setActive = async (id: string, isActive: boolean) => {
    await api(`/services/${id}`, { method: 'PATCH', body: JSON.stringify({ isActive }) });
    load();
  };

  return (
    <div className="mt-6">
      <button className="btn-primary" onClick={() => setOpen(!open)}>{open ? 'Close' : '+ Add service'}</button>
      {open && (
        <div className="card mt-4">
          {error && <p className="error mb-4">{error}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className="label">Service name</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <div><span className="label">Category</span>
              <Select value={f.categoryId} onChange={(v) => setF({ ...f, categoryId: v })} options={cats.map((c) => ({ value: c.id, label: c.name }))} /></div>
            <div><span className="label">Deity (optional)</span>
              <Select value={f.deityId} onChange={(v) => setF({ ...f, deityId: v })}
                options={[{ value: '', label: 'Any / not specific' }, ...(temple.deities ?? []).map((d: any) => ({ value: d.id, label: d.name, hint: d.localName }))]} /></div>
            <label><span className="label">Price (₹)</span><input type="number" min={0} className="input" value={f.priceRupees} onChange={(e) => setF({ ...f, priceRupees: e.target.value })} /></label>
            <label><span className="label">Daily capacity</span><input type="number" min={1} className="input" value={f.dailyCapacity} onChange={(e) => setF({ ...f, dailyCapacity: e.target.value })} /></label>
            <label><span className="label">Duration (minutes)</span><input type="number" min={5} className="input" value={f.durationMinutes} onChange={(e) => setF({ ...f, durationMinutes: e.target.value })} /></label>
            <label className="sm:col-span-2"><span className="label">Description</span><textarea className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
          </div>

          <p className="label mt-5">Who can this service be booked for?</p>
          <div className="flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button key={k} type="button" onClick={() => setF({ ...f, allowedEntityKinds: toggle(f.allowedEntityKinds, k) })}
                className={`rounded-full px-3 py-1.5 text-sm ring-1 ${f.allowedEntityKinds.includes(k) ? 'bg-maroon text-onaccent ring-maroon' : 'ring-gold/30'}`}>{k.toLowerCase()}</button>
            ))}
          </div>

          <p className="label mt-5">What the devotee receives</p>
          <Select className="max-w-sm" value={f.darshanLevel} onChange={(v) => setF({ ...f, darshanLevel: v })} options={[
            { value: 'STANDARD', label: 'Completion receipt' },
            ...(temple.allowsPhotography || temple.allowsVideoRecording ? [{ value: 'RECORDED', label: 'Recorded darshan (photo/video)' }] : []),
            ...(temple.offersLiveDarshan ? [{ value: 'LIVE', label: 'Live darshan' }] : []),
          ]} />

          <p className="label mt-5">Details the priest needs (only these will be asked)</p>
          {f.requirements.map((r: any, i: number) => (
            <div key={i} className="mb-2 flex flex-wrap items-center gap-2">
              <Select className="w-52" value={r.field} onChange={(v) => {
                const reqs = [...f.requirements]; const label = FIELDS.find(([x]) => x === v)?.[1] ?? '';
                reqs[i] = { ...r, field: v, label }; setF({ ...f, requirements: reqs });
              }} options={FIELDS.map(([v, l]) => ({ value: v, label: l }))} />
              <input className="input max-w-60" value={r.label} onChange={(e) => {
                const reqs = [...f.requirements]; reqs[i] = { ...r, label: e.target.value }; setF({ ...f, requirements: reqs });
              }} />
              <label className="flex items-center gap-1 text-sm"><input type="checkbox" className="accent-maroon" checked={r.isRequired}
                onChange={(e) => { const reqs = [...f.requirements]; reqs[i] = { ...r, isRequired: e.target.checked }; setF({ ...f, requirements: reqs }); }} /> required</label>
              <button className="text-sm text-maroon" onClick={() => setF({ ...f, requirements: f.requirements.filter((_: any, j: number) => j !== i) })}>remove</button>
            </div>
          ))}
          <button className="text-sm text-maroon" onClick={() => setF({ ...f, requirements: [...f.requirements, { field: 'NAKSHATRA', label: 'Nakshatra', isRequired: true }] })}>+ add detail</button>

          <div className="mt-6"><button className="btn-primary" onClick={save} disabled={!f.name || !f.categoryId || !f.allowedEntityKinds.length}>Save service</button></div>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {list.map((s) => (
          <div key={s.id} className={`card ${s.isActive ? '' : 'opacity-60'}`}>
            <div className="flex justify-between gap-3">
              <div><p className="chip">{s.category?.name}</p><h3 className="mt-2 text-2xl">{s.name}</h3></div>
              <p className="font-serif text-2xl text-gold">{rupees(s.priceMinor)}</p>
            </div>
            <p className="mt-2 text-sm">For: {s.allowedEntityKinds.join(', ').toLowerCase()} · {s.dailyCapacity}/day · {s.darshanLevel.toLowerCase()}</p>
            <p className="text-sm text-charcoal-muted">Asks: {s.requirements.map((r: any) => r.label).join(', ') || 'nothing extra'}</p>
            <button className="btn-ghost mt-4 !py-1.5 text-sm" onClick={() => setActive(s.id, !s.isActive)}>{s.isActive ? 'Disable' : 'Enable'}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Deities({ temple, onChange }: { temple: any; onChange: () => void }) {
  const [name, setName] = useState('');
  const [localName, setLocalName] = useState('');
  const [isMain, setIsMain] = useState(false);
  const [error, setError] = useState('');
  const add = async () => {
    setError('');
    try {
      await api(`/temples/${temple.id}/deities`, { method: 'POST', body: JSON.stringify({ name, localName: localName || undefined, isMain }) });
      setName(''); setLocalName(''); setIsMain(false); onChange();
    } catch (e: any) { setError(e.message); }
  };
  const remove = async (id: string) => { await api(`/temples/${temple.id}/deities/${id}`, { method: 'DELETE' }); onChange(); };
  return (
    <div className="mt-6">
      <div className="card grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <label><span className="label">Deity name</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label><span className="label">Temple-approved local name</span><input className="input" value={localName} onChange={(e) => setLocalName(e.target.value)} placeholder="Tamil / Sanskrit" /></label>
        <label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" className="accent-maroon" checked={isMain} onChange={(e) => setIsMain(e.target.checked)} /> Main</label>
        <button className="btn-primary" onClick={add} disabled={!name}>Add</button>
        {error && <p className="error sm:col-span-4">{error}</p>}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {temple.deities?.map((d: any) => (
          <span key={d.id} className="card flex items-center gap-3 !px-4 !py-3">
            <b className="font-serif text-lg text-maroon">{d.name}</b>{d.localName && <span>{d.localName}</span>}
            {d.isMain && <span className="chip">Main</span>}
            <button className="text-xs text-charcoal-muted hover:text-maroon" onClick={() => remove(d.id)}>remove</button>
          </span>
        ))}
      </div>
    </div>
  );
}

function Staff({ templeId }: { templeId: string }) {
  const [list, setList] = useState<any[]>([]);
  const [identifier, setIdentifier] = useState('');
  const [role, setRole] = useState('PRIEST');
  const [error, setError] = useState('');
  const load = useCallback(() => api(`/temples/${templeId}/staff`).then(setList).catch((e) => setError(e.message)), [templeId]);
  useEffect(() => { load(); }, [load]);
  const add = async () => {
    setError('');
    try { await api(`/temples/${templeId}/staff`, { method: 'POST', body: JSON.stringify({ identifier, role }) }); setIdentifier(''); load(); }
    catch (e: any) { setError(e.message); }
  };
  const remove = async (id: string) => {
    try { await api(`/temples/${templeId}/staff/${id}`, { method: 'DELETE' }); load(); } catch (e: any) { setError(e.message); }
  };
  return (
    <div className="mt-6">
      <div className="card grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-end">
        <label><span className="label">Their Koviloka email or phone (+91…)</span><input className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} /></label>
        <div><span className="label">Role</span>
          <Select value={role} onChange={setRole} options={[{ value: 'PRIEST', label: 'Priest' }, { value: 'TEMPLE_STAFF', label: 'Temple staff' }, { value: 'TEMPLE_ADMIN', label: 'Temple admin' }]} /></div>
        <button className="btn-primary" onClick={add} disabled={!identifier}>Add</button>
        {error && <p className="error sm:col-span-3">{error}</p>}
      </div>
      <div className="card mt-4 overflow-x-auto !p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-ivory-deep text-charcoal-muted"><tr><th className="p-3">Name</th><th className="p-3">Contact</th><th className="p-3">Role</th><th className="p-3" /></tr></thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id} className="border-t border-gold/10">
                <td className="p-3">{r.user.fullName}</td>
                <td className="p-3 text-charcoal-muted">{r.user.email ?? r.user.phone}</td>
                <td className="p-3">{r.role.replace('_', ' ').toLowerCase()}</td>
                <td className="p-3 text-right"><button className="text-maroon" onClick={() => remove(r.id)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ManageTemplePage({ params }: { params: { templeId: string } }) {
  return <RequireLogin><Manage templeId={params.templeId} /></RequireLogin>;
}
