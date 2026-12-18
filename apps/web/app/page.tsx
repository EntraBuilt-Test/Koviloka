'use client';
import Link from 'next/link';
import { CommonsPhoto } from '@/lib/commons-photo';
import { SACRED_PLACES } from '@/lib/states';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { usePrefs } from '@/lib/preferences';

const Icon = ({ d }: { d: string }) => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--accent))" strokeWidth="1.6" aria-hidden="true"><path d={d} /></svg>
);

const WHO = [
  { t: 'Myself', s: 'Birthday, gratitude', d: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6' },
  { t: 'Parents & family', s: 'Health, long life', d: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2 20c.8-3.5 3-5 6-5s5.2 1.5 6 5M14 20c.5-2.5 1.8-4 4-4s3.4 1.5 4 4' },
  { t: 'Children', s: 'Exams, first steps', d: 'M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7 21v-5l-2-3 3-2h8l3 2-2 3v5' },
  { t: 'Pets', s: 'Where permitted', d: 'M8 18c0-3 2-6 4.5-6S17 15 17 18c0 2-2 3-4.5 2S8 20 8 18zM6 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM10 7.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15 7.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z' },
  { t: 'New vehicle', s: 'Vahana pooja', d: 'M3 16v-4l2-5h14l2 5v4H3zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z' },
  { t: 'Home & land', s: 'Grihapravesam', d: 'M3 11l9-7 9 7v10H3V11zM10 21v-6h4v6' },
  { t: 'Business', s: 'Shop, office opening', d: 'M3 9l2-5h14l2 5M3 9h18v11H3zM3 9c0 2 1.5 3 3 3s3-1 3-3c0 2 1.5 3 3 3s3-1 3-3c0 2 1.5 3 3 3s3-1 3-3' },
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
  const { t, pending, langName, lang } = usePrefs();
  const [q, setQ] = useState('');
  const [temples, setTemples] = useState<any[] | null>(null);

  useEffect(() => {
    api('/temples').then((r) => setTemples(r.slice(0, 9))).catch(() => setTemples([]));
  }, []);

  return (
    <>
      {/* HERO */}
      <section className="mx-auto flex max-w-6xl flex-wrap items-stretch gap-12 px-5 pb-16 pt-12 sm:px-8">
        <div className="reveal flex min-w-0 flex-[1_1_480px] flex-col justify-center gap-6">
          <p className="eyebrow text-lg">கோயில் தூரம் இல்லை · No temple is too far</p>
          <h1 lang={lang} className="text-5xl font-extrabold leading-[0.98] sm:text-7xl">{t.h1}</h1>
          <p lang={lang} className="max-w-xl text-xl text-charcoal-muted">{t.sub}</p>
          {pending && (
            <p className="-mt-2 text-sm text-maroon">Shown in English for now. {langName} comes from the translation service.</p>
          )}
          <form
            role="search"
            onSubmit={(e) => { e.preventDefault(); router.push(`/temples?q=${encodeURIComponent(q)}`); }}
            className="flex max-w-xl flex-wrap gap-2 rounded-2xl border border-maroon/25 bg-surface p-2"
          >
            <label htmlFor="q" className="sr-only">Search temples</label>
            <input
              id="q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Temple, deity, town or need (e.g. Sani, marriage)"
              className="min-w-0 flex-[1_1_240px] bg-transparent px-3 py-3 text-charcoal outline-none"
            />
            <button className="btn-primary !rounded-xl">{t.find}</button>
          </form>
          <div className="flex flex-wrap gap-6 text-[15px] text-charcoal-muted">
            <span><b className="text-charcoal">Temple-permitted</b> listings only</span>
            <span><b className="text-charcoal">Real darshan</b>, never stock video</span>
            <span><b className="text-charcoal">Refund</b> if not performed</span>
          </div>
        </div>
        <div className="relative min-h-[520px] min-w-0 flex-[1_1_420px] overflow-hidden rounded-[28px] bg-slot">
          <CommonsPhoto query="Meenakshi Amman Temple Madurai" alt="Meenakshi Amman Temple gopuram, Madurai" width={1000} className="absolute inset-0" />
          <div className="absolute inset-x-5 bottom-5 flex flex-col gap-2 rounded-2xl border border-maroon/25 bg-ivory/95 p-5">
            <div className="flex justify-between text-xs text-charcoal-muted"><span>EXAMPLE BOOKING</span><span>KVL-26-0418</span></div>
            <p className="font-display text-xl font-bold">Archanai for Amma · Rohini nakshatra</p>
            <div className="grid grid-cols-4 gap-2 text-xs">
              {['Paid', 'Temple confirmed', 'Priest performing', 'Darshan video'].map((s, i) => (
                <div key={s} className={`border-t-[3px] pt-1.5 ${i < 3 ? 'border-maroon' : 'border-slot text-charcoal-muted'}`}>{s}</div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* WHO FOR */}
      <section className="kolam border-y border-maroon/10 bg-ivory-deep">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <h2 className="text-4xl font-bold">Who is this prayer for?</h2>
          <p className="mt-2 text-charcoal-muted">Each temple decides which rituals it performs for each. We only show what it allows.</p>
          <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
            {WHO.map((w) => (
              <Link key={w.t} href="/temples" className="flex flex-col gap-2 rounded-[18px] border border-maroon/20 bg-ivory p-5 text-charcoal hover:border-maroon">
                <Icon d={w.d} />
                <b className="text-lg">{w.t}</b>
                <span className="text-sm text-charcoal-muted">{w.s}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* PARTNER TEMPLES */}
      <section className="mx-auto max-w-6xl px-5 pb-10 pt-20 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">நவக்கிரக தலங்கள் · கோயில்கள்</p>
            <h2 className="mt-1 text-4xl font-bold">Partner temples</h2>
            <p className="mt-2 max-w-2xl text-charcoal-muted">Each temple is listed only after it gives written permission. Prices are set by the temple.</p>
          </div>
          <Link href="/temples" className="btn-ghost">See all temples</Link>
        </div>
        {temples === null ? (
          <p className="py-10 text-center text-charcoal-muted">Loading…</p>
        ) : temples.length === 0 ? (
          <p className="card text-charcoal-muted">Partner temples will appear here once they are verified.</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5">
            {temples.map((tp) => (
              <Link key={tp.id} href={`/temples/${tp.slug}`} className="flex flex-col overflow-hidden rounded-[20px] bg-surface text-charcoal transition hover:-translate-y-0.5">
                {tp.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={tp.coverImageUrl} alt="" className="aspect-[16/10] w-full object-cover" />
                ) : (
                  <div className="grid aspect-[16/10] w-full place-items-center bg-slot text-sm text-charcoal-muted">Temple photo</div>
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
                    <b>{tp._count?.services ?? 0} services</b><span className="text-maroon">Book →</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* SACRED PLACES (real photos, information only) */}
      <section className="mx-auto max-w-6xl px-5 pb-6 pt-10 sm:px-8">
        <p className="eyebrow">தமிழ்நாட்டின் புண்ணிய தலங்கள்</p>
        <h2 className="mt-1 text-4xl font-bold">Sacred temples of Tamil Nadu</h2>
        <p className="mt-2 max-w-2xl text-charcoal-muted">Some of the temples devotees ask us about most. Booking opens only when a temple joins as a partner.</p>
        <div className="mt-7 grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
          {SACRED_PLACES.map((p) => (
            <Link key={p.name} href={`/temples?q=${encodeURIComponent(p.place.split(',')[0])}`} className="overflow-hidden rounded-[20px] bg-surface text-charcoal">
              <CommonsPhoto query={p.query} alt={p.name} width={700} className="aspect-[4/3] w-full" />
              <div className="p-4">
                <b className="font-display text-lg">{p.name}</b>
                <p className="text-sm text-charcoal-muted">{p.place}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* NEEDS */}
      <section id="needs" className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8">
        <h2 className="text-4xl font-bold">Pray for what matters now</h2>
        <p className="mt-2 text-charcoal-muted">Tell us the intention. We show the temples traditionally visited for it.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          {NEEDS.map((n) => (
            <Link key={n} href={`/temples?q=${encodeURIComponent(n)}`} className="rounded-full border border-maroon/35 px-5 py-3 text-charcoal hover:bg-maroon-soft">{n}</Link>
          ))}
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="bg-band2 text-band2-ink">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <h2 className="!text-band2-ink text-4xl font-bold">From your phone to the sanctum</h2>
          <ol className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-6">
            {STEPS.map(([n, title, d]) => (
              <li key={title} className="flex flex-col gap-2">
                <span className="font-tamil text-5xl leading-none text-turmeric">{n}</span>
                <b className="text-lg">{title}</b>
                <span className="opacity-85">{d}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* COSTS + PROMISE */}
      <section className="mx-auto flex max-w-6xl flex-wrap gap-8 px-5 py-20 sm:px-8">
        <div className="min-w-0 flex-[1_1_420px] rounded-3xl bg-surface p-9">
          <h2 className="text-3xl font-bold">Every rupee, accounted for</h2>
          <ul className="mt-5 flex flex-col">
            {COSTS.map(([a, b], i) => (
              <li key={a} className={`flex justify-between gap-4 py-3 ${i < COSTS.length - 1 ? 'border-b border-maroon/15' : ''}`}>
                <span>{a}</span><span className="text-charcoal-muted">{b}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-4">
          <h2 className="text-3xl font-bold">Our promise</h2>
          {PROMISES.map(([a, b]) => (
            <div key={a} className="rounded-[18px] border border-maroon/25 p-5">
              <b className="text-maroon">{a}</b>
              <p className="mt-1 text-charcoal-muted">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-5 sm:px-8">
        <h2 className="mb-4 text-3xl font-bold">Questions devotees ask</h2>
        {FAQ.map(([qq, a]) => (
          <details key={qq} className="border-b border-maroon/15 py-4">
            <summary className="cursor-pointer text-lg font-bold">{qq}</summary>
            <p className="mt-2 text-charcoal-muted">{a}</p>
          </details>
        ))}
      </section>

      {/* PARTNER CTA */}
      <section className="mx-auto mt-16 max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-maroon-soft p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-3xl font-bold">Are you a temple administrator?</h2>
            <p className="mt-1 text-charcoal-muted">List your temple, set your own services and rules, and reach devotees worldwide.</p>
          </div>
          <Link href="/partner/register" className="btn-primary">Register your temple</Link>
        </div>
      </section>
    </>
  );
}

