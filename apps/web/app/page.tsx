'use client';
import Link from 'next/link';
import { CommonsPhoto } from '@/lib/commons-photo';
import { SACRED_PLACES, HERO_PHOTOS, NAVAGRAHA, FESTIVALS } from '@/lib/states';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { usePrefs } from '@/lib/preferences';
import { AutoReveal, CountUp, GlyphField, Marquee, Reveal, Typewriter } from '@/components/motion';
import { Icon } from '@/lib/icons';
import { Tabs } from '@/components/tabs';
import { ForTemples } from '@/components/for-temples';

const PathIcon = ({ d }: { d: string }) => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--accent))" strokeWidth="1.6" aria-hidden="true"><path d={d} /></svg>
);

/** Real temple photos that gently cross-fade every 5 seconds. */
function HeroSlides() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % HERO_PHOTOS.length), 5000);
    return () => clearInterval(id);
  }, []);
  return (
    <>
      {HERO_PHOTOS.map((p, n) => (
        <div key={p.name} className={`absolute inset-0 transition-opacity duration-1000 ${n === i ? 'opacity-100' : 'opacity-0'}`} aria-hidden={n !== i}>
          <CommonsPhoto query={p.query} alt={p.name} width={1000} className="absolute inset-0" />
        </div>
      ))}
      <div className="absolute left-4 top-4 flex gap-1.5">
        {HERO_PHOTOS.map((p, n) => (
          <button key={p.name} onClick={() => setI(n)} aria-label={`Show ${p.name}`}
            className={`h-2 rounded-full transition-all ${n === i ? 'w-6 bg-white' : 'w-2 bg-white/60'}`} />
        ))}
      </div>
    </>
  );
}

/** Swipe sideways on phones, grid on bigger screens. */
const ROW = '-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] sm:overflow-visible sm:px-0 [&>*]:w-[72%] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-auto';

const WHO = [
  { t: 'Myself', s: 'Birthday, gratitude', d: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6' },
  { t: 'Parents & family', s: 'Health, long life', d: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2 20c.8-3.5 3-5 6-5s5.2 1.5 6 5M14 20c.5-2.5 1.8-4 4-4s3.4 1.5 4 4' },
  { t: 'Children', s: 'Exams, first steps', d: 'M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7 21v-5l-2-3 3-2h8l3 2-2 3v5' },
  { t: 'Pets', s: 'Where permitted', d: 'M8 18c0-3 2-6 4.5-6S17 15 17 18c0 2-2 3-4.5 2S8 20 8 18zM6 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM10 7.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15 7.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z' },
  { t: 'New vehicle', s: 'Vahana pooja', d: 'M3 16v-4l2-5h14l2 5v4H3zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z' },
  { t: 'Home & land', s: 'Grihapravesam', d: 'M3 11l9-7 9 7v10H3V11zM10 21v-6h4v6' },
  { t: 'Business', s: 'Shop, office opening', d: 'M3 9l2-5h14l2 5M3 9h18v11H3zM3 9c0 2 1.5 3 3 3s3-1 3-3c0 2 1.5 3 3 3s3-1 3-3c0 2 1.5 3 3 3s3-1 3-3' },
];

const TOWNS = ['Madurai', 'Thanjavur', 'Srirangam', 'Rameswaram', 'Tiruvannamalai', 'Kanchipuram', 'Chidambaram', 'Kumbakonam', 'Palani', 'Tiruchendur', 'Mylapore', 'Thiruvarur', 'Swamimalai', 'Tirunelveli'];

const STATS: [number, string, string][] = [
  [44000, '+', 'temples in Tamil Nadu'],
  [27, '', 'nakshatras, all supported'],
  [9, '', 'Navagraha temples'],
  [220, '', 'languages on the site'],
  [15, ' min', 'seat hold while you pay'],
];

const NEEDS = ['Health & healing', 'Marriage', 'Child blessing', 'Education', 'Job & career', 'Business growth', 'Loan relief', 'Graha dosham', 'Legal matters', 'Gratitude'];

const STEPS = [
  ['௧', 'Choose temple & ritual', 'For a person, pet, vehicle, home or business.'],
  ['௨', 'Give the names', 'Only what that temple asks for, like nakshatra.'],
  ['௩', 'Temple confirms', 'The temple accepts your date and assigns a priest.'],
  ['௪', 'Watch the Archanai', 'Live or recorded, where the temple permits.'],
  ['௫', 'Prasadam at your door', 'Across India, and abroad where customs allow.'],
];

const COSTS = [
  ['Temple ticket & offering', 'paid to the temple'],
  ['Pooja materials', 'flowers, oil, camphor'],
  ['Priest dakshina', 'goes to the priest'],
  ['Prasadam courier', 'India included'],
  ['Koviloka service fee', 'shown before you pay'],
];

const PROMISES = [
  ['Listed with permission', 'A temple appears only after it signs an agreement with us. We are not the temple’s official website.'],
  ['Only real darshan', 'Every photo and video is from your own Archanai. Nothing reused, nothing staged.'],
  ['Not performed, fully refunded', 'If the temple cannot perform it on your date, you choose a new date or get your money back.'],
];

const FAQ = [
  ['Do I need to know my nakshatra?', 'Only if the temple asks for it. If you don’t know it, the priest performs the Archanai in your name.'],
  ['Can I book from Singapore, Dubai or the US?', 'Yes. Prices are shown in your currency for reference and charged in rupees.'],
  ['Will I see the Archanai?', 'Each temple page says what you receive: a completion receipt, photos and video, or live darshan.'],
  ['How long does prasadam take?', 'It depends on the temple and your address; the temple page shows the expected time.'],
];

export default function Home() {
  const router = useRouter();
  const { t, tr, pending, langName, lang } = usePrefs();
  const [q, setQ] = useState('');
  const [aud, setAud] = useState('devotees');
  const [temples, setTemples] = useState<any[] | null>(null);

  useEffect(() => {
    api('/temples').then((r) => setTemples(r.slice(0, 9))).catch(() => setTemples([]));
  }, []);

  return (
    <>
      <AutoReveal />
      {/* HERO */}
      <section className="relative overflow-hidden">
        <GlyphField className="opacity-90" />
        <div className="kvl-glow pointer-events-none absolute -right-40 -top-40 h-[640px] w-[640px]" aria-hidden="true" />
        <div className="relative mx-auto flex max-w-6xl flex-wrap items-center gap-10 px-4 pb-14 pt-10 sm:px-8 sm:pb-20 sm:pt-16">
          <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-5 sm:gap-6">
            <Reveal><p className="text-sm text-charcoal-muted">{tr('greeting')}</p></Reveal>
            <Reveal delay={80}><p className="font-mono text-[11px] uppercase tracking-[0.22em] text-maroon sm:text-xs">{tr('tagline')}</p></Reveal>
            <Reveal delay={160}>
              {lang === 'en' ? (
                <h1 className="text-[2.7rem] font-extrabold leading-[1.02] sm:text-7xl">
                  Your prayer, carried to{' '}
                  <Typewriter className="block font-serif font-normal italic text-maroon" words={['the sanctum.', 'Madurai.', 'Thanjavur.', 'Srirangam.', 'Rameswaram.', 'Tiruvannamalai.']} />
                </h1>
              ) : (
                <h1 lang={lang} className="text-[2.6rem] font-extrabold leading-[1.02] sm:text-7xl">{t.h1}</h1>
              )}
            </Reveal>
            <Reveal delay={240}>
              <p lang={lang} className="max-w-xl text-lg text-charcoal-muted sm:text-xl">{t.sub}</p>
              {pending && <p className="mt-2 text-sm text-maroon">Shown in English for now. {langName} comes from the translation service.</p>}
            </Reveal>
            <Reveal delay={320}>
              <form role="search" onSubmit={(e) => { e.preventDefault(); router.push(`/temples?q=${encodeURIComponent(q)}`); }}
                className="flex max-w-xl items-center gap-2 rounded-full border border-maroon/25 bg-surface/90 p-1.5 pl-5 shadow-sm backdrop-blur focus-within:border-maroon focus-within:shadow-md">
                <Icon name="temple" className="text-maroon" />
                <input id="q" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search temples"
                  placeholder={tr('search')} className="min-w-0 flex-1 bg-transparent py-2.5 text-charcoal outline-none" />
                <button className="btn-primary !py-2.5">{t.find}</button>
              </form>
            </Reveal>
            <Reveal delay={400}>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-charcoal-muted">
                <span className="inline-flex items-center gap-1.5"><Icon name="shield" size={18} className="text-maroon" /> {tr('permitted')}</span>
                <span className="inline-flex items-center gap-1.5"><Icon name="flame" size={18} className="text-maroon" /> {tr('darshan')}</span>
                <span className="inline-flex items-center gap-1.5"><Icon name="refund" size={18} className="text-maroon" /> {tr('refund')}</span>
              </div>
            </Reveal>
          </div>

          <Reveal delay={200} className="relative min-w-0 flex-[1_1_400px]">
            <div className="relative min-h-[420px] overflow-hidden rounded-[32px] shadow-2xl shadow-maroon/20 sm:min-h-[540px]">
              <HeroSlides />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
            </div>
            <div className="kvl-float absolute -left-3 top-10 hidden items-center gap-2 rounded-2xl bg-ivory/95 px-4 py-3 text-sm shadow-xl ring-1 ring-maroon/15 sm:flex">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-maroon text-onaccent"><Icon name="check" size={16} strokeWidth={2.6} /></span>
              <span><b>{tr('performed')}</b><br /><span className="text-charcoal-muted">{tr('forAmma')}</span></span>
            </div>
            <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-maroon/20 bg-ivory/95 p-4 backdrop-blur sm:inset-x-5 sm:bottom-5 sm:p-5">
              <div className="flex justify-between font-mono text-[10px] uppercase tracking-widest text-charcoal-muted"><span>{tr('example')}</span><span>KVL-2026-0418</span></div>
              <p className="mt-1 font-display text-lg font-bold sm:text-xl">{tr('booking')}</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                {['Paid', 'Temple confirmed', 'Priest performing', 'Darshan video'].map((s, i) => (
                  <div key={s} className={`border-t-[3px] pt-1.5 ${i < 3 ? 'border-maroon' : 'border-slot text-charcoal-muted'}`}>{tr(s)}</div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* TOWN MARQUEE */}
      <section className="border-y border-maroon/10 bg-surface py-4">
        <Marquee speed={45}>
          {TOWNS.map((tw) => (
            <span key={tw} className="inline-flex items-center gap-10 whitespace-nowrap font-mono text-sm text-charcoal-muted">
              {tw}<span className="text-maroon">✦</span>
            </span>
          ))}
        </Marquee>
      </section>

      {/* NUMBERS */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {STATS.map(([n, suf, label], i) => (
            <Reveal key={label} delay={i * 90} className={`min-w-0 ${i === 4 ? 'col-span-2 sm:col-span-1' : ''}`}>
              <p className="font-display text-4xl font-extrabold text-charcoal lg:text-[2.75rem]"><CountUp to={n} suffix={tr(suf)} /></p>
              <p className="mt-1 text-sm text-charcoal-muted">{tr(label)}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* AUDIENCE SWITCH */}
      <div className="sticky top-16 z-20 flex justify-center bg-ivory/85 px-4 py-3 backdrop-blur sm:top-[68px]">
        <Tabs value={aud} onChange={(v) => { setAud(v); window.scrollTo({ top: (document.getElementById('audience')?.offsetTop ?? 0) - 140, behavior: 'smooth' }); }} tabs={[
          { id: 'devotees', label: <><Icon name="users" size={16} /> {tr('For devotees')}</> },
          { id: 'temples', label: <><Icon name="temple" size={16} /> {tr('For temples')}</> },
        ]} />
      </div>
      <div id="audience" />
      {aud === 'temples' ? <ForTemples /> : <>
      {/* WHO FOR */}
      <section className="kolam border-y border-maroon/10 bg-ivory-deep">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
          <h2 data-reveal className="text-3xl font-bold sm:text-4xl">{tr('Who is this prayer for?')}</h2>
          <p className="mt-2 text-charcoal-muted">{tr('Each temple decides which rituals it performs for each. We only show what it allows.')}</p>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
            {WHO.map((w, i) => (
              <Link key={w.t} href="/temples" data-reveal style={{ '--d': `${i * 60}ms` } as any} className="lift flex flex-col gap-2 rounded-[18px] border border-maroon/20 bg-ivory p-5 text-charcoal hover:border-maroon">
                <PathIcon d={w.d} />
                <b className="text-lg">{tr(w.t)}</b>
                <span className="text-sm text-charcoal-muted">{tr(w.s)}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* PARTNER TEMPLES */}
      <section className="mx-auto max-w-6xl px-4 pb-8 pt-14 sm:px-8 sm:pb-10 sm:pt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">நவக்கிரக தலங்கள் · கோயில்கள்</p>
            <h2 data-reveal className="mt-1 text-3xl font-bold sm:text-4xl">{tr('Partner temples')}</h2>
            <p className="mt-2 max-w-2xl text-charcoal-muted">{tr('Each temple is listed only after it gives written permission. Prices are set by the temple.')}</p>
          </div>
          <Link href="/temples" className="btn-ghost">{tr('See all temples')}</Link>
        </div>
        {temples === null ? (
          <p className="py-10 text-center text-charcoal-muted">{tr('Loading…')}</p>
        ) : temples.length === 0 ? (
          <p className="card text-charcoal-muted">{tr('Partner temples will appear here once they are verified.')}</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-5">
            {temples.map((tp) => (
              <Link key={tp.id} href={`/temples/${tp.slug}`} className="lift zoom flex flex-col overflow-hidden rounded-[20px] bg-surface text-charcoal">
                {tp.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={tp.coverImageUrl} alt="" className="aspect-[16/10] w-full object-cover" />
                ) : (
                  <div className="grid aspect-[16/10] w-full place-items-center bg-gradient-to-br from-maroon to-turmeric p-4 text-center font-display text-lg font-bold text-white">{tp.name}</div>
                )}
                <div className="flex flex-col gap-1 p-5">
                  {tp.deities?.[0] && (
                    <span className="text-xs font-bold uppercase text-maroon">
                      {tp.deities[0].name}{tp.deities[0].localName ? ` · ${tp.deities[0].localName}` : ''}
                    </span>
                  )}
                  <b className="font-display text-xl">{tp.name}</b>
                  <span className="text-sm text-charcoal-muted">{tp.city}, {tp.state}</span>
                  <span className="mt-2 flex justify-between text-sm">
                    <b>{tp._count?.services ?? 0} {tr('services')}</b><span className="text-maroon">{tr('Book →')}</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* SACRED PLACES (real photos, information only) */}
      <section className="mx-auto max-w-6xl px-4 pb-6 pt-10 sm:px-8">
        <p className="eyebrow">தமிழ்நாட்டின் புண்ணிய தலங்கள்</p>
        <h2 data-reveal className="mt-1 text-3xl font-bold sm:text-4xl">{tr('Sacred temples of Tamil Nadu')}</h2>
        <p className="mt-2 max-w-2xl text-charcoal-muted">{tr('Some of the temples devotees ask us about most. Booking opens only when a temple joins as a partner.')}</p>
        <div className={`mt-7 ${ROW}`}>
          {SACRED_PLACES.map((p, i) => (
            <Link data-reveal style={{ '--d': `${i * 80}ms` } as any} key={p.name} href={`/temples?q=${encodeURIComponent(p.place.split(',')[0])}`} className="lift zoom overflow-hidden rounded-[20px] bg-surface text-charcoal">
              <CommonsPhoto query={p.query} alt={p.name} width={700} className="aspect-[4/3] w-full" />
              <div className="p-4">
                <b className="font-display text-lg">{p.name}</b>
                <p className="text-sm text-charcoal-muted">{p.place}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* NAVAGRAHA */}
      <section className="bg-gradient-to-br from-maroon to-maroon-light py-14 text-white sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <p className="font-tamil text-turmeric">நவக்கிரக தலங்கள்</p>
          <h2 data-reveal className="mt-1 text-3xl font-bold !text-white sm:text-4xl">{tr('The nine Navagraha temples')}</h2>
          <p className="mt-2 max-w-2xl text-white/85">{tr('Around Kumbakonam, one temple for each of the nine planets. Devotees pray here for graha dosham relief.')}</p>
          <div className={`mt-7 ${ROW}`}>
            {NAVAGRAHA.map((g, i) => (
              <Link data-reveal style={{ '--d': `${i * 60}ms` } as any} key={g.name} href={`/temples?q=${encodeURIComponent(g.name)}`} className="lift zoom overflow-hidden rounded-[18px] bg-white/10 ring-1 ring-white/20">
                <CommonsPhoto query={g.query} alt={g.name} width={600} className="aspect-[4/3] w-full" />
                <div className="p-3.5">
                  <span className="text-xs font-bold uppercase tracking-wide text-turmeric">{g.graha}</span>
                  <b className="block font-display text-lg">{g.name}</b>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FESTIVALS */}
      <section className="mx-auto max-w-6xl px-4 pb-4 pt-14 sm:px-8 sm:pt-20">
        <p className="eyebrow">திருவிழாக்கள்</p>
        <h2 data-reveal className="mt-1 text-3xl font-bold sm:text-4xl">{tr('Book ahead for the big festivals')}</h2>
        <p className="mt-2 max-w-2xl text-charcoal-muted">{tr('Slots fill fast on festival days. Temples open bookings early on Koviloka.')}</p>
        <div className={`mt-7 ${ROW}`}>
          {FESTIVALS.map((f, i) => (
            <div data-reveal style={{ '--d': `${i * 70}ms` } as any} key={f.name} className="lift zoom relative overflow-hidden rounded-[20px]">
              <CommonsPhoto query={f.query} alt={f.name} width={600} className="aspect-[3/4] w-full sm:aspect-[4/5]"/>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 pt-12 text-white">
                <span className="text-xs font-bold uppercase text-turmeric">{f.month}</span>
                <b className="block font-display text-xl">{f.name}</b>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* NEEDS */}
      <section id="needs" className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-8 sm:pb-20">
        <h2 data-reveal className="text-3xl font-bold sm:text-4xl">{tr('Pray for what matters now')}</h2>
        <p className="mt-2 text-charcoal-muted">{tr('Tell us the intention. We show the temples traditionally visited for it.')}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          {NEEDS.map((n) => (
            <Link key={n} href={`/temples?service=${encodeURIComponent(n)}`} className="rounded-full border border-maroon/35 bg-surface px-4 py-2.5 text-charcoal hover:bg-maroon-soft sm:px-5 sm:py-3">{tr(n)}</Link>
          ))}
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="bg-band2 text-band2-ink">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-20">
          <h2 data-reveal className="!text-band2-ink text-3xl font-bold sm:text-4xl">{tr('From your phone to the sanctum')}</h2>
          <ol className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-6">
            {STEPS.map(([n, title, d]) => (
              <li key={title} data-reveal style={{ '--d': `${Number(STEPS.findIndex((x) => x[1] === title)) * 90}ms` } as any} className="flex flex-col gap-2">
                <span className="font-tamil text-5xl leading-none text-turmeric">{n}</span>
                <b className="text-lg">{tr(title)}</b>
                <span className="opacity-85">{tr(d)}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* COSTS + PROMISE */}
      <section className="mx-auto flex max-w-6xl flex-wrap gap-8 px-4 py-14 sm:px-8 sm:py-20">
        <div className="min-w-0 flex-[1_1_420px] rounded-3xl bg-surface p-6 sm:p-9">
          <h2 data-reveal className="text-3xl font-bold">{tr('Every rupee, accounted for')}</h2>
          <ul className="mt-5 flex flex-col">
            {COSTS.map(([a, b], i) => (
              <li key={a} className={`flex justify-between gap-4 py-3 ${i < COSTS.length - 1 ? 'border-b border-maroon/15' : ''}`}>
                <span>{tr(a)}</span><span className="text-charcoal-muted">{tr(b)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-4">
          <h2 data-reveal className="text-3xl font-bold">{tr('Our promise')}</h2>
          {PROMISES.map(([a, b]) => (
            <div key={a} data-reveal className="lift rounded-[18px] border border-maroon/25 p-5">
              <b className="text-maroon">{tr(a)}</b>
              <p className="mt-1 text-charcoal-muted">{tr(b)}</p>
            </div>
          ))}
        </div>
      </section>

      </>}

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 sm:px-8">
        <h2 data-reveal className="mb-4 text-3xl font-bold">{tr('Questions devotees ask')}</h2>
        {FAQ.map(([qq, a]) => (
          <details key={qq} data-reveal className="group border-b border-maroon/15 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
              {tr(qq)}
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-maroon-soft text-maroon transition group-open:rotate-45"><Icon name="plus" size={16} /></span>
            </summary>
            <p className="mt-2 text-charcoal-muted">{tr(a)}</p>
          </details>
        ))}
      </section>

      {/* PARTNER CTA */}
      <section className="mx-auto mt-16 max-w-6xl px-4 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-maroon-soft p-6 sm:flex-row sm:p-8 sm:items-center">
          <div>
            <h2 data-reveal className="text-3xl font-bold">{tr('Are you a temple administrator?')}</h2>
            <p className="mt-1 text-charcoal-muted">{tr('List your temple, set your own services and rules, and reach devotees worldwide.')}</p>
          </div>
          <Link href="/partner/register" className="btn-primary">{tr('Register your temple')}</Link>
        </div>
      </section>
    </>
  );
}