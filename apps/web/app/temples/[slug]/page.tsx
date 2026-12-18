'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, rupees } from '@/lib/api';

const DARSHAN_LABEL: Record<string, string> = {
  STANDARD: 'Completion receipt',
  RECORDED: 'Recorded darshan (photo/video)',
  LIVE: 'Live darshan',
};

export default function TemplePage({ params }: { params: { slug: string } }) {
  const [t, setT] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/temples/${params.slug}`).then(setT).catch((e) => setError(e.message));
  }, [params.slug]);

  if (error) return <p className="card mx-auto mt-10 max-w-lg text-center">{error}</p>;
  if (!t) return <p className="py-20 text-center text-charcoal-muted">Loading…</p>;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      {t.coverImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={t.coverImageUrl} alt={t.name} className="mb-5 aspect-[21/9] w-full rounded-[24px] object-cover" />
      )}
      <div className="card">
        <div className="flex flex-wrap gap-2">
          {t.status && t.status !== 'APPROVED' ? <span className="chip !bg-maroon-soft">Status: {t.status}</span> : <span className="chip">Verified partner</span>}
          {t.offersLiveDarshan && <span className="chip">Live darshan</span>}
        </div>
        <h1 className="mt-3 text-4xl">{t.name}</h1>
        <p className="text-charcoal-muted">{t.addressLine}, {t.city}, {t.state}</p>
        {t.description && <p className="mt-4 max-w-3xl">{t.description}</p>}
        {t.openingHours?.daily && <p className="mt-3 text-sm">Opening hours: {t.openingHours.daily}</p>}
      </div>

      {t.deities?.length > 0 && (
        <section className="mt-10">
          <h2 className="text-3xl">Deities</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {t.deities.map((d: any) => (
              <span key={d.id} className="card !px-5 !py-3">
                <b className="font-serif text-lg text-maroon">{d.name}</b>
                {d.localName && <span className="ml-2 text-charcoal-muted">{d.localName}</span>}
                {d.isMain && <span className="chip ml-2">Main</span>}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-3xl">Services</h2>
        {t.services?.length ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {t.services.map((s: any) => (
              <div key={s.id} className="card">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="chip">{s.category?.name}</p>
                    <h3 className="mt-2 text-2xl">{s.name}</h3>
                  </div>
                  <p className="font-serif text-2xl text-gold">{rupees(s.priceMinor)}</p>
                </div>
                {s.description && <p className="mt-2 text-sm text-charcoal-muted">{s.description}</p>}
                <p className="mt-3 text-sm">For: {s.allowedEntityKinds.map((k: string) => k.toLowerCase()).join(', ')}</p>
                <p className="text-sm">You receive: {DARSHAN_LABEL[s.darshanLevel]}</p>
                {s.requirements?.length > 0 && (
                  <p className="mt-1 text-sm text-charcoal-muted">
                    Details needed: {s.requirements.map((r: any) => `${r.label}${r.isRequired ? '' : ' (optional)'}`).join(', ')}
                  </p>
                )}
                {t.status && t.status !== 'APPROVED' ? (
                  <button className="btn-primary mt-5 w-full" disabled>Bookable after verification</button>
                ) : (
                  <Link href={`/book/${t.slug}/${s.id}`} className="btn-primary mt-5 w-full">Book now</Link>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="card mt-4 text-charcoal-muted">This temple has not published services yet.</p>
        )}
      </section>
    </div>
  );
}
