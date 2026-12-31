'use client';
/** Temple page tabs for devotees: Donate, Music, Prasadam, Live darshan. */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, rupees, useAuth } from '@/lib/api';
import { Icon, type IconName } from '@/lib/icons';
import { usePlayer, type Track } from '@/lib/player';
import { loadRazorpay } from '@/lib/razorpay';
import { usePrefs } from '@/lib/preferences';

// Words for the temple page tabs, keyed by the English text. Missing entries show English.
const WORDS: Record<string, Record<string, string>> = {
  ta: {
    "This temple is not accepting online donations right now.": "இந்தக் கோயில் தற்போது இணையவழி நன்கொடை ஏற்கவில்லை.",
    "Could not load the payment window. Check your connection.": "பணம் செலுத்தும் சாளரம் திறக்கவில்லை. உங்கள் இணைப்பைச் சரிபார்க்கவும்.",
    "What is it for?": "எதற்காக?",
    "Hundi": "உண்டியல்",
    "Annadanam": "அன்னதானம்",
    "Abhishekam": "அபிஷேகம்",
    "Renovation": "திருப்பணி",
    "Go seva": "கோ சேவை",
    "Offering": "காணிக்கை",
    "Amount": "தொகை",
    "Other amount": "வேறு தொகை",
    "Your name (for the temple’s records)": "உங்கள் பெயர் (கோயில் பதிவுக்காக)",
    "Prayer or message (optional)": "பிரார்த்தனை அல்லது செய்தி (விருப்பம்)",
    "e.g. In memory of Thatha": "எ.கா. தாத்தாவின் நினைவாக",
    "Don’t show my name on the temple page": "கோயில் பக்கத்தில் என் பெயரைக் காட்ட வேண்டாம்",
    "Your offering": "உங்கள் காணிக்கை",
    "Goes to {name}": "{name} கோயிலுக்குச் செல்வது",
    "Koviloka fee ({pct}%)": "Koviloka கட்டணம் ({pct}%)",
    "Opening payment…": "பணம் செலுத்தும் பக்கம் திறக்கிறது…",
    "Give securely": "பாதுகாப்பாகச் செலுத்துங்கள்",
    "Paid through Razorpay (UPI, cards, net banking). The temple’s share is sent to the temple’s own bank account.": "Razorpay வழியாகப் பணம் (UPI, கார்டு, நெட் பேங்கிங்). கோயிலின் பங்கு கோயிலின் சொந்த வங்கிக் கணக்கிற்கு அனுப்பப்படும்.",
    "{n} devotee has given": "{n} பக்தர் காணிக்கை அளித்துள்ளார்",
    "{n} devotees have given": "{n} பக்தர்கள் காணிக்கை அளித்துள்ளனர்",
    "No songs released yet": "இன்னும் பாடல்கள் வெளியிடப்படவில்லை",
    "When this temple releases its own devotional songs, suprabhatam or nadaswaram recordings, you can listen here, wherever you are.": "இந்தக் கோயில் தன் பக்திப் பாடல்கள், சுப்ரபாதம் அல்லது நாதஸ்வரப் பதிவுகளை வெளியிடும்போது, எங்கிருந்தாலும் இங்கே கேட்கலாம்.",
    "Temple music": "கோயில் இசை",
    "Songs from {name}": "{name} பாடல்கள்",
    "Play all": "அனைத்தையும் இயக்கு",
    "NEW": "புதியது",
    "This temple hasn’t listed prasadam for posting yet.": "அஞ்சலில் அனுப்ப இந்தக் கோயில் இன்னும் பிரசாதம் பட்டியலிடவில்லை.",
    "Ships worldwide": "உலகம் முழுவதும் அனுப்பப்படும்",
    "India only": "இந்தியாவிற்குள் மட்டும்",
    "Prasadam is posted after your Archanai.": "உங்கள் அர்ச்சனைக்குப் பிறகு பிரசாதம் அஞ்சலில் அனுப்பப்படும்.",
    "Book an Archanai": "அர்ச்சனை முன்பதிவு செய்யுங்கள்",
    "and write the prasadam you want in “A word for the priest”.": "பிறகு “A word for the priest” பகுதியில் வேண்டிய பிரசாதத்தை எழுதுங்கள்.",
    "LIVE NOW": "நேரலை",
    "The temple is setting up the stream. Please stay on this page.": "கோயில் நேரலையைத் தயார் செய்கிறது. இந்தப் பக்கத்திலேயே இருங்கள்.",
    "Nothing live right now": "தற்போது நேரலை இல்லை",
    "The next darshan is below. This page updates by itself.": "அடுத்த தரிசனம் கீழே உள்ளது. இந்தப் பக்கம் தானாகப் புதுப்பிக்கும்.",
    "The temple hasn’t scheduled a live darshan yet.": "கோயில் இன்னும் நேரலை தரிசனத்தைத் திட்டமிடவில்லை.",
    "Coming up (India time)": "வரவிருப்பவை (இந்திய நேரம்)",
    "Watch again": "மீண்டும் பாருங்கள்",
  },
  te: {
    "This temple is not accepting online donations right now.": "ఈ ఆలయం ప్రస్తుతం ఆన్‌లైన్ విరాళాలు స్వీకరించడం లేదు.",
    "Could not load the payment window. Check your connection.": "చెల్లింపు విండో లోడ్ కాలేదు. మీ కనెక్షన్ చూడండి.",
    "What is it for?": "దేని కోసం?",
    "Hundi": "హుండీ",
    "Annadanam": "అన్నదానం",
    "Abhishekam": "అభిషేకం",
    "Renovation": "జీర్ణోద్ధరణ",
    "Go seva": "గో సేవ",
    "Offering": "కానుక",
    "Amount": "మొత్తం",
    "Other amount": "ఇతర మొత్తం",
    "Your name (for the temple’s records)": "మీ పేరు (ఆలయ రికార్డుల కోసం)",
    "Prayer or message (optional)": "ప్రార్థన లేదా సందేశం (ఐచ్ఛికం)",
    "e.g. In memory of Thatha": "ఉదా. తాతయ్య జ్ఞాపకార్థం",
    "Don’t show my name on the temple page": "ఆలయ పేజీలో నా పేరు చూపవద్దు",
    "Your offering": "మీ కానుక",
    "Goes to {name}": "{name} కు చేరేది",
    "Koviloka fee ({pct}%)": "Koviloka రుసుము ({pct}%)",
    "Opening payment…": "చెల్లింపు తెరుచుకుంటోంది…",
    "Give securely": "సురక్షితంగా ఇవ్వండి",
    "Paid through Razorpay (UPI, cards, net banking). The temple’s share is sent to the temple’s own bank account.": "Razorpay ద్వారా చెల్లింపు (UPI, కార్డులు, నెట్ బ్యాంకింగ్). ఆలయ వాటా ఆలయ బ్యాంకు ఖాతాకు పంపబడుతుంది.",
    "{n} devotee has given": "{n} భక్తుడు విరాళం ఇచ్చారు",
    "{n} devotees have given": "{n} మంది భక్తులు విరాళం ఇచ్చారు",
    "No songs released yet": "ఇంకా పాటలు విడుదల కాలేదు",
    "When this temple releases its own devotional songs, suprabhatam or nadaswaram recordings, you can listen here, wherever you are.": "ఈ ఆలయం తన భక్తి గీతాలు, సుప్రభాతం లేదా నాదస్వర రికార్డింగ్‌లు విడుదల చేసినప్పుడు, మీరు ఎక్కడ ఉన్నా ఇక్కడ వినవచ్చు.",
    "Temple music": "ఆలయ సంగీతం",
    "Songs from {name}": "{name} పాటలు",
    "Play all": "అన్నీ ప్లే చేయి",
    "NEW": "కొత్తది",
    "This temple hasn’t listed prasadam for posting yet.": "పోస్టులో పంపే ప్రసాదాన్ని ఈ ఆలయం ఇంకా చేర్చలేదు.",
    "Ships worldwide": "ప్రపంచవ్యాప్తంగా పంపబడుతుంది",
    "India only": "భారతదేశంలో మాత్రమే",
    "Prasadam is posted after your Archanai.": "మీ అర్చన తర్వాత ప్రసాదం పోస్టులో పంపబడుతుంది.",
    "Book an Archanai": "అర్చన బుక్ చేయండి",
    "and write the prasadam you want in “A word for the priest”.": "తర్వాత “A word for the priest” లో మీకు కావలసిన ప్రసాదం రాయండి.",
    "LIVE NOW": "ప్రత్యక్ష ప్రసారం",
    "The temple is setting up the stream. Please stay on this page.": "ఆలయం ప్రసారాన్ని సిద్ధం చేస్తోంది. దయచేసి ఈ పేజీలోనే ఉండండి.",
    "Nothing live right now": "ప్రస్తుతం ప్రత్యక్ష ప్రసారం లేదు",
    "The next darshan is below. This page updates by itself.": "తదుపరి దర్శనం కింద ఉంది. ఈ పేజీ దానంతట అదే అప్‌డేట్ అవుతుంది.",
    "The temple hasn’t scheduled a live darshan yet.": "ఆలయం ఇంకా ప్రత్యక్ష దర్శనాన్ని షెడ్యూల్ చేయలేదు.",
    "Coming up (India time)": "రాబోయేవి (భారత కాలమానం)",
    "Watch again": "మళ్లీ చూడండి",
  },
  hi: {
    "This temple is not accepting online donations right now.": "यह मंदिर अभी ऑनलाइन दान स्वीकार नहीं कर रहा है।",
    "Could not load the payment window. Check your connection.": "भुगतान विंडो लोड नहीं हुई। अपना कनेक्शन जाँचें।",
    "What is it for?": "किसके लिए?",
    "Hundi": "हुंडी",
    "Annadanam": "अन्नदान",
    "Abhishekam": "अभिषेक",
    "Renovation": "जीर्णोद्धार",
    "Go seva": "गो सेवा",
    "Offering": "भेंट",
    "Amount": "राशि",
    "Other amount": "अन्य राशि",
    "Your name (for the temple’s records)": "आपका नाम (मंदिर के रिकॉर्ड के लिए)",
    "Prayer or message (optional)": "प्रार्थना या संदेश (वैकल्पिक)",
    "e.g. In memory of Thatha": "जैसे: दादाजी की स्मृति में",
    "Don’t show my name on the temple page": "मंदिर के पेज पर मेरा नाम न दिखाएँ",
    "Your offering": "आपकी भेंट",
    "Goes to {name}": "{name} को मिलेगा",
    "Koviloka fee ({pct}%)": "Koviloka शुल्क ({pct}%)",
    "Opening payment…": "भुगतान खुल रहा है…",
    "Give securely": "सुरक्षित रूप से दें",
    "Paid through Razorpay (UPI, cards, net banking). The temple’s share is sent to the temple’s own bank account.": "Razorpay से भुगतान (UPI, कार्ड, नेट बैंकिंग)। मंदिर का हिस्सा मंदिर के अपने बैंक खाते में भेजा जाता है।",
    "{n} devotee has given": "{n} भक्त ने दान दिया है",
    "{n} devotees have given": "{n} भक्तों ने दान दिया है",
    "No songs released yet": "अभी कोई गीत जारी नहीं हुआ",
    "When this temple releases its own devotional songs, suprabhatam or nadaswaram recordings, you can listen here, wherever you are.": "जब यह मंदिर अपने भक्ति गीत, सुप्रभातम या नादस्वरम की रिकॉर्डिंग जारी करेगा, तब आप कहीं से भी यहाँ सुन सकेंगे।",
    "Temple music": "मंदिर संगीत",
    "Songs from {name}": "{name} के गीत",
    "Play all": "सभी चलाएँ",
    "NEW": "नया",
    "This temple hasn’t listed prasadam for posting yet.": "इस मंदिर ने अभी डाक से भेजने के लिए प्रसाद नहीं जोड़ा है।",
    "Ships worldwide": "दुनिया भर में भेजा जाता है",
    "India only": "केवल भारत में",
    "Prasadam is posted after your Archanai.": "आपकी अर्चना के बाद प्रसाद डाक से भेजा जाता है।",
    "Book an Archanai": "अर्चना बुक करें",
    "and write the prasadam you want in “A word for the priest”.": "फिर “A word for the priest” में अपना मनचाहा प्रसाद लिखें।",
    "LIVE NOW": "अभी लाइव",
    "The temple is setting up the stream. Please stay on this page.": "मंदिर प्रसारण तैयार कर रहा है। कृपया इसी पेज पर रहें।",
    "Nothing live right now": "अभी कुछ लाइव नहीं है",
    "The next darshan is below. This page updates by itself.": "अगला दर्शन नीचे है। यह पेज अपने आप अपडेट होता है।",
    "The temple hasn’t scheduled a live darshan yet.": "मंदिर ने अभी लाइव दर्शन तय नहीं किया है।",
    "Coming up (India time)": "आने वाले (भारतीय समय)",
    "Watch again": "फिर से देखें",
  },
  kn: {
    "This temple is not accepting online donations right now.": "ಈ ದೇವಾಲಯವು ಸದ್ಯ ಆನ್‌ಲೈನ್ ದೇಣಿಗೆ ಸ್ವೀಕರಿಸುತ್ತಿಲ್ಲ.",
    "Could not load the payment window. Check your connection.": "ಪಾವತಿ ವಿಂಡೋ ತೆರೆಯಲಿಲ್ಲ. ನಿಮ್ಮ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ.",
    "What is it for?": "ಯಾವುದಕ್ಕಾಗಿ?",
    "Hundi": "ಹುಂಡಿ",
    "Annadanam": "ಅನ್ನದಾನ",
    "Abhishekam": "ಅಭಿಷೇಕ",
    "Renovation": "ಜೀರ್ಣೋದ್ಧಾರ",
    "Go seva": "ಗೋ ಸೇವೆ",
    "Offering": "ಕಾಣಿಕೆ",
    "Amount": "ಮೊತ್ತ",
    "Other amount": "ಬೇರೆ ಮೊತ್ತ",
    "Your name (for the temple’s records)": "ನಿಮ್ಮ ಹೆಸರು (ದೇವಾಲಯದ ದಾಖಲೆಗಾಗಿ)",
    "Prayer or message (optional)": "ಪ್ರಾರ್ಥನೆ ಅಥವಾ ಸಂದೇಶ (ಐಚ್ಛಿಕ)",
    "e.g. In memory of Thatha": "ಉದಾ. ತಾತನ ನೆನಪಿಗಾಗಿ",
    "Don’t show my name on the temple page": "ದೇವಾಲಯದ ಪುಟದಲ್ಲಿ ನನ್ನ ಹೆಸರು ತೋರಿಸಬೇಡಿ",
    "Your offering": "ನಿಮ್ಮ ಕಾಣಿಕೆ",
    "Goes to {name}": "{name} ಗೆ ಸೇರುವುದು",
    "Koviloka fee ({pct}%)": "Koviloka ಶುಲ್ಕ ({pct}%)",
    "Opening payment…": "ಪಾವತಿ ತೆರೆಯುತ್ತಿದೆ…",
    "Give securely": "ಸುರಕ್ಷಿತವಾಗಿ ನೀಡಿ",
    "Paid through Razorpay (UPI, cards, net banking). The temple’s share is sent to the temple’s own bank account.": "Razorpay ಮೂಲಕ ಪಾವತಿ (UPI, ಕಾರ್ಡ್, ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್). ದೇವಾಲಯದ ಪಾಲನ್ನು ಅದರ ಸ್ವಂತ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.",
    "{n} devotee has given": "{n} ಭಕ್ತರು ನೀಡಿದ್ದಾರೆ",
    "{n} devotees have given": "{n} ಭಕ್ತರು ನೀಡಿದ್ದಾರೆ",
    "No songs released yet": "ಇನ್ನೂ ಹಾಡುಗಳು ಬಿಡುಗಡೆಯಾಗಿಲ್ಲ",
    "When this temple releases its own devotional songs, suprabhatam or nadaswaram recordings, you can listen here, wherever you are.": "ಈ ದೇವಾಲಯವು ತನ್ನ ಭಕ್ತಿಗೀತೆಗಳು, ಸುಪ್ರಭಾತ ಅಥವಾ ನಾದಸ್ವರ ಧ್ವನಿಮುದ್ರಣಗಳನ್ನು ಬಿಡುಗಡೆ ಮಾಡಿದಾಗ, ನೀವು ಎಲ್ಲಿದ್ದರೂ ಇಲ್ಲಿ ಕೇಳಬಹುದು.",
    "Temple music": "ದೇವಾಲಯ ಸಂಗೀತ",
    "Songs from {name}": "{name} ಹಾಡುಗಳು",
    "Play all": "ಎಲ್ಲವನ್ನೂ ಪ್ಲೇ ಮಾಡಿ",
    "NEW": "ಹೊಸದು",
    "This temple hasn’t listed prasadam for posting yet.": "ಅಂಚೆಯಲ್ಲಿ ಕಳುಹಿಸುವ ಪ್ರಸಾದವನ್ನು ಈ ದೇವಾಲಯ ಇನ್ನೂ ಸೇರಿಸಿಲ್ಲ.",
    "Ships worldwide": "ವಿಶ್ವದಾದ್ಯಂತ ಕಳುಹಿಸಲಾಗುತ್ತದೆ",
    "India only": "ಭಾರತದೊಳಗೆ ಮಾತ್ರ",
    "Prasadam is posted after your Archanai.": "ನಿಮ್ಮ ಅರ್ಚನೆಯ ನಂತರ ಪ್ರಸಾದವನ್ನು ಅಂಚೆಯಲ್ಲಿ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.",
    "Book an Archanai": "ಅರ್ಚನೆ ಬುಕ್ ಮಾಡಿ",
    "and write the prasadam you want in “A word for the priest”.": "ನಂತರ “A word for the priest” ನಲ್ಲಿ ನಿಮಗೆ ಬೇಕಾದ ಪ್ರಸಾದ ಬರೆಯಿರಿ.",
    "LIVE NOW": "ನೇರ ಪ್ರಸಾರ",
    "The temple is setting up the stream. Please stay on this page.": "ದೇವಾಲಯ ಪ್ರಸಾರ ಸಿದ್ಧಪಡಿಸುತ್ತಿದೆ. ದಯವಿಟ್ಟು ಈ ಪುಟದಲ್ಲೇ ಇರಿ.",
    "Nothing live right now": "ಸದ್ಯ ನೇರ ಪ್ರಸಾರ ಇಲ್ಲ",
    "The next darshan is below. This page updates by itself.": "ಮುಂದಿನ ದರ್ಶನ ಕೆಳಗಿದೆ. ಈ ಪುಟ ತಾನಾಗಿಯೇ ನವೀಕರಿಸುತ್ತದೆ.",
    "The temple hasn’t scheduled a live darshan yet.": "ದೇವಾಲಯ ಇನ್ನೂ ನೇರ ದರ್ಶನ ನಿಗದಿಪಡಿಸಿಲ್ಲ.",
    "Coming up (India time)": "ಮುಂಬರುವವು (ಭಾರತೀಯ ಸಮಯ)",
    "Watch again": "ಮತ್ತೆ ನೋಡಿ",
  },
};

function useWords() {
  const { lang } = usePrefs();
  return {
    tx: (english: string) => WORDS[lang]?.[english] ?? english,
    locale: WORDS[lang] ? `${lang}-IN` : 'en-IN',
  };
}

const PURPOSES: [string, string, string, IconName][] = [
  ['HUNDI', 'Hundi', 'உண்டியல்', 'flame'],
  ['ANNADANAM', 'Annadanam', 'அன்னதானம்', 'users'],
  ['ABHISHEKAM', 'Abhishekam', 'அபிஷேகம்', 'star'],
  ['RENOVATION', 'Renovation', 'திருப்பணி', 'temple'],
  ['GO_SEVA', 'Go seva', 'கோ சேவை', 'paw'],
];
const AMOUNTS = [101, 251, 501, 1001, 2501, 5001];

export function DonatePanel({ temple }: { temple: any }) {
  const { tx } = useWords();
  const { user } = useAuth();
  const router = useRouter();
  const [amount, setAmount] = useState(501);
  const [custom, setCustom] = useState('');
  const [purpose, setPurpose] = useState('HUNDI');
  const [name, setName] = useState('');
  const [anon, setAnon] = useState(false);
  const [message, setMessage] = useState('');
  const [info, setInfo] = useState<{ count: number; kovilokaFeePct: number; recent: any[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (user?.fullName && !name) setName(user.fullName); }, [user, name]);
  useEffect(() => { api(`/temples/by-slug/${temple.slug}/donors`).then(setInfo).catch(() => undefined); }, [temple.slug]);

  if (temple.donationsEnabled === false) return <p className="card mt-6 text-charcoal-muted">{tx("This temple is not accepting online donations right now.")}</p>;

  const rupeesValue = custom ? Number(custom) : amount;
  const valid = Number.isFinite(rupeesValue) && rupeesValue >= 10 && rupeesValue <= 500000 && name.trim().length >= 2;
  const fee = info ? Math.floor(rupeesValue * 100 * info.kovilokaFeePct / 100) : 0;

  const give = async () => {
    setError(''); setBusy(true);
    try {
      const c = await api(`/temples/${temple.id}/donations`, {
        method: 'POST',
        body: JSON.stringify({ amountMinor: Math.round(rupeesValue * 100), purpose, donorName: name.trim(), anonymous: anon, message: message || undefined }),
      });
      if (c.provider === 'sandbox') { router.push(`/donations/${c.reference}`); return; }
      if (!(await loadRazorpay())) throw new Error(tx('Could not load the payment window. Check your connection.'));
      new window.Razorpay({
        key: c.keyId, order_id: c.orderId, amount: c.amount, currency: c.currency, name: 'Koviloka', description: c.description,
        prefill: { name: name.trim(), email: user?.email ?? undefined, contact: user?.phone ?? undefined }, theme: { color: '#C8102E' },
        handler: async (r: any) => {
          try { await api('/donations/verify', { method: 'POST', body: JSON.stringify({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }) }); } catch { /* receipt page re-checks */ }
          router.push(`/donations/${c.reference}`);
        },
        modal: { ondismiss: () => setBusy(false) },
      }).open();
    } catch (e: any) { setError(e.message); setBusy(false); }
  };

  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="card flex flex-col gap-6 !p-5 sm:!p-6">
        <div>
          <p className="label">{tx("What is it for?")}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {PURPOSES.map(([v, en, ta, ic]) => (
              <button key={v} type="button" onClick={() => setPurpose(v)} aria-pressed={purpose === v}
                className={`flex flex-col items-center gap-1 rounded-2xl px-2 py-3 text-center ring-1 transition ${purpose === v ? 'bg-maroon text-onaccent ring-maroon shadow-md' : 'bg-ivory ring-maroon/20 hover:ring-maroon'}`}>
                <Icon name={ic} size={22} />
                <b className="text-sm">{tx(en)}</b>
                {tx(en) !== ta && <span className="font-tamil text-[11px] opacity-80">{ta}</span>}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="label">{tx("Amount")}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {AMOUNTS.map((a) => (
              <button key={a} type="button" onClick={() => { setAmount(a); setCustom(''); }}
                className={`rounded-2xl py-3 font-display text-lg font-bold ring-1 transition ${!custom && amount === a ? 'bg-maroon text-onaccent ring-maroon shadow-md' : 'bg-ivory ring-maroon/20 hover:ring-maroon'}`}>₹{a.toLocaleString('en-IN')}</button>
            ))}
          </div>
          <label className="mt-2 flex h-12 items-center gap-2 rounded-xl border border-maroon/25 bg-ivory px-4 focus-within:border-maroon">
            <span className="font-bold text-charcoal-muted">₹</span>
            <input inputMode="numeric" value={custom} onChange={(e) => setCustom(e.target.value.replace(/[^\d]/g, ''))} placeholder={tx('Other amount')} className="min-w-0 flex-1 bg-transparent outline-none" />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="label">{tx("Your name (for the temple’s records)")}</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
          <label><span className="label">{tx("Prayer or message (optional)")}</span><input className="input" value={message} maxLength={300} onChange={(e) => setMessage(e.target.value)} placeholder={tx('e.g. In memory of Thatha')} /></label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-maroon" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> {tx('Don’t show my name on the temple page')}</label>
      </div>

      <aside className="card flex h-fit flex-col gap-4 lg:sticky lg:top-24">
        <b className="text-lg">{tx("Your offering")}</b>
        <div className="flex items-baseline justify-between"><span className="text-charcoal-muted">{tx(PURPOSES.find((p) => p[0] === purpose)?.[1] ?? 'Offering')}</span><b className="font-display text-3xl">₹{(rupeesValue || 0).toLocaleString('en-IN')}</b></div>
        {info && rupeesValue >= 10 && (
          <ul className="flex flex-col gap-1.5 rounded-2xl bg-ivory p-3 text-sm">
            <li className="flex justify-between"><span>{tx('Goes to {name}').replace('{name}', temple.name.split('(')[0].trim())}</span><b>{rupees(rupeesValue * 100 - fee)}</b></li>
            <li className="flex justify-between text-charcoal-muted"><span>{tx('Koviloka fee ({pct}%)').replace('{pct}', String(info.kovilokaFeePct))}</span><span>{rupees(fee)}</span></li>
          </ul>
        )}
        {error && <p className="error">{error}</p>}
        <button className="btn-primary w-full !py-3.5" disabled={!valid || busy} onClick={give}><Icon name="lock" size={18} /> {tx(busy ? 'Opening payment…' : 'Give securely')}</button>
        <p className="text-xs text-charcoal-muted">{tx("Paid through Razorpay (UPI, cards, net banking). The temple’s share is sent to the temple’s own bank account.")}</p>
        {info && info.count > 0 && (
          <div className="border-t border-maroon/15 pt-3">
            <p className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">{tx(info.count > 1 ? '{n} devotees have given' : '{n} devotee has given').replace('{n}', String(info.count))}</p>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {info.recent.slice(0, 5).map((r, i) => <li key={i} className="flex items-center gap-2"><Icon name="flame" size={14} className="text-maroon" /> {r.name} · {tx(PURPOSES.find((p) => p[0] === r.purpose)?.[1] ?? 'Offering')}</li>)}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}

export function MusicPanel({ temple }: { temple: any }) {
  const { tx } = useWords();
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const { current, playing, play } = usePlayer();
  useEffect(() => {
    api(`/temples/by-slug/${temple.slug}/tracks`).then((r: any[]) => setTracks(r.map((x) => ({ ...x, templeName: temple.name })))).catch(() => setTracks([]));
  }, [temple.slug, temple.name]);

  if (!tracks) return <div className="mt-6 h-40 animate-pulse rounded-3xl bg-surface" />;
  if (tracks.length === 0)
    return (
      <div className="card mt-6 flex flex-col items-center gap-2 py-10 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-maroon to-turmeric text-white"><Icon name="sunrise" size={26} /></span>
        <b className="text-lg">{tx("No songs released yet")}</b>
        <p className="max-w-md text-sm text-charcoal-muted">{tx("When this temple releases its own devotional songs, suprabhatam or nadaswaram recordings, you can listen here, wherever you are.")}</p>
      </div>
    );
  const isNew = (d: string) => Date.now() - new Date(d).getTime() < 14 * 86_400_000;
  return (
    <div className="mt-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-maroon to-maroon-light p-6 text-white">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-turmeric">{tx("Temple music")}</p>
        <h3 className="!text-white mt-1 text-2xl font-bold">{tx('Songs from {name}').replace('{name}', temple.name.split('(')[0].trim())}</h3>
        <button className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-bold text-maroon" onClick={() => play(tracks[0], tracks)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg> {tx('Play all')}
        </button>
      </div>
      <ol className="mt-3 flex flex-col">
        {tracks.map((t, i) => {
          const on = current?.id === t.id;
          return (
            <li key={t.id}>
              <button onClick={() => play(t, tracks)} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-surface ${on ? 'bg-maroon-soft' : ''}`}>
                <span className="w-6 text-center font-mono text-sm text-charcoal-muted">{on && playing ? '♪' : i + 1}</span>
                {t.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.coverUrl} alt="" className="h-11 w-11 rounded-xl object-cover" />
                ) : (
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-maroon to-turmeric text-white"><Icon name="sunrise" size={18} /></span>
                )}
                <span className="min-w-0 flex-1">
                  <b className={`block truncate ${on ? 'text-maroon' : ''}`}>{t.title}</b>
                  <span className="block truncate text-sm text-charcoal-muted">{[t.artist, t.deityName].filter(Boolean).join(' · ')}</span>
                </span>
                {isNew((t as any).releasedAt) && <span className="rounded-full bg-turmeric px-2 py-0.5 text-[11px] font-bold text-[#1A1A1A]">{tx("NEW")}</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function PrasadamPanel({ temple }: { temple: any }) {
  const { tx } = useWords();
  const [items, setItems] = useState<any[] | null>(null);
  useEffect(() => { api(`/temples/by-slug/${temple.slug}/prasadam`).then(setItems).catch(() => setItems([])); }, [temple.slug]);
  if (!items) return <div className="mt-6 h-40 animate-pulse rounded-3xl bg-surface" />;
  if (items.length === 0) return <p className="card mt-6 text-center text-charcoal-muted">{tx("This temple hasn’t listed prasadam for posting yet.")}</p>;
  const service = temple.services?.find((s: any) => s.prasadamAvailable) ?? temple.services?.[0];
  return (
    <div className="mt-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p, i) => (
          <article key={p.id} data-reveal style={{ '--d': `${i * 70}ms` } as any} className="lift card flex flex-col gap-2 !p-5">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-turmeric to-maroon text-white"><Icon name="flame" size={22} /></span>
            <b className="text-lg">{p.name}</b>
            {p.description && <p className="text-sm text-charcoal-muted">{p.description}</p>}
            <div className="mt-auto flex items-center justify-between pt-2">
              <b className="font-display text-xl text-maroon">{rupees(p.priceMinor)}</b>
              <span className="text-xs text-charcoal-muted">{tx(p.internationalAllowed ? 'Ships worldwide' : 'India only')}</span>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-4 flex items-center gap-2 rounded-2xl bg-maroon-soft p-4 text-sm text-maroon">
        <Icon name="note" size={18} /> {tx('Prasadam is posted after your Archanai.')}
        {service && <Link href={`/book/${temple.slug}/${service.id}`} className="font-bold underline">{tx("Book an Archanai")}</Link>} {' '}{tx('and write the prasadam you want in “A word for the priest”.')}
      </p>
    </div>
  );
}

export function LivePanel({ temple }: { temple: any }) {
  const { tx, locale } = useWords();
  const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => {
    const load = () => api(`/temples/by-slug/${temple.slug}/live`).then(setRows).catch(() => setRows([]));
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [temple.slug]);
  if (!rows) return <div className="mt-6 h-40 animate-pulse rounded-3xl bg-surface" />;
  const live = rows.find((r) => r.status === 'LIVE');
  const upcoming = rows.filter((r) => r.status === 'SCHEDULED');
  const past = rows.filter((r) => r.status === 'ENDED' && r.embedUrl);
  const fmt = (d: string) => new Date(d).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  return (
    <div className="mt-6 flex flex-col gap-5">
      {live ? (
        <div className="overflow-hidden rounded-3xl bg-black shadow-xl">
          <div className="flex items-center gap-2 bg-maroon px-4 py-2 text-sm font-bold text-white"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white" /> {tx('LIVE NOW')} · {live.title}</div>
          {live.embedUrl ? (
            <iframe src={live.embedUrl} title={live.title} className="aspect-video w-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          ) : <p className="p-6 text-white/80">{tx("The temple is setting up the stream. Please stay on this page.")}</p>}
        </div>
      ) : (
        <div className="card flex items-center gap-3 !p-5">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-maroon-soft text-maroon"><Icon name="sun" size={22} /></span>
          <div><b>{tx("Nothing live right now")}</b><p className="text-sm text-charcoal-muted">{tx(upcoming.length ? 'The next darshan is below. This page updates by itself.' : 'The temple hasn’t scheduled a live darshan yet.')}</p></div>
        </div>
      )}
      {upcoming.length > 0 && (
        <div>
          <p className="label">{tx("Coming up (India time)")}</p>
          <ul className="flex flex-col gap-2">
            {upcoming.map((s) => (
              <li key={s.id} className="card flex items-center gap-3 !p-4">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-turmeric/25 text-maroon"><Icon name="calendar" size={18} /></span>
                <div className="min-w-0 flex-1"><b className="block truncate">{s.title}</b><span className="text-sm text-charcoal-muted">{fmt(s.scheduledAt)}</span></div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {past.length > 0 && (
        <div>
          <p className="label">{tx("Watch again")}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {past.map((s) => (
              <div key={s.id} className="overflow-hidden rounded-2xl bg-surface ring-1 ring-maroon/10">
                <iframe src={s.embedUrl} title={s.title} className="aspect-video w-full" loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen />
                <p className="p-3 text-sm"><b>{s.title}</b> · {fmt(s.scheduledAt)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}