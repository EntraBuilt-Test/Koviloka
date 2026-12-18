'use client';
import { useEffect, useState } from 'react';
import { api, useAuth } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';

const KINDS = [
  { v: 'PERSON', l: 'Person / family member', icon: '🙏' },
  { v: 'PET', l: 'Pet', icon: '🐾' },
  { v: 'VEHICLE', l: 'Vehicle', icon: '🚗' },
  { v: 'PROPERTY', l: 'Property', icon: '🏠' },
  { v: 'BUSINESS', l: 'Business', icon: '🏪' },
];

// Kind-specific fields saved into `attributes` (must match API's allowed keys)
const EXTRA: Record<string, [string, string][]> = {
  PET: [['animalType', 'Animal type'], ['intention', 'Prayer intention']],
  VEHICLE: [['vehicleType', 'Vehicle type'], ['registrationNo', 'Registration number (optional)'], ['ownerName', 'Owner name']],
  PROPERTY: [['propertyType', 'Property type'], ['location', 'Location'], ['purpose', 'Purpose of prayer']],
  BUSINESS: [['category', 'Business category'], ['ownerName', 'Owner'], ['location', 'Location'], ['occasion', 'Occasion']],
};

const empty = { kind: 'PERSON', displayName: '', relationship: '', nakshatra: '', rasi: '', gotra: '', attributes: {} as Record<string, string> };

function Account() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [form, setForm] = useState({ ...empty });
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  const load = () => api('/me/profiles').then(setProfiles).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const save = async () => {
    setError('');
    try {
      const body: any = { kind: form.kind, displayName: form.displayName };
      if (form.relationship) body.relationship = form.relationship;
      if (form.kind === 'PERSON') {
        if (form.nakshatra) body.nakshatra = form.nakshatra;
        if (form.rasi) body.rasi = form.rasi;
        if (form.gotra) body.gotra = form.gotra;
      } else {
        body.attributes = Object.fromEntries(Object.entries(form.attributes).filter(([, v]) => v));
      }
      await api('/me/profiles', { method: 'POST', body: JSON.stringify(body) });
      setForm({ ...empty });
      setOpen(false);
      load();
    } catch (e: any) { setError(e.message); }
  };

  const archive = async (id: string) => {
    if (!confirm('Remove this profile? Past bookings will keep their details.')) return;
    await api(`/me/profiles/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-4xl">Vanakkam, {user?.fullName?.split(' ')[0]}</h1>
      <p className="mt-2 text-charcoal-muted">My Devotional Profiles — save the people and things you pray for, and reuse them for every booking.</p>
      {error && <p className="error mt-4">{error}</p>}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {profiles.map((p) => (
          <div key={p.id} className="card">
            <div className="flex items-center justify-between">
              <span className="chip">{KINDS.find((k) => k.v === p.kind)?.icon} {p.kind.toLowerCase()}</span>
              <button onClick={() => archive(p.id)} className="text-xs text-charcoal-muted hover:text-maroon">Remove</button>
            </div>
            <p className="mt-3 font-serif text-2xl text-maroon">{p.displayName}</p>
            {p.relationship && <p className="text-sm text-charcoal-muted">{p.relationship}</p>}
            {p.nakshatra && <p className="mt-2 text-sm">Nakshatra: {p.nakshatra}</p>}
            {p.rasi && <p className="text-sm">Rasi: {p.rasi}</p>}
            {Object.entries(p.attributes ?? {}).map(([k, v]) => <p key={k} className="text-sm">{k}: {String(v)}</p>)}
          </div>
        ))}
        <button onClick={() => setOpen(true)} className="card grid min-h-40 place-items-center border-2 border-dashed border-gold/40 !bg-transparent text-maroon">
          + Add a profile
        </button>
      </div>

      {open && (
        <div className="card mt-8">
          <h2 className="text-2xl">New profile</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button key={k.v} onClick={() => setForm({ ...empty, kind: k.v })}
                className={`rounded-full px-4 py-2 text-sm ring-1 ${form.kind === k.v ? 'bg-maroon text-onaccent ring-maroon' : 'ring-gold/30'}`}>
                {k.icon} {k.l}
              </button>
            ))}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label><span className="label">Name</span>
              <input className="input" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} /></label>
            <label><span className="label">Relationship to you (optional)</span>
              <input className="input" value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })} placeholder="Father, Daughter, Self…" /></label>
            {form.kind === 'PERSON' ? (
              <>
                <label><span className="label">Nakshatra (only if temples ask)</span>
                  <input className="input" value={form.nakshatra} onChange={(e) => setForm({ ...form, nakshatra: e.target.value })} /></label>
                <label><span className="label">Rasi (optional)</span>
                  <input className="input" value={form.rasi} onChange={(e) => setForm({ ...form, rasi: e.target.value })} /></label>
                <label><span className="label">Gotra (optional)</span>
                  <input className="input" value={form.gotra} onChange={(e) => setForm({ ...form, gotra: e.target.value })} /></label>
              </>
            ) : (
              (EXTRA[form.kind] ?? []).map(([key, label]) => (
                <label key={key}><span className="label">{label}</span>
                  <input className="input" value={form.attributes[key] ?? ''}
                    onChange={(e) => setForm({ ...form, attributes: { ...form.attributes, [key]: e.target.value } })} /></label>
              ))
            )}
          </div>
          <div className="mt-6 flex gap-3">
            <button className="btn-primary" onClick={save} disabled={!form.displayName}>Save profile</button>
            <button className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AccountPage() {
  return <RequireLogin><Account /></RequireLogin>;
}
