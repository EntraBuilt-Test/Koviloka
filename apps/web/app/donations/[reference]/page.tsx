'use client';
import { usePrefs } from '@/lib/preferences';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, rupees } from '@/lib/api';
import { Icon } from '@/lib/icons';
import { loadRazorpay } from '@/lib/razorpay';

// Page words, keyed by the English text. Missing entries show English.
const WORDS: Record<string, Record<string, string>> = {
  ta: {
    "Could not load the payment window.": "பணம் செலுத்தும் சாளரம் திறக்கவில்லை.",
    "Hundi": "உண்டியல்",
    "Annadanam": "அன்னதானம்",
    "Abhishekam": "அபிஷேகம்",
    "Renovation": "திருப்பணி",
    "Go seva": "கோ சேவை",
    "Offering": "காணிக்கை",
    "Thank you": "நன்றி",
    "Payment failed": "பணம் செலுத்த முடியவில்லை",
    "Waiting for payment": "பணம் செலுத்தக் காத்திருக்கிறது",
    "TEST · no money moved": "சோதனை · பணம் எடுக்கப்படவில்லை",
    "Receipt": "ரசீது",
    "Given by": "வழங்கியவர்",
    "Paid": "செலுத்தியது",
    "Where your offering goes": "உங்கள் காணிக்கை எங்கே செல்கிறது",
    "To the temple": "கோயிலுக்கு",
    "Koviloka fee": "Koviloka கட்டணம்",
    "Complete TEST payment (no money moves)": "சோதனைப் பணத்தை முடிக்கவும்",
    "Pay now": "இப்போது செலுத்து",
    "Back to the temple": "கோயிலுக்குத் திரும்பு",
  },
  te: {
    "Could not load the payment window.": "చెల్లింపు విండో లోడ్ కాలేదు.",
    "Hundi": "హుండీ",
    "Annadanam": "అన్నదానం",
    "Abhishekam": "అభిషేకం",
    "Renovation": "జీర్ణోద్ధరణ",
    "Go seva": "గో సేవ",
    "Offering": "కానుక",
    "Thank you": "ధన్యవాదాలు",
    "Payment failed": "చెల్లింపు విఫలమైంది",
    "Waiting for payment": "చెల్లింపు కోసం వేచి ఉంది",
    "TEST · no money moved": "పరీక్ష · డబ్బు కదలలేదు",
    "Receipt": "రసీదు",
    "Given by": "ఇచ్చినవారు",
    "Paid": "చెల్లించినది",
    "Where your offering goes": "మీ కానుక ఎక్కడికి చేరుతుంది",
    "To the temple": "ఆలయానికి",
    "Koviloka fee": "Koviloka రుసుము",
    "Complete TEST payment (no money moves)": "పరీక్ష చెల్లింపు పూర్తి చేయండి",
    "Pay now": "ఇప్పుడే చెల్లించండి",
    "Back to the temple": "ఆలయానికి తిరిగి",
  },
  hi: {
    "Could not load the payment window.": "भुगतान विंडो लोड नहीं हुई।",
    "Hundi": "हुंडी",
    "Annadanam": "अन्नदान",
    "Abhishekam": "अभिषेक",
    "Renovation": "जीर्णोद्धार",
    "Go seva": "गो सेवा",
    "Offering": "भेंट",
    "Thank you": "धन्यवाद",
    "Payment failed": "भुगतान विफल",
    "Waiting for payment": "भुगतान की प्रतीक्षा",
    "TEST · no money moved": "टेस्ट · पैसे नहीं कटे",
    "Receipt": "रसीद",
    "Given by": "दानदाता",
    "Paid": "भुगतान",
    "Where your offering goes": "आपकी भेंट कहाँ जाती है",
    "To the temple": "मंदिर को",
    "Koviloka fee": "Koviloka शुल्क",
    "Complete TEST payment (no money moves)": "टेस्ट भुगतान पूरा करें",
    "Pay now": "अभी भुगतान करें",
    "Back to the temple": "मंदिर पर वापस",
  },
  kn: {
    "Could not load the payment window.": "ಪಾವತಿ ವಿಂಡೋ ತೆರೆಯಲಿಲ್ಲ.",
    "Hundi": "ಹುಂಡಿ",
    "Annadanam": "ಅನ್ನದಾನ",
    "Abhishekam": "ಅಭಿಷೇಕ",
    "Renovation": "ಜೀರ್ಣೋದ್ಧಾರ",
    "Go seva": "ಗೋ ಸೇವೆ",
    "Offering": "ಕಾಣಿಕೆ",
    "Thank you": "ಧನ್ಯವಾದಗಳು",
    "Payment failed": "ಪಾವತಿ ವಿಫಲ",
    "Waiting for payment": "ಪಾವತಿಗಾಗಿ ಕಾಯುತ್ತಿದೆ",
    "TEST · no money moved": "ಪರೀಕ್ಷೆ · ಹಣ ಕಡಿತವಿಲ್ಲ",
    "Receipt": "ರಸೀದಿ",
    "Given by": "ನೀಡಿದವರು",
    "Paid": "ಪಾವತಿ",
    "Where your offering goes": "ನಿಮ್ಮ ಕಾಣಿಕೆ ಎಲ್ಲಿಗೆ ಹೋಗುತ್ತದೆ",
    "To the temple": "ದೇವಾಲಯಕ್ಕೆ",
    "Koviloka fee": "Koviloka ಶುಲ್ಕ",
    "Complete TEST payment (no money moves)": "ಪರೀಕ್ಷಾ ಪಾವತಿ ಪೂರ್ಣಗೊಳಿಸಿ",
    "Pay now": "ಈಗ ಪಾವತಿಸಿ",
    "Back to the temple": "ದೇವಾಲಯಕ್ಕೆ ಹಿಂತಿರುಗಿ",
  },
};
function useWords() {
  const { lang } = usePrefs();
  return {
    tx: (english: string) => WORDS[lang]?.[english] ?? english,
    locale: WORDS[lang] ? `${lang}-IN` : 'en-IN',
  };
}

const PURPOSE: Record<string, string> = { HUNDI: 'Hundi', ANNADANAM: 'Annadanam', ABHISHEKAM: 'Abhishekam', RENOVATION: 'Renovation', GO_SEVA: 'Go seva', GENERAL: 'Offering' };

export default function DonationReceipt({ params }: { params: { reference: string } }) {
  const { tx, locale } = useWords();
  const [d, setD] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api(`/donations/${params.reference}`).then(setD).catch((e) => setError(e.message)), [params.reference]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (d?.status !== 'PENDING') return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [d?.status, load]);

  const payAgain = async () => {
    setBusy(true); setError('');
    try {
      if (d.provider === 'sandbox') {
        await api('/donations/sandbox/complete', { method: 'POST', body: JSON.stringify({ orderId: d.orderId }) });
        await load(); return;
      }
      if (!(await loadRazorpay())) throw new Error(tx('Could not load the payment window.'));
      new window.Razorpay({
        key: d.keyId, order_id: d.orderId, amount: d.amountMinor, currency: 'INR', name: 'Koviloka', description: `Donation – ${d.temple.name}`,
        theme: { color: '#C8102E' },
        handler: async (r: any) => {
          try { await api('/donations/verify', { method: 'POST', body: JSON.stringify({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }) }); } catch (e: any) { setError(e.message); }
          load();
        },
      }).open();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  if (error && !d) return <p className="card mx-auto mt-10 max-w-lg text-center">{error}</p>;
  if (!d) return <div className="mx-auto mt-10 h-72 max-w-lg animate-pulse rounded-3xl bg-surface" />;

  const paid = d.status === 'PAID';
  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="kvl-pop overflow-hidden rounded-[28px] bg-surface shadow-xl ring-1 ring-maroon/10">
        <div className={`relative px-6 pb-8 pt-10 text-center text-white ${paid ? 'bg-gradient-to-br from-maroon to-maroon-light' : d.status === 'FAILED' ? 'bg-charcoal' : 'bg-gradient-to-br from-turmeric to-maroon'}`}>
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white/20 backdrop-blur">
            <Icon name={paid ? 'check' : d.status === 'FAILED' ? 'x' : 'clock'} size={32} strokeWidth={2.4} />
          </span>
          <p className="mt-4 font-tamil text-turmeric">{tx(paid ? 'Thank you' : d.status === 'FAILED' ? 'Payment failed' : 'Waiting for payment')}</p>
          <p className="mt-1 font-display text-5xl font-extrabold">{rupees(d.amountMinor)}</p>
          <p className="mt-1 text-white/85">{tx(PURPOSE[d.purpose] ?? 'Offering')} · {d.temple.name}</p>
          {d.isSandbox && <span className="absolute right-4 top-4 rounded-full bg-white/25 px-2 py-0.5 text-[11px] font-bold">{tx("TEST · no money moved")}</span>}
        </div>
        <div className="flex flex-col gap-3 p-6 text-sm">
          <div className="flex justify-between"><span className="text-charcoal-muted">{tx("Receipt")}</span><b className="font-mono">{d.reference}</b></div>
          <div className="flex justify-between"><span className="text-charcoal-muted">{tx("Given by")}</span><b>{d.donorName}</b></div>
          {d.paidAt && <div className="flex justify-between"><span className="text-charcoal-muted">{tx("Paid")}</span><b>{new Date(d.paidAt).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}</b></div>}
          {paid && (d.split?.TEMPLE != null) && (
            <div className="mt-2 rounded-2xl bg-ivory p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-charcoal-muted">{tx("Where your offering goes")}</p>
              <div className="flex justify-between"><span>{tx("To the temple")}</span><b>{rupees(d.split.TEMPLE)}</b></div>
              {d.split.PLATFORM != null && <div className="flex justify-between text-charcoal-muted"><span>{tx("Koviloka fee")}</span><span>{rupees(d.split.PLATFORM)}</span></div>}
            </div>
          )}
          {error && <p className="error">{error}</p>}
          {d.status === 'PENDING' && (
            d.provider === 'sandbox'
              ? <button className="btn-primary w-full" disabled={busy} onClick={payAgain}>{tx("Complete TEST payment (no money moves)")}</button>
              : <button className="btn-primary w-full" disabled={busy} onClick={payAgain}><Icon name="lock" size={18} /> {tx('Pay now')}</button>
          )}
          <Link href={`/temples/${d.temple.slug}`} className="btn-ghost mt-2 w-full">{tx("Back to the temple")}</Link>
        </div>
      </div>
    </div>
  );
}