'use client';
import { usePrefs } from '@/lib/preferences';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, rupees } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';
import { STATUS_LABEL, STATUS_TONE } from '@/lib/status';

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
    "My bookings": "எனது முன்பதிவுகள்",
    "Loading…": "ஏற்றப்படுகிறது…",
    "No bookings yet.": "இன்னும் முன்பதிவுகள் இல்லை.",
    "Find a temple": "கோயிலைத் தேடு",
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
    "My bookings": "నా బుకింగ్‌లు",
    "Loading…": "లోడ్ అవుతోంది…",
    "No bookings yet.": "ఇంకా బుకింగ్‌లు లేవు.",
    "Find a temple": "ఆలయం వెతకండి",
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
    "My bookings": "मेरी बुकिंग",
    "Loading…": "लोड हो रहा है…",
    "No bookings yet.": "अभी कोई बुकिंग नहीं।",
    "Find a temple": "मंदिर खोजें",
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
    "My bookings": "ನನ್ನ ಬುಕಿಂಗ್‌ಗಳು",
    "Loading…": "ಲೋಡ್ ಆಗುತ್ತಿದೆ…",
    "No bookings yet.": "ಇನ್ನೂ ಬುಕಿಂಗ್ ಇಲ್ಲ.",
    "Find a temple": "ದೇವಾಲಯ ಹುಡುಕಿ",
  },
};
function useWords() {
  const { lang } = usePrefs();
  return {
    tx: (english: string) => WORDS[lang]?.[english] ?? english,
    locale: WORDS[lang] ? `${lang}-IN` : 'en-IN',
  };
}

function MyBookings() {
  const { tx, locale } = useWords();
  const [list, setList] = useState<any[] | null>(null);
  useEffect(() => { api('/me/bookings').then(setList).catch(() => setList([])); }, []);
  return (
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
      <h1 className="text-4xl font-bold">{tx("My bookings")}</h1>
      {list === null ? <p className="py-16 text-center">{tx("Loading…")}</p> : list.length === 0 ? (
        <div className="card mt-8 text-center">
          <p className="text-charcoal-muted">{tx("No bookings yet.")}</p>
          <Link href="/temples" className="btn-primary mt-4">{tx("Find a temple")}</Link>
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-3">
          {list.map((b) => (
            <Link key={b.id} href={`/bookings/${b.reference}`} className="card flex flex-wrap items-center justify-between gap-4 !p-5 hover:ring-maroon/40">
              <div>
                <p className="text-xs text-charcoal-muted">{b.reference}</p>
                <b className="font-display text-xl">{b.service.name}</b>
                <p className="text-sm text-charcoal-muted">{b.temple.name} · {new Date(b.scheduledDate).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })} {b.scheduledTime}</p>
              </div>
              <div className="text-right">
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_TONE(b.status)}`}>{tx(STATUS_LABEL[b.status] ?? b.status)}</span>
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