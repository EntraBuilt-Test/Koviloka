'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, useAuth } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';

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

      <div className="mt-8 flex gap-2 border-b border-gold/20">
        {TABS.map((t) => (
          <button key={t} onClick={() => setStatus(t)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${status === t ? 'border-maroon text-maroon' : 'border-transparent text-charcoal-muted'}`}>
            {t.replace('_', ' ').toLowerCase()}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {temples.length === 0 && <p className="card text-charcoal-muted">Nothing here.</p>}
        {temples.map((t) => (
          <div key={t.id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl">{t.name}</h2>
                <p className="text-sm text-charcoal-muted">{t.addressLine}, {t.city}, {t.state} · {t.fulfilmentMode.replace('_', ' ').toLowerCase()}</p>
                <p className="mt-1 text-sm">Admins: {t.members.map((m: any) => `${m.user.fullName} (${m.user.email ?? m.user.phone})`).join(', ')}</p>
                <p className="text-sm">{t._count.deities} deities · {t._count.services} services · photos {t.allowsPhotography ? 'yes' : 'no'} · video {t.allowsVideoRecording ? 'yes' : 'no'} · live {t.offersLiveDarshan ? 'yes' : 'no'}</p>
                <p className="mt-1 text-sm">
                  Authorisation: {t.authorizationDocUrl ? <a className="text-maroon underline" href={t.authorizationDocUrl} target="_blank" rel="noreferrer">view document</a> : <span className="text-maroon">missing</span>}
                </p>
                {t.statusReason && <p className="text-sm text-maroon">Reason: {t.statusReason}</p>}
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

export default function AdminPage() {
  return <RequireLogin><Admin /></RequireLogin>;
}
