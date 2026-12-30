'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, useAuth } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';
import { Tabs } from '@/components/tabs';
import { rupees } from '@/lib/api';

const TABS = ['PENDING_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'];

function Admin() {
  const { hasRole } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [status, setStatus] = useState('PENDING_REVIEW');
  const [temples, setTemples] = useState<any[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setStats(await api('/admin/stats'));
      setTemples(await api(`/admin/temples?status=${status}`));
    } catch (e: any) { setError(e.message); }
  }, [status]);
  useEffect(() => { load(); }, [load]);

  if (!hasRole('SUPER_ADMIN')) return <p className="card mx-auto mt-10 max-w-md text-center">Super admin access only.</p>;

  const review = async (id: string, decision: string) => {
    const reason = decision === 'APPROVE' ? undefined : prompt('Reason (shown to the temple):') ?? undefined;
    if (decision !== 'APPROVE' && !reason) return;
    setError('');
    try { await api(`/admin/temples/${id}/review`, { method: 'POST', body: JSON.stringify({ decision, reason }) }); load(); }
    catch (e: any) { setError(e.message); }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <h1 className="text-4xl">Super Admin</h1>
      {error && <p className="error mt-4">{error}</p>}
      {stats && (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[['Devotees', stats.devotees], ['Temples', stats.temples], ['Verified', stats.verifiedTemples], ['Pending', stats.pendingTemples], ['Active services', stats.activeServices]].map(([l, v]) => (
            <div key={l} className="card !p-5"><p className="text-sm text-charcoal-muted">{l}</p><p className="mt-1 font-serif text-4xl text-maroon">{v}</p></div>
          ))}
        </div>
      )}

      <MoneyAndRequests />

      <Tabs className="mt-8" value={status} onChange={setStatus} tabs={TABS.map((t) => ({ id: t, label: t.replace('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase()) }))} />

      <div className="mt-6 space-y-4">
        {temples.length === 0 && <p className="card text-charcoal-muted">Nothing here.</p>}
        {temples.map((t) => (
          <div key={t.id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              {t.coverImageUrl && (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={t.coverImageUrl} alt="" className="h-20 w-28 rounded-xl object-cover" />
)}
              <div>
                <h2 className="text-2xl">{t.name}</h2>
                <p className="text-sm text-charcoal-muted">{t.addressLine}, {t.city}, {t.state} · {t.fulfilmentMode.replace('_', ' ').toLowerCase()}</p>
                <p className="mt-1 text-sm">Admins: {t.members.map((m: any) => `${m.user.fullName} (${m.user.email ?? m.user.phone})`).join(', ')}</p>
                <p className="text-sm">{t._count.deities} deities · {t._count.services} services · photos {t.allowsPhotography ? 'yes' : 'no'} · video {t.allowsVideoRecording ? 'yes' : 'no'} · live {t.offersLiveDarshan ? 'yes' : 'no'}</p>
                <p className="mt-1 text-sm">
                  Authorisation: {t.authorizationDocUrl ? <a className="text-maroon underline" href={t.authorizationDocUrl} target="_blank" rel="noreferrer">view document</a> : <span className="text-maroon">missing</span>}
                </p>
                {t.statusReason && <p className="text-sm text-maroon">Reason: {t.statusReason}</p>}
                {t.status === 'APPROVED' && <Payout temple={t} />}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/temples/${t.slug}`} className="btn-ghost !py-1.5 text-sm">Preview</Link>
                {t.status !== 'APPROVED' && <button className="btn-primary !py-1.5 text-sm" onClick={() => review(t.id, 'APPROVE')}>Approve</button>}
                {t.status === 'PENDING_REVIEW' && <button className="btn-ghost !py-1.5 text-sm" onClick={() => review(t.id, 'REJECT')}>Reject</button>}
                {t.status === 'APPROVED' && <button className="btn-ghost !py-1.5 text-sm" onClick={() => review(t.id, 'SUSPEND')}>Suspend</button>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Razorpay Route linked account for a temple's payouts (acc_…), created in the Razorpay dashboard after KYC. */
function Payout({ temple }: { temple: any }) {
  const [acc, setAcc] = useState(temple.razorpayAccountId ?? '');
  const [msg, setMsg] = useState('');
  const save = async () => {
    setMsg('');
    try { await api(`/admin/temples/${temple.id}/payout`, { method: 'PATCH', body: JSON.stringify({ razorpayAccountId: acc.trim() || null }) }); setMsg('Saved'); }
    catch (e: any) { setMsg(e.message); }
  };
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
      <span className="text-charcoal-muted">Payout account (Razorpay Route):</span>
      <input className="input !h-9 !w-56 !py-1 font-mono text-sm" placeholder="acc_XXXXXXXXXXXXXX" value={acc} onChange={(e) => setAcc(e.target.value)} />
      <button className="btn-ghost !py-1.5 text-sm" onClick={save}>Save</button>
      {msg && <span className="text-maroon">{msg}</span>}
    </div>
  );
}

function MoneyAndRequests() {
  const [money, setMoney] = useState<any>(null);
  const [reqs, setReqs] = useState<any[]>([]);
  useEffect(() => {
    api('/admin/money').then(setMoney).catch(() => undefined);
    api('/admin/directory-requests').then(setReqs).catch(() => undefined);
  }, []);
  const sum = (party: string) => (money?.groups ?? []).filter((g: any) => g.party === party).reduce((a: number, g: any) => a + (g._sum.amountMinor ?? 0), 0);
  return (
    <div className="mt-8 grid gap-4 lg:grid-cols-2">
      <div className="card">
        <b className="text-lg">Money</b>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div><p className="text-charcoal-muted">To temples</p><b className="text-xl">{rupees(sum('TEMPLE'))}</b></div>
          <div><p className="text-charcoal-muted">Priest dakshina</p><b className="text-xl">{rupees(sum('PRIEST'))}</b></div>
          <div><p className="text-charcoal-muted">Koviloka fees</p><b className="text-xl text-maroon">{rupees(sum('PLATFORM'))}</b></div>
          <div><p className="text-charcoal-muted">Donations</p><b className="text-xl">{money?.donations?.count ?? 0} · {rupees(money?.donations?.totalMinor ?? 0)}</b></div>
        </div>
      </div>
      <div className="card">
        <b className="text-lg">Temples devotees are asking for</b>
        {reqs.length === 0 ? <p className="mt-2 text-sm text-charcoal-muted">No requests yet.</p> : (
          <ol className="mt-2 flex max-h-56 flex-col gap-1 overflow-y-auto text-sm">
            {reqs.slice(0, 30).map((r) => <li key={r.id} className="flex justify-between gap-3"><span className="truncate">{r.temple} <span className="text-charcoal-muted">· {r.town}, {r.state}</span></span><b>{r.count}</b></li>)}
          </ol>
        )}
      </div>
    </div>
  );
}

export default function AdminPage() {
  return <RequireLogin><Admin /></RequireLogin>;
}
