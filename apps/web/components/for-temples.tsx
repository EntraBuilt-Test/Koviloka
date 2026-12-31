'use client';
/** Home page "For temples" view: what a temple gets and exactly how money reaches it. */
import Link from 'next/link';
import { Icon, type IconName } from '@/lib/icons';
import { usePrefs } from '@/lib/preferences';

const GETS: [IconName, string, string][] = [
  ['flame', 'Archanai bookings from anywhere', 'Devotees in Chennai, Singapore or Toronto book your own services, at your own prices.'],
  ['refund', 'Online donations', 'Hundi, Annadanam, Abhishekam, Renovation and Go seva, with every rupee recorded.'],
  ['sunrise', 'Release your music', 'Suprabhatam, nadaswaram, your own devotional songs, heard by devotees worldwide.'],
  ['sun', 'Live darshan', 'Stream poojas and festivals on YouTube Live; devotees watch from your temple page.'],
  ['star', 'Prasadam by post', 'List vibhuti, kumkum or panchamirtham, posted after the Archanai.'],
  ['shield', 'You stay in control', 'Your priests perform. You confirm each booking, set slots, and decide what is allowed.'],
];

export function ForTemples() {
  const { tr } = usePrefs();
  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
        <p data-reveal className="font-mono text-xs uppercase tracking-[0.2em] text-maroon">{tr('For temple trustees & administrators')}</p>
        <h2 data-reveal className="mt-1 max-w-3xl text-3xl font-bold sm:text-5xl">{tr('Bring your temple to devotees who can’t come.')}</h2>
        <p data-reveal className="mt-3 max-w-2xl text-lg text-charcoal-muted">{tr('Elders who can’t walk, families abroad, people in hospital. Koviloka takes their prayers to your sanctum, and their offerings to your bank.')}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GETS.map(([ic, t, d], i) => (
            <div key={t} data-reveal style={{ '--d': `${i * 70}ms` } as any} className="lift rounded-3xl bg-surface p-6 ring-1 ring-maroon/10">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-maroon text-onaccent"><Icon name={ic} size={22} /></span>
              <b className="mt-4 block text-lg">{tr(t)}</b>
              <p className="mt-1 text-sm text-charcoal-muted">{tr(d)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Money flow */}
      <section className="bg-gradient-to-br from-maroon to-maroon-light py-14 text-white sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <p data-reveal className="font-tamil text-turmeric">பணம் எப்படி வருகிறது</p>
          <h2 data-reveal className="!text-white mt-1 text-3xl font-bold sm:text-4xl">{tr('How the money reaches you')}</h2>
          <p data-reveal className="mt-2 max-w-2xl text-white/85">{tr('Every payment goes through Razorpay, India’s RBI-licensed payment gateway. It is split automatically the moment it is paid.')}</p>

          <div className="mt-10 grid items-center gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1.3fr]">
            <div data-reveal className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/20">
              <Icon name="users" size={26} className="text-turmeric" />
              <b className="mt-2 block text-lg">{tr('Devotee pays')}</b>
              <p className="text-sm text-white/80">{tr('UPI, card or net banking, from India or abroad. Example: ₹1,001.')}</p>
            </div>
            <span aria-hidden="true" className="kvl-flow mx-auto h-8 w-1 rounded-full bg-turmeric lg:h-1 lg:w-14" />
            <div data-reveal style={{ '--d': '120ms' } as any} className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/20">
              <Icon name="lock" size={26} className="text-turmeric" />
              <b className="mt-2 block text-lg">{tr('Koviloka’s Razorpay account')}</b>
              <p className="text-sm text-white/80">{tr('Payment is verified by our server with Razorpay. Nothing is counted until it is truly paid.')}</p>
            </div>
            <span aria-hidden="true" className="kvl-flow mx-auto h-8 w-1 rounded-full bg-turmeric lg:h-1 lg:w-14" />
            <div data-reveal style={{ '--d': '240ms' } as any} className="flex flex-col gap-2">
              {[
                ['temple', 'Temple’s bank account', 'Your share, sent automatically by Razorpay Route'],
                ['flame', 'Priest dakshina', 'Paid after the priest completes the Archanai'],
                ['shield', 'Koviloka service fee', 'Agreed with you in writing, shown on every receipt'],
              ].map(([ic, t, d]) => (
                <div key={t} className="flex items-center gap-3 rounded-2xl bg-white p-4 text-charcoal">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-maroon-soft text-maroon"><Icon name={ic as IconName} size={20} /></span>
                  <span><b className="block">{tr(t)}</b><span className="text-xs text-charcoal-muted">{tr(d)}</span></span>
                </div>
              ))}
            </div>
          </div>
          <p data-reveal className="mt-8 max-w-3xl text-sm text-white/75">{tr('Booking money is held until the Archanai is done, so a devotee can get a full refund if it can’t be performed. Donations reach the temple straight away. Your dashboard shows every payment and exactly how it was shared.')}</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
        <div className="grid gap-4 sm:grid-cols-4">
          {[['1', 'Register', 'Temple name, address and your contact.'], ['2', 'Sign the agreement', 'Services, fees and payout share, signed by the trust.'], ['3', 'Link your bank', 'Razorpay checks the temple’s bank and KYC once.'], ['4', 'Go live', 'Open slots, release music, schedule live darshan.']].map(([n, t, d], i) => (
            <div key={n} data-reveal style={{ '--d': `${i * 80}ms` } as any} className="rounded-3xl border border-maroon/20 p-5">
              <span className="font-display text-4xl font-extrabold text-maroon">{n}</span>
              <b className="mt-2 block">{tr(t)}</b>
              <p className="text-sm text-charcoal-muted">{tr(d)}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/partner/register" className="btn-primary !px-6 !py-3">{tr('Register your temple')}</Link>
          <Link href="/temples?tab=all" className="btn-ghost !px-6 !py-3">{tr('See temples devotees are asking for')}</Link>
        </div>
      </section>
    </div>
  );
}