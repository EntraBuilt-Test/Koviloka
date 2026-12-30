'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';

const STATUS_STYLE: Record<string, string> = {
  APPROVED: 'bg-green-100 text-green-800',
  PENDING_REVIEW: 'bg-gold-soft text-maroon',
  REJECTED: 'bg-maroon-soft text-maroon',
  SUSPENDED: 'bg-maroon-soft text-maroon',
};

function Partner() {
  const [temples, setTemples] = useState<any[] | null>(null);
  useEffect(() => { api('/temples/mine').then(setTemples).catch(() => setTemples([])); }, []);

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Temple partner portal</h1>
          <p className="mt-2 text-charcoal-muted">Temples you manage.</p>
        </div>
        <Link href="/partner/register" className="btn-primary">+ Register a temple</Link>
      </div>
      {temples === null ? <p className="py-16 text-center">Loading…</p> : temples.length === 0 ? (
        <p className="card mt-8 text-charcoal-muted">You don’t manage any temple yet.</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {temples.map((t) => (
            <Link key={t.id} href={`/partner/${t.id}`} className="card hover:-translate-y-0.5 transition">
              <div className="flex gap-4">
  {t.coverImageUrl && (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={t.coverImageUrl} alt="" className="h-24 w-24 shrink-0 rounded-xl object-cover" />
  )}
  <div>
    <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[t.status]}`}>{t.status.replace('_', ' ')}</span>
    <h2 className="mt-3 text-2xl">{t.name}</h2>
    <p className="text-sm text-charcoal-muted">{t.city}, {t.state}</p>
    {t.statusReason && <p className="mt-2 text-sm text-maroon">Note: {t.statusReason}</p>}
  </div>
</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PartnerPage() {
  return <RequireLogin><Partner /></RequireLogin>;
}
