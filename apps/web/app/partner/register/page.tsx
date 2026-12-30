'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, useAuth } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';

const MODES = [
  ['TEMPLE_STAFF', 'Our priests and temple admins perform and confirm every ritual'],
  ['KOVILOKA_OPS', 'Koviloka’s operations team coordinates and confirms with us'],
  ['HYBRID', 'Both – either may confirm, every action is recorded'],
];

function Register() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [f, setF] = useState({
    name: '', tradition: '', addressLine: '', city: '', state: 'Tamil Nadu', country: 'IN', phone: '', email: '',
    description: '', fulfilmentMode: 'TEMPLE_STAFF', allowsPhotography: false, allowsVideoRecording: false,
    offersLiveDarshan: false, authorizationDocUrl: '', coverImageUrl: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setF({ ...f, [k]: v });

  const submit = async () => {
    setError(''); setBusy(true);
    try {
      const body = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));
      const r = await api('/temples', { method: 'POST', body: JSON.stringify(body) });
      await refresh(); // pick up the new TEMPLE_ADMIN role
      router.push(`/partner/${r.temple.id}`);
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const text = (k: keyof typeof f, label: string, ph = '') => (
    <label><span className="label">{label}</span>
      <input className="input" value={f[k] as string} placeholder={ph} onChange={(e) => set(k, e.target.value)} /></label>
  );

  return (
    <div className="mx-auto max-w-3xl px-5 py-8">
      <h1 className="text-4xl">Register your temple</h1>
      <p className="mt-2 text-charcoal-muted">Your temple stays private until the Koviloka team verifies your authorisation. You can set up deities and services meanwhile.</p>
      {error && <p className="error mt-4">{error}</p>}
      <div className="card mt-6 grid gap-4 sm:grid-cols-2">
        {text('name', 'Temple name')}
        {text('tradition', 'Tradition (optional)', 'Saiva, Vaishnava…')}
        <div className="sm:col-span-2">{text('addressLine', 'Address')}</div>
        {text('city', 'City')}
        {text('state', 'State')}
        {text('phone', 'Temple phone')}
        {text('email', 'Temple email')}
        <label className="sm:col-span-2"><span className="label">About the temple</span>
          <textarea className="input min-h-24" value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
      </div>

      <div className="card mt-6">
        <h2 className="text-2xl">Who performs and confirms rituals?</h2>
        <div className="mt-4 space-y-2">
          {MODES.map(([v, l]) => (
            <label key={v} className={`flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ${f.fulfilmentMode === v ? 'bg-gold-soft ring-gold' : 'ring-gold/20'}`}>
              <input type="radio" name="mode" checked={f.fulfilmentMode === v} onChange={() => set('fulfilmentMode', v)} className="mt-1 accent-maroon" />
              <span>{l}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="card mt-6 space-y-3">
        <h2 className="text-2xl">Darshan permissions</h2>
        {([['allowsPhotography', 'Photos of services are permitted'], ['allowsVideoRecording', 'Video recording is permitted'], ['offersLiveDarshan', 'We can offer live darshan streaming']] as const).map(([k, l]) => (
          <label key={k} className="flex items-center gap-3">
            <input type="checkbox" className="h-5 w-5 accent-maroon" checked={f[k]} onChange={(e) => set(k, e.target.checked)} /> {l}
          </label>
        ))}
        <div className="pt-2">{text('coverImageUrl', 'Link to a photo of the temple', 'https://…')}</div>
        <div className="pt-2">{text('authorizationDocUrl', 'Link to signed authorisation letter (needed for approval)', 'https://…')}</div>
      </div>

      <button className="btn-primary mt-6 w-full" onClick={submit} disabled={busy || !f.name || !f.addressLine || !f.city}>
        Submit for verification
      </button>
    </div>
  );
}

export default function RegisterTemplePage() {
  return <RequireLogin><Register /></RequireLogin>;
}
