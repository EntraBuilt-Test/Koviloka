'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, rupees } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';
import { STATUS_LABEL, STATUS_TONE } from '@/lib/status';

function MyBookings() {
  const [list, setList] = useState<any[] | null>(null);
  useEffect(() => { api('/me/bookings').then(setList).catch(() => setList([])); }, []);
  return (
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
      <h1 className="text-4xl font-bold">My bookings</h1>
      {list === null ? <p className="py-16 text-center">Loading…</p> : list.length === 0 ? (
        <div className="card mt-8 text-center">
          <p className="text-charcoal-muted">No bookings yet.</p>
          <Link href="/temples" className="btn-primary mt-4">Find a temple</Link>
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-3">
          {list.map((b) => (
            <Link key={b.id} href={`/bookings/${b.reference}`} className="card flex flex-wrap items-center justify-between gap-4 !p-5 hover:ring-maroon/40">
              <div>
                <p className="text-xs text-charcoal-muted">{b.reference}</p>
                <b className="font-display text-xl">{b.service.name}</b>
                <p className="text-sm text-charcoal-muted">{b.temple.name} · {new Date(b.scheduledDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })} {b.scheduledTime}</p>
              </div>
              <div className="text-right">
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_TONE(b.status)}`}>{STATUS_LABEL[b.status] ?? b.status}</span>
                <p className="mt-2 font-bold">{rupees(b.totalMinor)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyBookingsPage() {
  return <RequireLogin><MyBookings /></RequireLogin>;
}
