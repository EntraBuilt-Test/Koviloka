'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, rupees } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';

const TYPES = [['OFFER', 'Discount'], ['SHOW', 'Temple show / event'], ['FESTIVAL', 'Festival']];
const EMPTY = { type: 'OFFER', title: '', date: '', details: '', serviceId: '', percentOff: '', startsOn: '', endsOn: '' };

function Manage({ templeId }: { templeId: string }) {
  const [items, setItems] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api(`/temples/${templeId}/offers`).then(setItems).catch((e) => setError(e.message)), [templeId]);
  useEffect(() => {
    load();
    api(`/temples/${templeId}/services/manage`).then(setServices).catch((e) => setError(e.message));
  }, [load, templeId]);

  const isOffer = form.type === 'OFFER';
  const service = services.find((s) => s.id === form.serviceId);
  const percent = Number(form.percentOff);
  const ready = form.title.trim().length >= 3 && (!isOffer || (!!service && percent >= 1 && percent <= 90 && !!form.startsOn && !!form.endsOn));
  const set = (key: keyof typeof EMPTY, value: string) => setForm({ ...form, [key]: value });

  const save = async () => {
    setError(''); setBusy(true);
    const body = {
      type: form.type, title: form.title.trim(), details: form.details || undefined,
      ...(isOffer
        ? { serviceId: form.serviceId, percentOff: percent, startsOn: form.startsOn, endsOn: form.endsOn }
        : { date: form.date || undefined }),
    };
    try {
      await api(`/temples/${templeId}/offers`, { method: 'POST', body: JSON.stringify(body) });
      setForm(EMPTY);
      await load();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this entry?')) return;
    try { await api(`/temples/${templeId}/offers/${id}`, { method: 'DELETE' }); await load(); } catch (e: any) { setError(e.message); }
  };

  const input = (key: keyof typeof EMPTY, label: string, type = 'text') => (
    <label><span className="label">{label}</span>
      <input className="input" type={type} value={form[key]} onChange={(e) => set(key, e.target.value)} /></label>
  );

  return (
    <div className="mx-auto max-w-4xl px-5 py-8">
      <Link href={`/partner/${templeId}`} className="text-maroon underline">← Back to temple</Link>
      <h1 className="mt-2 text-4xl font-bold">Offers & events</h1>
      {error && <p className="error mt-4">{error}</p>}

      <div className="card mt-6 grid gap-4 sm:grid-cols-2">
        <label><span className="label">Type</span>
          <select className="input" value={form.type} onChange={(e) => set('type', e.target.value)}>
            {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></label>
        {input('title', 'Title')}
        {isOffer ? (
          <>
            <label><span className="label">Service</span>
              <select className="input" value={form.serviceId} onChange={(e) => set('serviceId', e.target.value)}>
                <option value="">Choose a service</option>
                {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({rupees(s.priceMinor)})</option>)}
              </select></label>
            {input('percentOff', 'Discount % (1 to 90)', 'number')}
            {input('startsOn', 'Starts on', 'date')}
            {input('endsOn', 'Ends on', 'date')}
            <p className="text-sm text-charcoal-muted sm:col-span-2">
              The temple bears the discount. It applies to bookings made between these dates.
              {service && percent >= 1 && percent <= 90 ? ` New price: ${rupees((service.priceMinor * (100 - percent)) / 100)}.` : ''}
            </p>
          </>
        ) : input('date', 'Date, e.g. 14 Jan 2027')}
        <div className="sm:col-span-2">{input('details', 'Details (optional)')}</div>
        <button className="btn-primary sm:col-span-2" onClick={save} disabled={!ready || busy}>Publish</button>
      </div>

      <ul className="mt-6 flex flex-col gap-3">
        {items.map((x) => (
          <li key={x.id} className="card flex items-center justify-between gap-4 !p-4">
            <span><b>{x.title}</b><br /><span className="text-sm text-charcoal-muted">
              {x.percentOff ? `${x.percentOff}% off · ${x.startsOn} to ${x.endsOn}` : x.date}
            </span></span>
            <button className="btn-ghost" onClick={() => remove(x.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function TempleOffersPage({ params }: { params: { templeId: string } }) {
  return <RequireLogin><Manage templeId={params.templeId} /></RequireLogin>;
}