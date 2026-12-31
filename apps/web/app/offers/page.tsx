'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, useAuth } from '@/lib/api';
import { CommonsPhoto } from '@/lib/commons-photo';
import { usePrefs } from '@/lib/preferences';
import { FESTIVALS } from '@/lib/states';

type Item = {
  id: string; type: string; title: string; temple?: string; date?: string; details?: string;
  templeSlug?: string; serviceId?: string; percentOff?: number; startsOn?: string; endsOn?: string;
};

// Page words, keyed by the English text: [Tamil, Telugu, Hindi, Kannada]
const WORDS: Record<string, [string, string, string, string]> = {
  'Offers & Festivals': ['சலுகைகள் & திருவிழாக்கள்', 'ఆఫర్లు & పండుగలు', 'ऑफ़र और त्योहार', 'ಕೊಡುಗೆಗಳು & ಹಬ್ಬಗಳು'],
  'Discounts and offers': ['தள்ளுபடிகள் & சலுகைகள்', 'తగ్గింపులు, ఆఫర్లు', 'छूट और ऑफ़र', 'ರಿಯಾಯಿತಿ ಮತ್ತು ಕೊಡುಗೆಗಳು'],
  'Temple shows and events': ['கோயில் நிகழ்ச்சிகள்', 'ఆలయ కార్యక్రమాలు', 'मंदिर के कार्यक्रम', 'ದೇವಾಲಯ ಕಾರ್ಯಕ್ರಮಗಳು'],
  'Festivals': ['திருவிழாக்கள்', 'పండుగలు', 'त्योहार', 'ಹಬ್ಬಗಳು'],
  'No offers right now. Please check back soon.': ['தற்போது சலுகைகள் இல்லை. விரைவில் மீண்டும் பாருங்கள்.', 'ప్రస్తుతం ఆఫర్లు లేవు. త్వరలో మళ్లీ చూడండి.', 'अभी कोई ऑफ़र नहीं है। जल्द दोबारा देखें।', 'ಸದ್ಯ ಕೊಡುಗೆಗಳಿಲ್ಲ. ಶೀಘ್ರದಲ್ಲಿ ಮತ್ತೆ ನೋಡಿ.'],
  'No events announced yet.': ['இன்னும் நிகழ்ச்சிகள் அறிவிக்கப்படவில்லை.', 'ఇంకా కార్యక్రమాలు ప్రకటించలేదు.', 'अभी कोई कार्यक्रम घोषित नहीं हुआ।', 'ಇನ್ನೂ ಕಾರ್ಯಕ್ರಮ ಪ್ರಕಟವಾಗಿಲ್ಲ.'],
  'Book now': ['இப்போது முன்பதிவு செய்', 'ఇప్పుడే బుక్ చేయండి', 'अभी बुक करें', 'ಈಗ ಬುಕ್ ಮಾಡಿ'],
  '{n}% off': ['{n}% தள்ளுபடி', '{n}% తగ్గింపు', '{n}% छूट', '{n}% ರಿಯಾಯಿತಿ'],
  'Find a temple': ['கோயிலைத் தேடு', 'ఆలయం వెతకండి', 'मंदिर खोजें', 'ದೇವಾಲಯ ಹುಡುಕಿ'],
};
const COLUMN: Record<string, number> = { ta: 0, te: 1, hi: 2, kn: 3 };

export default function OffersPage() {
  const { lang } = usePrefs();
  const tx = (english: string) => WORDS[english]?.[COLUMN[lang]] ?? english;
  const { hasRole } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => { api('/offers').then(setItems).catch(() => setItems([])); }, []);
  const of = (type: string) => items.filter((x) => x.type === type);

  const list = (title: string, items: Item[], empty: string) => (
    <section className="mt-10">
      <h2 className="text-2xl font-bold">{tx(title)}</h2>
      {items.length === 0 ? (
        <p className="card mt-4 text-charcoal-muted">{tx(empty)}</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {items.map((x) => (
            <article key={x.id} className="card !p-5">
              <p className="text-xs font-bold uppercase text-maroon">{x.date}</p>
              <b className="mt-1 block text-lg">{x.title}</b>
              <p className="text-sm text-charcoal-muted">{x.temple}</p>
              <p className="mt-2 text-sm">{x.details}</p>
              {x.percentOff && (
                <p className="mt-2 font-bold text-maroon">{tx('{n}% off').replace('{n}', String(x.percentOff))} · {x.startsOn} – {x.endsOn}</p>
              )}
              {x.templeSlug && (
                <Link href={x.serviceId ? `/book/${x.templeSlug}/${x.serviceId}` : `/temples/${x.templeSlug}`} className="btn-primary mt-3 inline-flex">{tx('Book now')}</Link>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <h1 className="text-4xl font-bold">{tx('Offers & Festivals')}</h1>
      {hasRole('SUPER_ADMIN') && <Link href="/admin/offers" className="btn-ghost mt-3 inline-flex">Add or remove entries</Link>}
      {list('Discounts and offers', of('OFFER'), 'No offers right now. Please check back soon.')}
      {list('Temple shows and events', of('SHOW'), 'No events announced yet.')}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">{tx('Festivals')}</h2>
        {of('FESTIVAL').length > 0 && (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {of('FESTIVAL').map((x) => (
              <li key={x.id} className="card !p-5">
                <p className="text-xs font-bold uppercase text-maroon">{x.date}</p>
                <b className="block text-lg">{x.title}</b>
                <p className="text-sm text-charcoal-muted">{x.temple}</p>
                <p className="mt-2 text-sm">{x.details}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
          {FESTIVALS.map((f) => (
            <div key={f.name} className="relative overflow-hidden rounded-[20px]">
              <CommonsPhoto query={f.query} alt={f.name} width={600} className="aspect-[4/5] w-full" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 pt-12 text-white">
                <span className="text-xs font-bold uppercase text-turmeric">{f.month}</span>
                <b className="block font-display text-xl">{f.name}</b>
              </div>
            </div>
          ))}
        </div>
        <Link href="/temples" className="btn-primary mt-6 inline-flex">{tx('Find a temple')}</Link>
      </section>
    </div>
  );
}