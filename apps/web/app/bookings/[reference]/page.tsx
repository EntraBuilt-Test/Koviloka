'use client';
import { usePrefs } from '@/lib/preferences';
import { useCallback, useEffect, useState } from 'react';
import { api, rupees, useAuth } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';
import { STATUS_LABEL, STATUS_TONE } from '@/lib/status';

declare global { interface Window { Razorpay?: any } }

const loadRazorpay = () =>
  new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

// Page words, keyed by the English text. Missing entries show English.
const WORDS: Record<string, Record<string, string>> = {
  ta: {
    "Created": "உருவாக்கப்பட்டது",
    "Waiting for payment": "பணம் செலுத்தக் காத்திருக்கிறது",
    "Paid – waiting for temple": "பணம் செலுத்தப்பட்டது – கோயிலுக்காகக் காத்திருக்கிறது",
    "Temple confirmed": "கோயில் உறுதிசெய்தது",
    "Priest assigned": "அர்ச்சகர் நியமிக்கப்பட்டார்",
    "Scheduled": "நேரம் குறிக்கப்பட்டது",
    "Being performed": "நடைபெறுகிறது",
    "Completed": "நிறைவேறியது",
    "Darshan ready": "தரிசனம் தயார்",
    "Temple could not perform": "கோயிலால் நடத்த முடியவில்லை",
    "Reschedule requested": "நேர மாற்றம் கோரப்பட்டது",
    "Rescheduled": "நேரம் மாற்றப்பட்டது",
    "Cancelled": "ரத்து செய்யப்பட்டது",
    "Refund on its way": "பணம் திரும்பி வருகிறது",
    "Refunded": "பணம் திரும்பியது",
    "Needs attention": "கவனம் தேவை",
    "Seat released (not paid in time)": "இடம் விடுவிக்கப்பட்டது (நேரத்தில் பணம் செலுத்தவில்லை)",
    "Loading…": "ஏற்றப்படுகிறது…",
    "Could not load the payment window. Check your connection.": "பணம் செலுத்தும் சாளரம் திறக்கவில்லை. இணைப்பைச் சரிபார்க்கவும்.",
    "Cancel this booking?": "இந்த முன்பதிவை ரத்து செய்யவா?",
    "Pay {amount} to confirm": "உறுதிசெய்ய {amount} செலுத்தவும்",
    "Your seat is held for {time} more.": "உங்கள் இடம் இன்னும் {time} நேரம் ஒதுக்கப்பட்டிருக்கும்.",
    "The hold has ended – the seat may be released.": "ஒதுக்கீட்டு நேரம் முடிந்தது – இடம் விடுவிக்கப்படலாம்.",
    "Pay securely": "பாதுகாப்பாகச் செலுத்து",
    "TEST PAYMENT – no money moves": "சோதனைப் பணம் – உண்மையான பணம் இல்லை",
    "The server is in sandbox mode for development. On the live site this is the Razorpay window. Sandbox payments are marked as tests and are refused in production.": "சர்வர் சோதனை முறையில் உள்ளது. நேரடித் தளத்தில் இங்கே Razorpay சாளரம் வரும். சோதனைப் பணங்கள் நேரடித் தளத்தில் ஏற்கப்படாது.",
    "Complete test payment of {amount}": "{amount} சோதனைப் பணத்தை முடிக்கவும்",
    "Names given to the priest": "அர்ச்சகரிடம் கொடுத்த பெயர்கள்",
    "Note:": "குறிப்பு:",
    "Progress": "நிலை",
    "Subtotal": "கூட்டுத்தொகை",
    "Service fee": "சேவைக் கட்டணம்",
    "Total": "மொத்தம்",
    "Test payment (sandbox)": "சோதனைப் பணம்",
    "Cancel booking": "முன்பதிவை ரத்து செய்",
  },
  te: {
    "Created": "సృష్టించబడింది",
    "Waiting for payment": "చెల్లింపు కోసం వేచి ఉంది",
    "Paid – waiting for temple": "చెల్లించారు – ఆలయం కోసం వేచి ఉంది",
    "Temple confirmed": "ఆలయం ధృవీకరించింది",
    "Priest assigned": "అర్చకుడు కేటాయించబడ్డారు",
    "Scheduled": "షెడ్యూల్ చేయబడింది",
    "Being performed": "జరుగుతోంది",
    "Completed": "పూర్తయింది",
    "Darshan ready": "దర్శనం సిద్ధం",
    "Temple could not perform": "ఆలయం నిర్వహించలేకపోయింది",
    "Reschedule requested": "సమయం మార్పు కోరారు",
    "Rescheduled": "సమయం మార్చబడింది",
    "Cancelled": "రద్దు చేయబడింది",
    "Refund on its way": "డబ్బు వాపసు వస్తోంది",
    "Refunded": "డబ్బు వాపసు అయింది",
    "Needs attention": "శ్రద్ధ అవసరం",
    "Seat released (not paid in time)": "స్థానం విడుదలైంది (సమయానికి చెల్లించలేదు)",
    "Loading…": "లోడ్ అవుతోంది…",
    "Could not load the payment window. Check your connection.": "చెల్లింపు విండో లోడ్ కాలేదు. కనెక్షన్ చూడండి.",
    "Cancel this booking?": "ఈ బుకింగ్ రద్దు చేయాలా?",
    "Pay {amount} to confirm": "ధృవీకరించడానికి {amount} చెల్లించండి",
    "Your seat is held for {time} more.": "మీ స్థానం ఇంకా {time} వరకు ఉంచబడుతుంది.",
    "The hold has ended – the seat may be released.": "సమయం ముగిసింది – స్థానం విడుదల కావచ్చు.",
    "Pay securely": "సురక్షితంగా చెల్లించండి",
    "TEST PAYMENT – no money moves": "పరీక్ష చెల్లింపు – డబ్బు కదలదు",
    "The server is in sandbox mode for development. On the live site this is the Razorpay window. Sandbox payments are marked as tests and are refused in production.": "సర్వర్ పరీక్ష మోడ్‌లో ఉంది. లైవ్ సైట్‌లో ఇక్కడ Razorpay విండో వస్తుంది. పరీక్ష చెల్లింపులు లైవ్‌లో అంగీకరించబడవు.",
    "Complete test payment of {amount}": "{amount} పరీక్ష చెల్లింపు పూర్తి చేయండి",
    "Names given to the priest": "అర్చకునికి ఇచ్చిన పేర్లు",
    "Note:": "గమనిక:",
    "Progress": "పురోగతి",
    "Subtotal": "ఉప మొత్తం",
    "Service fee": "సేవా రుసుము",
    "Total": "మొత్తం",
    "Test payment (sandbox)": "పరీక్ష చెల్లింపు",
    "Cancel booking": "బుకింగ్ రద్దు చేయి",
  },
  hi: {
    "Created": "बनाई गई",
    "Waiting for payment": "भुगतान की प्रतीक्षा",
    "Paid – waiting for temple": "भुगतान हुआ – मंदिर की प्रतीक्षा",
    "Temple confirmed": "मंदिर ने पुष्टि की",
    "Priest assigned": "पुजारी नियुक्त",
    "Scheduled": "निर्धारित",
    "Being performed": "पूजा जारी",
    "Completed": "संपन्न",
    "Darshan ready": "दर्शन तैयार",
    "Temple could not perform": "मंदिर पूजा नहीं कर सका",
    "Reschedule requested": "समय बदलने का अनुरोध",
    "Rescheduled": "समय बदला गया",
    "Cancelled": "रद्द",
    "Refund on its way": "रिफ़ंड रास्ते में",
    "Refunded": "पैसे वापस",
    "Needs attention": "ध्यान आवश्यक",
    "Seat released (not paid in time)": "सीट छोड़ी गई (समय पर भुगतान नहीं)",
    "Loading…": "लोड हो रहा है…",
    "Could not load the payment window. Check your connection.": "भुगतान विंडो लोड नहीं हुई। कनेक्शन जाँचें।",
    "Cancel this booking?": "यह बुकिंग रद्द करें?",
    "Pay {amount} to confirm": "पुष्टि के लिए {amount} भुगतान करें",
    "Your seat is held for {time} more.": "आपकी जगह {time} और रुकी रहेगी।",
    "The hold has ended – the seat may be released.": "समय समाप्त – सीट छोड़ी जा सकती है।",
    "Pay securely": "सुरक्षित भुगतान करें",
    "TEST PAYMENT – no money moves": "टेस्ट भुगतान – पैसे नहीं कटेंगे",
    "The server is in sandbox mode for development. On the live site this is the Razorpay window. Sandbox payments are marked as tests and are refused in production.": "सर्वर टेस्ट मोड में है। लाइव साइट पर यहाँ Razorpay विंडो होगी। टेस्ट भुगतान लाइव साइट पर अस्वीकार होते हैं।",
    "Complete test payment of {amount}": "{amount} का टेस्ट भुगतान पूरा करें",
    "Names given to the priest": "पुजारी को दिए गए नाम",
    "Note:": "नोट:",
    "Progress": "प्रगति",
    "Subtotal": "उप-योग",
    "Service fee": "सेवा शुल्क",
    "Total": "कुल",
    "Test payment (sandbox)": "टेस्ट भुगतान",
    "Cancel booking": "बुकिंग रद्द करें",
  },
  kn: {
    "Created": "ರಚಿಸಲಾಗಿದೆ",
    "Waiting for payment": "ಪಾವತಿಗಾಗಿ ಕಾಯುತ್ತಿದೆ",
    "Paid – waiting for temple": "ಪಾವತಿಯಾಗಿದೆ – ದೇವಾಲಯಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದೆ",
    "Temple confirmed": "ದೇವಾಲಯ ದೃಢಪಡಿಸಿದೆ",
    "Priest assigned": "ಅರ್ಚಕರನ್ನು ನೇಮಿಸಲಾಗಿದೆ",
    "Scheduled": "ನಿಗದಿಯಾಗಿದೆ",
    "Being performed": "ನಡೆಯುತ್ತಿದೆ",
    "Completed": "ಪೂರ್ಣಗೊಂಡಿದೆ",
    "Darshan ready": "ದರ್ಶನ ಸಿದ್ಧ",
    "Temple could not perform": "ದೇವಾಲಯಕ್ಕೆ ನಡೆಸಲಾಗಲಿಲ್ಲ",
    "Reschedule requested": "ಸಮಯ ಬದಲಾವಣೆ ಕೋರಲಾಗಿದೆ",
    "Rescheduled": "ಸಮಯ ಬದಲಾಗಿದೆ",
    "Cancelled": "ರದ್ದಾಗಿದೆ",
    "Refund on its way": "ಹಣ ವಾಪಸ್ ಬರುತ್ತಿದೆ",
    "Refunded": "ಹಣ ವಾಪಸಾಗಿದೆ",
    "Needs attention": "ಗಮನ ಅಗತ್ಯ",
    "Seat released (not paid in time)": "ಸ್ಥಾನ ಬಿಡುಗಡೆ (ಸಮಯಕ್ಕೆ ಪಾವತಿಯಾಗಿಲ್ಲ)",
    "Loading…": "ಲೋಡ್ ಆಗುತ್ತಿದೆ…",
    "Could not load the payment window. Check your connection.": "ಪಾವತಿ ವಿಂಡೋ ತೆರೆಯಲಿಲ್ಲ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ.",
    "Cancel this booking?": "ಈ ಬುಕಿಂಗ್ ರದ್ದುಮಾಡಬೇಕೇ?",
    "Pay {amount} to confirm": "ದೃಢಪಡಿಸಲು {amount} ಪಾವತಿಸಿ",
    "Your seat is held for {time} more.": "ನಿಮ್ಮ ಸ್ಥಾನ ಇನ್ನೂ {time} ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.",
    "The hold has ended – the seat may be released.": "ಸಮಯ ಮುಗಿದಿದೆ – ಸ್ಥಾನ ಬಿಡುಗಡೆಯಾಗಬಹುದು.",
    "Pay securely": "ಸುರಕ್ಷಿತವಾಗಿ ಪಾವತಿಸಿ",
    "TEST PAYMENT – no money moves": "ಪರೀಕ್ಷಾ ಪಾವತಿ – ಹಣ ಕಡಿತವಿಲ್ಲ",
    "The server is in sandbox mode for development. On the live site this is the Razorpay window. Sandbox payments are marked as tests and are refused in production.": "ಸರ್ವರ್ ಪರೀಕ್ಷಾ ಮೋಡ್‌ನಲ್ಲಿದೆ. ಲೈವ್ ಸೈಟ್‌ನಲ್ಲಿ ಇಲ್ಲಿ Razorpay ವಿಂಡೋ ಬರುತ್ತದೆ. ಪರೀಕ್ಷಾ ಪಾವತಿಗಳನ್ನು ಲೈವ್‌ನಲ್ಲಿ ಸ್ವೀಕರಿಸುವುದಿಲ್ಲ.",
    "Complete test payment of {amount}": "{amount} ಪರೀಕ್ಷಾ ಪಾವತಿ ಪೂರ್ಣಗೊಳಿಸಿ",
    "Names given to the priest": "ಅರ್ಚಕರಿಗೆ ನೀಡಿದ ಹೆಸರುಗಳು",
    "Note:": "ಟಿಪ್ಪಣಿ:",
    "Progress": "ಪ್ರಗತಿ",
    "Subtotal": "ಉಪಮೊತ್ತ",
    "Service fee": "ಸೇವಾ ಶುಲ್ಕ",
    "Total": "ಒಟ್ಟು",
    "Test payment (sandbox)": "ಪರೀಕ್ಷಾ ಪಾವತಿ",
    "Cancel booking": "ಬುಕಿಂಗ್ ರದ್ದುಮಾಡಿ",
  },
};
function useWords() {
  const { lang } = usePrefs();
  return {
    tx: (english: string) => WORDS[lang]?.[english] ?? english,
    locale: WORDS[lang] ? `${lang}-IN` : 'en-IN',
  };
}

function Detail({ reference }: { reference: string }) {
  const { tx, locale } = useWords();
  const { user } = useAuth();
  const [b, setB] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sandbox, setSandbox] = useState<any>(null);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(() => api(`/bookings/${reference}`).then(setB).catch((e) => setError(e.message)), [reference]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  // While waiting on a payment, check back every few seconds (the webhook may land first)
  useEffect(() => {
    if (b?.status !== 'PAYMENT_PENDING') return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [b?.status, load]);

  const pay = async () => {
    setError(''); setBusy(true);
    try {
      const c = await api('/payments/checkout', { method: 'POST', body: JSON.stringify({ bookingReference: reference }) });
      if (c.provider === 'sandbox') { setSandbox(c); return; }
      if (!(await loadRazorpay())) throw new Error(tx('Could not load the payment window. Check your connection.'));
      const rzp = new window.Razorpay({
        key: c.keyId, order_id: c.orderId, amount: c.amount, currency: c.currency,
        name: 'Koviloka', description: c.description, prefill: c.prefill, theme: { color: '#C8102E' },
        handler: async (r: any) => {
          try {
            await api('/payments/verify', { method: 'POST', body: JSON.stringify({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }) });
          } catch (e: any) { setError(e.message); }
          load();
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.open();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const completeSandbox = async () => {
    setBusy(true);
    try { await api('/payments/sandbox/complete', { method: 'POST', body: JSON.stringify({ orderId: sandbox.orderId }) }); setSandbox(null); load(); }
    catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const cancel = async () => {
    if (!confirm(tx('Cancel this booking?'))) return;
    try { await api(`/bookings/${reference}/cancel`, { method: 'POST', body: '{}' }); load(); } catch (e: any) { setError(e.message); }
  };

  if (error && !b) return <p className="card mx-auto mt-10 max-w-lg text-center">{error}</p>;
  if (!b) return <p className="py-20 text-center">{tx("Loading…")}</p>;

  const own = b.devoteeId === user?.id;
  const secondsLeft = b.holdExpiresAt ? Math.max(0, Math.floor((new Date(b.holdExpiresAt).getTime() - now) / 1000)) : 0;
  const when = new Date(b.scheduledDate).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
      <p className="text-sm text-charcoal-muted">{b.reference}</p>
      <h1 className="mt-1 text-4xl font-bold">{b.service.name}</h1>
      <p className="text-charcoal-muted">{b.temple.name}, {b.temple.city} · {when} · {b.scheduledTime} IST</p>
      <span className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-bold ${STATUS_TONE(b.status)}`}>{tx(STATUS_LABEL[b.status] ?? b.status)}</span>
      {error && <p className="error mt-4">{error}</p>}

      {own && b.status === 'PAYMENT_PENDING' && (
        <div className="card mt-6 flex flex-wrap items-center justify-between gap-4 ring-maroon/40">
          <div>
            <b className="text-lg">{tx('Pay {amount} to confirm').replace('{amount}', rupees(b.totalMinor))}</b>
            <p className="text-sm text-charcoal-muted">
              {secondsLeft > 0 ? tx('Your seat is held for {time} more.').replace('{time}', `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`) : tx('The hold has ended – the seat may be released.')}
            </p>
          </div>
          <button className="btn-primary" onClick={pay} disabled={busy || secondsLeft === 0}>{tx("Pay securely")}</button>
        </div>
      )}

      {sandbox && (
        <div className="card mt-4 border-2 border-dashed border-turmeric">
          <b>{tx("TEST PAYMENT – no money moves")}</b>
          <p className="mt-1 text-sm text-charcoal-muted">{tx("The server is in sandbox mode for development. On the live site this is the Razorpay window. Sandbox payments are marked as tests and are refused in production.")}</p>
          <button className="btn-gold mt-3" onClick={completeSandbox} disabled={busy}>{tx('Complete test payment of {amount}').replace('{amount}', rupees(sandbox.amount))}</button>
        </div>
      )}

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <section className="card">
          <h2 className="text-2xl font-bold">{tx("Names given to the priest")}</h2>
          {b.profiles.map((p: any, i: number) => (
            <div key={i} className="mt-3 border-t border-maroon/10 pt-3 text-sm">
              {Object.entries(p.snapshot).filter(([k]) => k !== 'kind').map(([k, v]) => <p key={k}><span className="text-charcoal-muted">{k}:</span> {String(v)}</p>)}
            </div>
          ))}
          {b.specialNotes && <p className="mt-3 text-sm"><span className="text-charcoal-muted">{tx("Note:")}</span> {b.specialNotes}</p>}
        </section>

        <section className="card">
          <h2 className="text-2xl font-bold">{tx("Progress")}</h2>
          <ol className="mt-3 flex flex-col gap-3">
            {b.statusHistory.map((h: any, i: number) => (
              <li key={i} className="flex gap-3">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-maroon" aria-hidden />
                <div>
                  <b className="text-sm">{tx(STATUS_LABEL[h.toStatus] ?? h.toStatus)}</b>
                  <p className="text-xs text-charcoal-muted">{new Date(h.createdAt).toLocaleString(locale)}{h.reason ? ` · ${h.reason}` : ''}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="card mt-6 flex flex-wrap justify-between gap-4 text-sm">
        <div>
          <p>{tx('Subtotal')} {rupees(b.subtotalMinor)} · {tx('Service fee')} {rupees(b.feeMinor)}</p>
          <p className="text-lg font-bold">{tx('Total')} {rupees(b.totalMinor)}</p>
          {b.payments[0]?.isSandbox && <p className="text-xs text-maroon">{tx("Test payment (sandbox)")}</p>}
        </div>
        {own && ['PAYMENT_PENDING', 'PAID', 'TEMPLE_CONFIRMED'].includes(b.status) && (
          <button className="btn-ghost" onClick={cancel}>{tx("Cancel booking")}</button>
        )}
      </section>
    </div>
  );
}

export default function BookingPage({ params }: { params: { reference: string } }) {
  return <RequireLogin><Detail reference={params.reference} /></RequireLogin>;
}