'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, rupees } from '@/lib/api';
import { Icon, KIND_ICON, KIND_LABEL } from '@/lib/icons';
import { usePrefs } from '@/lib/preferences';
import { AutoReveal, GlyphField } from '@/components/motion';
import { Tabs } from '@/components/tabs';
import { DonatePanel, LivePanel, MusicPanel, PrasadamPanel } from './sections';

const DARSHAN: Record<string, [string, string]> = {
  STANDARD: ['Completion receipt', 'check'],
  RECORDED: ['Photo & video of your Archanai', 'flame'],
  LIVE: ['Live darshan', 'sun'],
};

export default function TemplePage({ params }: { params: { slug: string } }) {
  const { tr } = usePrefs();
  const [t, setT] = useState<any>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('services');
  useEffect(() => { const h = window.location.hash.slice(1); if (['services', 'donate', 'music', 'prasadam', 'live'].includes(h)) setTab(h); }, []);
  const go = (id: string) => { setTab(id); try { history.replaceState(null, '', `#${id}`); } catch { /* ignore */ } };

  useEffect(() => {
    api(`/temples/${params.slug}`).then(setT).catch((e) => setError(e.message));
  }, [params.slug]);

  if (error) return <p className="card mx-auto mt-10 max-w-lg text-center">{error}</p>;
  if (!t)
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        <div className="h-64 animate-pulse rounded-[28px] bg-surface" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">{[0, 1].map((n) => <div key={n} className="h-56 animate-pulse rounded-3xl bg-surface" />)}</div>
      </div>
    );

  const bookable = !t.status || t.status === 'APPROVED';
  const main = t.deities?.find((d: any) => d.isMain) ?? t.deities?.[0];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-8">
      <AutoReveal />
      {/* Banner */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-maroon to-maroon-light text-white shadow-xl shadow-maroon/20">
        {t.coverImageUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.coverImageUrl} alt={t.name} className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
          </>
        ) : (
          <GlyphField rgb="255,255,255" className="opacity-70" />
        )}
        <div className="relative flex min-h-[260px] flex-col justify-end gap-3 p-6 sm:min-h-[320px] sm:p-10">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
              <Icon name="shield" size={14} /> {bookable ? tr('Verified partner') : `Status: ${t.status}`}
            </span>
            {t.offersLiveDarshan && <span className="rounded-full bg-turmeric px-3 py-1 text-xs font-bold text-[#1A1A1A]">{tr('Live darshan')}</span>}
          </div>
          {main && <p className="font-tamil text-turmeric">{main.name}{main.localName ? ` · ${main.localName}` : ''}</p>}
          <h1 className="!text-white text-3xl font-extrabold leading-tight sm:text-5xl">{t.name}</h1>
          <p className="inline-flex items-center gap-1.5 text-white/85"><Icon name="home" size={16} /> {t.addressLine}, {t.city}, {t.state}</p>
        </div>
      </section>

      {/* Quick facts */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {t.openingHours?.daily && (
          <div data-reveal className="card flex items-center gap-3 !p-4"><Icon name="clock" className="text-maroon" /><span><span className="block text-xs text-charcoal-muted">{tr('Opening hours')}</span><b>{t.openingHours.daily}</b></span></div>
        )}
        <div data-reveal style={{ '--d': '80ms' } as any} className="card flex items-center gap-3 !p-4"><Icon name="flame" className="text-maroon" /><span><span className="block text-xs text-charcoal-muted">{tr('Performed by')}</span><b>{tr('The temple’s own priest')}</b></span></div>
        <div data-reveal style={{ '--d': '160ms' } as any} className="card flex items-center gap-3 !p-4"><Icon name="refund" className="text-maroon" /><span><span className="block text-xs text-charcoal-muted">{tr('If not performed')}</span><b>{tr('Full refund')}</b></span></div>
      </div>

      {t.description && <p data-reveal className="mt-6 max-w-3xl text-lg text-charcoal-muted">{t.description}</p>}

      {t.deities?.length > 0 && (
        <section className="mt-10">
          <h2 data-reveal className="text-2xl font-bold sm:text-3xl">{tr('Deities')}</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {t.deities.map((d: any, i: number) => (
              <span key={d.id} data-reveal style={{ '--d': `${i * 60}ms` } as any} className="lift inline-flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 ring-1 ring-maroon/10">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-maroon-soft text-maroon"><Icon name="star" size={18} /></span>
                <span><b className="font-serif text-xl text-maroon">{d.name}</b>{d.localName && <span className="ml-2 font-tamil text-charcoal-muted">{d.localName}</span>}</span>
                {d.isMain && <span className="chip">{tr('Main')}</span>}
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="sticky top-16 z-20 -mx-4 mt-10 bg-ivory/90 px-4 py-3 backdrop-blur sm:top-[68px] sm:mx-0 sm:px-0">
        <Tabs value={tab} onChange={go} tabs={[
          { id: 'services', label: <><Icon name="flame" size={16} /> {tr('Archanai')}</> },
          ...(bookable && t.donationsEnabled !== false ? [{ id: 'donate', label: <><Icon name="refund" size={16} /> {tr('Donate')}</> }] : []),
          { id: 'music', label: <><Icon name="sunrise" size={16} /> {tr('Music')}</> },
          { id: 'prasadam', label: <><Icon name="star" size={16} /> {tr('Prasadam')}</> },
          ...(t.offersLiveDarshan ? [{ id: 'live', label: <><span className="h-2 w-2 rounded-full bg-current" /> {tr('Live')}</> }] : []),
        ]} />
      </div>
      {tab === 'donate' && <DonatePanel temple={t} />}
      {tab === 'music' && <MusicPanel temple={t} />}
      {tab === 'prasadam' && <PrasadamPanel temple={t} />}
      {tab === 'live' && <LivePanel temple={t} />}

      {tab === 'services' && <section className="mt-6">
        <h2 data-reveal className="text-2xl font-bold sm:text-3xl">{tr('Book a service')}</h2>
        {t.services?.length ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {t.services.map((s: any, i: number) => {
              const [dl, di] = DARSHAN[s.darshanLevel] ?? DARSHAN.STANDARD;
              return (
                <article key={s.id} data-reveal style={{ '--d': `${i * 90}ms` } as any} className="lift card flex flex-col !p-5 sm:!p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      {s.category?.name && <span className="chip">{s.category.name}</span>}
                      <h3 className="mt-2 text-xl font-bold sm:text-2xl">{s.name}</h3>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-2xl font-extrabold text-maroon">{rupees(s.priceMinor)}</p>
                      <p className="text-xs text-charcoal-muted">{tr('per name')}</p>
                    </div>
                  </div>
                  {s.description && <p className="mt-2 text-sm text-charcoal-muted">{s.description}</p>}

                  <ul className="mt-4 flex flex-col gap-2 text-sm">
                    <li className="flex items-center gap-2"><Icon name="users" size={16} className="text-maroon" />
                      <span className="flex flex-wrap gap-1.5">
                        {s.allowedEntityKinds.map((k: string) => (
                          <span key={k} className="inline-flex items-center gap-1 rounded-full bg-ivory px-2 py-0.5 ring-1 ring-maroon/15"><Icon name={KIND_ICON[k] ?? 'star'} size={13} /> {KIND_LABEL[k] ?? k}</span>
                        ))}
                      </span>
                    </li>
                    <li className="flex items-center gap-2"><Icon name={di as any} size={16} className="text-maroon" /> {tr('You receive:')} {tr(dl)}</li>
                    <li className="flex items-center gap-2"><Icon name="clock" size={16} className="text-maroon" /> {s.durationMinutes} {tr('minutes · free cancel, hours before:')} {s.cancellationHours}</li>
                    {s.requirements?.length > 0 && (
                      <li className="flex items-start gap-2 text-charcoal-muted"><Icon name="note" size={16} className="mt-0.5 text-maroon" />
                        We’ll ask: {s.requirements.map((r: any) => `${r.label}${r.isRequired ? '' : ' (optional)'}`).join(', ')}
                      </li>
                    )}
                  </ul>

                  <div className="mt-auto pt-5">
                    {bookable ? (
                      <Link href={`/book/${t.slug}/${s.id}`} className="btn-primary w-full !py-3">{tr('Book now')} <span aria-hidden="true">→</span></Link>
                    ) : (
                      <button className="btn-primary w-full !py-3" disabled>{tr('Bookable after verification')}</button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="card mt-4 text-charcoal-muted">{tr('This temple has not published services yet.')}</p>
        )}
      </section>}
    </div>
  );
}