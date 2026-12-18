'use client';
/** Temple partner portal: Donations, Payouts (money split), Music, Live darshan, Prasadam. */
import { useCallback, useEffect, useState } from 'react';
import { api, rupees } from '@/lib/api';
import { Icon } from '@/lib/icons';
import { Select } from '@/components/select';

const PURPOSE: Record<string, string> = { HUNDI: 'Hundi', ANNADANAM: 'Annadanam', ABHISHEKAM: 'Abhishekam', RENOVATION: 'Renovation', GO_SEVA: 'Go seva', GENERAL: 'General' };
const when = (d?: string) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');

function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { api(path).then(setData).catch((e) => setError(e.message)); }, [path]);
  useEffect(load, [load]);
  return { data, error, load };
}

const Empty = ({ icon, title, text }: { icon: any; title: string; text: string }) => (
  <div className="card mt-6 flex flex-col items-center gap-2 py-10 text-center">
    <span className="grid h-12 w-12 place-items-center rounded-full bg-maroon-soft text-maroon"><Icon name={icon} size={22} /></span>
    <b className="text-lg">{title}</b>
    <p className="max-w-md text-sm text-charcoal-muted">{text}</p>
  </div>
);

export function PartnerDonations({ temple }: { temple: any }) {
  const { data, error } = useLoad<any[]>(`/temples/${temple.id}/donations`);
  if (error) return <p className="error mt-6">{error}</p>;
  if (!data) return <p className="mt-6 text-charcoal-muted">Loading…</p>;
  const total = data.reduce((a, d) => a + d.amountMinor, 0);
  return (
    <div className="mt-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card !p-5"><p className="text-sm text-charcoal-muted">Donations received</p><p className="font-display text-3xl font-extrabold">{data.length}</p></div>
        <div className="card !p-5"><p className="text-sm text-charcoal-muted">Total given by devotees</p><p className="font-display text-3xl font-extrabold text-maroon">{rupees(total)}</p></div>
        <div className="card !p-5"><p className="text-sm text-charcoal-muted">Your share</p><p className="text-sm">See the <b>Payouts</b> tab for what reaches your bank.</p></div>
      </div>
      {data.length === 0 ? (
        <Empty icon="flame" title="No donations yet" text="Devotees can give Hundi, Annadanam, Abhishekam, Renovation and Go seva offerings from your temple page." />
      ) : (
        <div className="card mt-5 overflow-x-auto !p-0">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-charcoal-muted"><tr>{['When', 'Devotee', 'For', 'Message', 'Amount'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.reference} className="border-t border-maroon/10">
                  <td className="px-4 py-3">{when(d.paidAt)}{d.isSandbox && <span className="chip ml-2">TEST</span>}</td>
                  <td className="px-4 py-3">{d.anonymous ? <span className="text-charcoal-muted">Anonymous</span> : d.donorName}</td>
                  <td className="px-4 py-3">{PURPOSE[d.purpose] ?? d.purpose}</td>
                  <td className="max-w-[240px] truncate px-4 py-3 text-charcoal-muted">{d.message}</td>
                  <td className="px-4 py-3 text-right font-bold">{rupees(d.amountMinor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function PartnerPayouts({ temple }: { temple: any }) {
  const { data, error } = useLoad<any>(`/temples/${temple.id}/payouts`);
  if (error) return <p className="error mt-6">{error}</p>;
  if (!data) return <p className="mt-6 text-charcoal-muted">Loading…</p>;
  const t = data.totals;
  const STATUS: Record<string, string> = { TRANSFERRED: 'Sent by Razorpay', PENDING_MANUAL: 'In weekly settlement', RETAINED: 'Koviloka fee', FAILED: 'Retrying' };
  return (
    <div className="mt-6 flex flex-col gap-5">
      <div className={`card flex items-start gap-3 !p-5 ${data.linkedAccount ? '' : 'ring-2 ring-turmeric'}`}>
        <Icon name={data.linkedAccount ? 'shield' : 'lock'} className="mt-0.5 text-maroon" />
        <div>
          <b>{data.linkedAccount ? 'Bank account linked through Razorpay' : 'Bank account not linked yet'}</b>
          <p className="text-sm text-charcoal-muted">
            {data.linkedAccount
              ? data.routeEnabled ? 'Your share goes to your bank automatically after each payment.' : 'Automatic transfers are switched off for now; your share is paid in the weekly settlement.'
              : 'Send your temple’s bank details and KYC to the Koviloka team. Razorpay verifies them, then your share is sent automatically.'}
          </p>
        </div>
      </div>

      <div className="card !p-5">
        <b>How each payment is shared</b>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-ivory p-4"><p className="text-xs text-charcoal-muted">Archanai bookings</p><p className="mt-1 text-sm"><b>{100 - data.bookingFeePct - data.priestSharePct}%</b> temple · <b>{data.priestSharePct}%</b> priest dakshina · <b>{data.bookingFeePct}%</b> Koviloka</p></div>
          <div className="rounded-2xl bg-ivory p-4"><p className="text-xs text-charcoal-muted">Donations</p><p className="mt-1 text-sm"><b>{100 - data.donationFeePct}%</b> temple · <b>{data.donationFeePct}%</b> Koviloka</p></div>
          <div className="rounded-2xl bg-ivory p-4"><p className="text-xs text-charcoal-muted">Booking money</p><p className="mt-1 text-sm">Held until the Archanai is done, so a devotee can be refunded if it can’t be performed.</p></div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {[['Temple share', t.templeShare], ['Already sent', t.transferred], ['Waiting for settlement', t.pendingSettlement], ['Priest dakshina', t.priestShare]].map(([l, v]) => (
          <div key={l as string} className="card !p-5"><p className="text-sm text-charcoal-muted">{l}</p><p className="font-display text-2xl font-extrabold">{rupees(v as number)}</p></div>
        ))}
      </div>

      {data.rows.length === 0 ? (
        <Empty icon="refund" title="No payments yet" text="Every booking and donation will show here with exactly how it was shared." />
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-charcoal-muted"><tr>{['When', 'From', 'Goes to', 'Status', 'Amount'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {data.rows.map((r: any) => (
                <tr key={r.id} className="border-t border-maroon/10">
                  <td className="px-4 py-3">{when(r.createdAt)}</td>
                  <td className="px-4 py-3">{r.sourceKind === 'BOOKING' ? 'Archanai booking' : 'Donation'}</td>
                  <td className="px-4 py-3">{r.party === 'TEMPLE' ? 'Temple' : r.party === 'PRIEST' ? 'Priest' : 'Koviloka'}</td>
                  <td className="px-4 py-3 text-charcoal-muted" title={r.note ?? ''}>{STATUS[r.status] ?? r.status}</td>
                  <td className="px-4 py-3 text-right font-bold">{rupees(r.amountMinor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function PartnerMusic({ temple }: { temple: any }) {
  const { data, error, load } = useLoad<any[]>(`/temples/${temple.id}/tracks`);
  const blank = { title: '', artist: '', deityName: '', language: 'ta', audioUrl: '', coverUrl: '', rightsConfirmed: false };
  const [f, setF] = useState(blank);
  const [msg, setMsg] = useState('');
  const add = async () => {
    setMsg('');
    try {
      await api(`/temples/${temple.id}/tracks`, { method: 'POST', body: JSON.stringify({ ...f, artist: f.artist || undefined, deityName: f.deityName || undefined, coverUrl: f.coverUrl || undefined }) });
      setF(blank); load(); setMsg('Released to devotees.');
    } catch (e: any) { setMsg(e.message); }
  };
  const remove = async (id: string) => { await api(`/tracks/${id}`, { method: 'DELETE' }); load(); };
  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_380px]">
      <div>
        {error && <p className="error">{error}</p>}
        {!data ? <p className="text-charcoal-muted">Loading…</p> : data.length === 0 ? (
          <Empty icon="sunrise" title="No music released yet" text="Release your temple’s own devotional songs, suprabhatam or nadaswaram recordings. Devotees hear them on your temple page." />
        ) : (
          <ul className="flex flex-col gap-2">
            {data.map((t) => (
              <li key={t.id} className="card flex items-center gap-3 !p-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-maroon to-turmeric text-white"><Icon name="sunrise" size={20} /></span>
                <div className="min-w-0 flex-1"><b className="block truncate">{t.title}</b><span className="text-sm text-charcoal-muted">{[t.artist, t.deityName].filter(Boolean).join(' · ')}</span></div>
                <audio controls preload="none" src={t.audioUrl} className="hidden h-9 sm:block" />
                <button className="text-sm text-maroon" onClick={() => remove(t.id)}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="card flex h-fit flex-col gap-3">
        <b className="text-lg">Release a new song</b>
        <label><span className="label">Title</span><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Suprabhatam" /></label>
        <label><span className="label">Singer / musicians</span><input className="input" value={f.artist} onChange={(e) => setF({ ...f, artist: e.target.value })} /></label>
        <label><span className="label">Deity</span><input className="input" value={f.deityName} onChange={(e) => setF({ ...f, deityName: e.target.value })} /></label>
        <div><span className="label">Language</span><Select value={f.language} onChange={(v) => setF({ ...f, language: v })} options={[{ value: 'ta', label: 'Tamil' }, { value: 'sa', label: 'Sanskrit' }, { value: 'te', label: 'Telugu' }, { value: 'kn', label: 'Kannada' }, { value: 'ml', label: 'Malayalam' }, { value: 'hi', label: 'Hindi' }, { value: 'xx', label: 'Instrumental' }]} /></div>
        <label><span className="label">Audio link (https, .mp3 or .m4a)</span><input className="input" value={f.audioUrl} onChange={(e) => setF({ ...f, audioUrl: e.target.value })} placeholder="https://…/song.mp3" /></label>
        <label><span className="label">Cover image link (optional)</span><input className="input" value={f.coverUrl} onChange={(e) => setF({ ...f, coverUrl: e.target.value })} /></label>
        <label className="flex items-start gap-2 rounded-xl bg-maroon-soft p-3 text-sm">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-maroon" checked={f.rightsConfirmed} onChange={(e) => setF({ ...f, rightsConfirmed: e.target.checked })} />
          The temple recorded this or holds the rights to share it. No film or music-label songs.
        </label>
        {msg && <p className="text-sm text-maroon">{msg}</p>}
        <button className="btn-primary" disabled={!f.title || !f.audioUrl || !f.rightsConfirmed} onClick={add}>Release to devotees</button>
      </div>
    </div>
  );
}

export function PartnerLive({ temple }: { temple: any }) {
  const { data, error, load } = useLoad<any[]>(`/temples/${temple.id}/live`);
  const [f, setF] = useState({ title: '', scheduledAt: '', playbackUrl: '', recordingAllowed: false });
  const [msg, setMsg] = useState('');
  const add = async () => {
    setMsg('');
    try {
      await api(`/temples/${temple.id}/live`, { method: 'POST', body: JSON.stringify({ ...f, scheduledAt: new Date(f.scheduledAt).toISOString(), playbackUrl: f.playbackUrl || undefined }) });
      setF({ title: '', scheduledAt: '', playbackUrl: '', recordingAllowed: false }); load();
    } catch (e: any) { setMsg(e.message); }
  };
  const status = async (id: string, s: string) => { try { await api(`/live/${id}`, { method: 'PATCH', body: JSON.stringify({ status: s }) }); load(); } catch (e: any) { setMsg(e.message); } };
  if (!temple.offersLiveDarshan) return <Empty icon="sun" title="Live darshan is off" text="Ask the Koviloka team to switch on live darshan for your temple. You can stream with YouTube Live and paste the link here." />;
  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-2">
        {error && <p className="error">{error}</p>}
        {msg && <p className="error">{msg}</p>}
        {!data ? <p className="text-charcoal-muted">Loading…</p> : data.length === 0 ? <Empty icon="sun" title="Nothing scheduled" text="Schedule poojas and festival processions so devotees far away can watch." /> : data.map((s) => (
          <div key={s.id} className="card flex flex-wrap items-center gap-3 !p-4">
            <span className={`h-2.5 w-2.5 rounded-full ${s.status === 'LIVE' ? 'animate-pulse bg-maroon' : s.status === 'SCHEDULED' ? 'bg-turmeric' : 'bg-slot'}`} />
            <div className="min-w-0 flex-1"><b>{s.title}</b><p className="text-sm text-charcoal-muted">{when(s.scheduledAt)} · {s.status.toLowerCase()}</p></div>
            {s.status === 'SCHEDULED' && <button className="btn-primary !py-2 text-sm" onClick={() => status(s.id, 'LIVE')}>Go live</button>}
            {s.status === 'LIVE' && <button className="btn-ghost !py-2 text-sm" onClick={() => status(s.id, 'ENDED')}>End</button>}
            {s.status === 'SCHEDULED' && <button className="text-sm text-charcoal-muted" onClick={() => status(s.id, 'CANCELLED')}>Cancel</button>}
          </div>
        ))}
      </div>
      <div className="card flex h-fit flex-col gap-3">
        <b className="text-lg">Schedule a live darshan</b>
        <label><span className="label">Title</span><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Evening Deeparadhana" /></label>
        <label><span className="label">Starts at</span><input type="datetime-local" className="input" value={f.scheduledAt} onChange={(e) => setF({ ...f, scheduledAt: e.target.value })} /></label>
        <label><span className="label">YouTube Live link</span><input className="input" value={f.playbackUrl} onChange={(e) => setF({ ...f, playbackUrl: e.target.value })} placeholder="https://youtube.com/live/…" /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-maroon" checked={f.recordingAllowed} onChange={(e) => setF({ ...f, recordingAllowed: e.target.checked })} /> Devotees may watch the recording afterwards</label>
        <button className="btn-primary" disabled={!f.title || !f.scheduledAt} onClick={add}>Schedule</button>
      </div>
    </div>
  );
}

export function PartnerPrasadam({ temple }: { temple: any }) {
  const { data, error, load } = useLoad<any[]>(`/temples/${temple.id}/prasadam`);
  const [f, setF] = useState({ name: '', description: '', priceRupees: '', internationalAllowed: false });
  const add = async () => {
    await api(`/temples/${temple.id}/prasadam`, { method: 'POST', body: JSON.stringify({ name: f.name, description: f.description || undefined, priceMinor: Math.round(Number(f.priceRupees) * 100), internationalAllowed: f.internationalAllowed }) });
    setF({ name: '', description: '', priceRupees: '', internationalAllowed: false }); load();
  };
  const toggle = async (p: any) => {
    await api(`/prasadam/${p.id}`, { method: 'PATCH', body: JSON.stringify({ name: p.name, description: p.description ?? undefined, priceMinor: p.priceMinor, internationalAllowed: p.internationalAllowed, isActive: !p.isActive }) });
    load();
  };
  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-2">
        {error && <p className="error">{error}</p>}
        {!data ? <p className="text-charcoal-muted">Loading…</p> : data.length === 0 ? <Empty icon="flame" title="No prasadam listed" text="List vibhuti, kumkum, laddu or panchamirtham that devotees can receive by post." /> : data.map((p) => (
          <div key={p.id} className={`card flex items-center gap-3 !p-4 ${p.isActive ? '' : 'opacity-60'}`}>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-maroon-soft text-maroon"><Icon name="flame" /></span>
            <div className="min-w-0 flex-1"><b>{p.name}</b><p className="text-sm text-charcoal-muted">{p.description}{p.internationalAllowed ? ' · ships abroad' : ' · India only'}</p></div>
            <b>{rupees(p.priceMinor)}</b>
            <button className="text-sm text-maroon" onClick={() => toggle(p)}>{p.isActive ? 'Hide' : 'Show'}</button>
          </div>
        ))}
      </div>
      <div className="card flex h-fit flex-col gap-3">
        <b className="text-lg">Add prasadam</b>
        <label><span className="label">Name</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label><span className="label">Description</span><input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
        <label><span className="label">Price (₹)</span><input type="number" min={0} className="input" value={f.priceRupees} onChange={(e) => setF({ ...f, priceRupees: e.target.value })} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-maroon" checked={f.internationalAllowed} onChange={(e) => setF({ ...f, internationalAllowed: e.target.checked })} /> Can be shipped abroad</label>
        <button className="btn-primary" disabled={!f.name || f.priceRupees === ''} onClick={add}>Add</button>
      </div>
    </div>
  );
}
