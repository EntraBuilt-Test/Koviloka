'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, useAuth } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';

const TYPES = [['OFFER', 'Discount / offer'], ['SHOW', 'Temple show / event'], ['FESTIVAL', 'Festival']];
const EMPTY = { type: 'OFFER', title: '', temple: '', date: '', details: '' };

function Manage() {
  const { hasRole } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api('/offers').then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  if (!hasRole('SUPER_ADMIN')) return <p className="card mx-auto mt-10 max-w-md text-center">Super admin access only.</p>;

  const save = async () => {
    setError(''); setBusy(true);
    try {
      await api('/admin/offers', { method: 'POST', body: JSON.stringify(form) });
      setForm(EMPTY);
      await load();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this entry?')) return;
    try { await api(`/admin/offers/${id}`, { method: 'DELETE' }); await load(); } catch (e: any) { setError(e.message); }
  };

  const field = (key: 'title' | 'temple' | 'date' | 'details', label: string, max: number) => (
    <label><span className="label">{label}</span>
      <input className="input" maxLength={max} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
  );

  return (
    <div className="mx-auto max-w-4xl px-5 py-8">
      <h1 className="text-4xl font-bold">Manage offers & festivals</h1>
      <Link href="/offers" className="text-maroon underline">View the public page</Link>
      {error && <p className="error mt-4">{error}</p>}

      <div className="card mt-6 grid gap-4 sm:grid-cols-2">
        <label><span className="label">Type</span>
          <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></label>
        {field('title', 'Title', 120)}
        {field('temple', 'Temple (optional)', 120)}
        {field('date', 'Date, e.g. 14 Jan 2027 (optional)', 60)}
        <div className="sm:col-span-2">{field('details', 'Details (optional)', 500)}</div>
        <button className="btn-primary sm:col-span-2" onClick={save} disabled={busy || form.title.trim().length < 3}>Add</button>
      </div>

      <ul className="mt-6 flex flex-col gap-3">
        {items.map((x) => (
          <li key={x.id} className="card flex items-center justify-between gap-4 !p-4">
            <span><b>{x.title}</b><br /><span className="text-sm text-charcoal-muted">{[TYPES.find((t) => t[0] === x.type)?.[1], x.temple, x.date].filter(Boolean).join(' · ')}</span></span>
            <button className="btn-ghost" onClick={() => remove(x.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ManageOffersPage() {
  return <RequireLogin><Manage /></RequireLogin>;
}