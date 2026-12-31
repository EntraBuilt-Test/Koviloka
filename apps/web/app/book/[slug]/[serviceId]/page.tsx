'use client';
import { usePrefs } from '@/lib/preferences';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, rupees } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';
import { Icon, KIND_ICON, KIND_LABEL, type IconName } from '@/lib/icons';
import { NAKSHATRAS, RASIS } from '@/lib/astro';
import { Select } from '@/components/select';

// Page words, keyed by the English text. Missing entries show English.
const WORDS: Record<string, Record<string, string>> = {
  ta: {
    "(optional)": "(விருப்பம்)",
    "Choose…": "தேர்ந்தெடுக்கவும்…",
    "Not sure / skip": "தெரியவில்லை / தவிர்",
    "e.g. Lakshmi": "எ.கா. லட்சுமி",
    "e.g. Bruno": "எ.கா. Bruno",
    "e.g. TN 07 AB 1234": "எ.கா. TN 07 AB 1234",
    "e.g. Sri Murugan Stores": "எ.கா. ஸ்ரீ முருகன் ஸ்டோர்ஸ்",
    "Door no, street, town": "கதவு எண், தெரு, ஊர்",
    "e.g. Kashyapa": "எ.கா. காஸ்யப",
    "Name": "பெயர்",
    "Person": "நபர்",
    "Pet": "செல்லப்பிராணி",
    "Vehicle": "வாகனம்",
    "Property": "சொத்து",
    "Business": "தொழில்",
    "Morning": "காலை",
    "Afternoon": "மதியம்",
    "Evening": "மாலை",
    "Step {n}": "படி {n}",
    "Fill in the name details": "பெயர் விவரங்களை நிரப்பவும்",
    "Pick a time": "நேரத்தைத் தேர்ந்தெடுக்கவும்",
    "Holding your seat…": "உங்கள் இடம் ஒதுக்கப்படுகிறது…",
    "Hold my seat & pay": "இடத்தை ஒதுக்கி பணம் செலுத்து",
    "Hold & pay": "பணம் செலுத்து",
    "{price} per name": "ஒரு பெயருக்கு {price}",
    "about {m} min": "சுமார் {m} நிமிடம்",
    "Prasadam available": "பிரசாதம் உண்டு",
    "Who is this prayer for?": "இந்தப் பிரார்த்தனை யாருக்காக?",
    "Up to {max} names in one booking · {price} each": "ஒரு முன்பதிவில் {max} பெயர்கள் வரை · தலா {price}",
    "Your saved family": "சேமித்த குடும்பத்தினர்",
    "Name {n}": "பெயர் {n}",
    "Remove this name": "இந்தப் பெயரை நீக்கு",
    "Add another name": "மேலும் ஒரு பெயர் சேர்",
    "Tip: save your family once in": "குறிப்பு: உங்கள் குடும்பத்தை ஒருமுறை சேமிக்கவும்:",
    "My profiles": "எனது விவரங்கள்",
    "and pick them here with one tap.": "பிறகு இங்கே ஒரே தட்டில் தேர்ந்தெடுக்கலாம்.",
    "Pick a date and time": "தேதியும் நேரமும் தேர்ந்தெடுக்கவும்",
    "Times are temple time (IST)": "நேரங்கள் கோயில் நேரப்படி (IST)",
    "The temple hasn’t opened any dates yet. Please check back soon.": "கோயில் இன்னும் தேதிகளைத் திறக்கவில்லை. விரைவில் மீண்டும் பாருங்கள்.",
    "Today": "இன்று",
    "Tomorrow": "நாளை",
    "Full": "நிரம்பியது",
    "Only {n} left": "{n} மட்டுமே உள்ளன",
    "{n} seats open": "{n} இடங்கள் உள்ளன",
    "A word for the priest": "அர்ச்சகருக்கு ஒரு செய்தி",
    "Optional: an occasion or prayer intention": "விருப்பம்: விசேஷம் அல்லது வேண்டுதல்",
    "e.g. Amma’s 60th birthday, for good health": "எ.கா. அம்மாவின் 60வது பிறந்தநாள், நல்ல ஆரோக்கியத்திற்காக",
    "Your booking": "உங்கள் முன்பதிவு",
    "No names yet": "இன்னும் பெயர்கள் இல்லை",
    "No time picked yet": "இன்னும் நேரம் தேர்ந்தெடுக்கவில்லை",
    "Service fee": "சேவைக் கட்டணம்",
    "shown before you pay": "பணம் செலுத்தும் முன் காட்டப்படும்",
    "Total": "மொத்தம்",
    "Seat held for 15 minutes while you pay": "பணம் செலுத்த 15 நிமிடம் இடம் ஒதுக்கப்படும்",
    "Full refund if the temple can’t perform it": "கோயிலால் நடத்த முடியாவிட்டால் முழுப் பணம் திரும்ப",
    "Performed by the temple’s own priest": "கோயில் அர்ச்சகரே நடத்துவார்",
  },
  te: {
    "(optional)": "(ఐచ్ఛికం)",
    "Choose…": "ఎంచుకోండి…",
    "Not sure / skip": "తెలియదు / వదిలేయండి",
    "e.g. Lakshmi": "ఉదా. లక్ష్మి",
    "e.g. Bruno": "ఉదా. Bruno",
    "e.g. TN 07 AB 1234": "ఉదా. TN 07 AB 1234",
    "e.g. Sri Murugan Stores": "ఉదా. శ్రీ మురుగన్ స్టోర్స్",
    "Door no, street, town": "ఇంటి నంబర్, వీధి, ఊరు",
    "e.g. Kashyapa": "ఉదా. కాశ్యప",
    "Name": "పేరు",
    "Person": "వ్యక్తి",
    "Pet": "పెంపుడు జంతువు",
    "Vehicle": "వాహనం",
    "Property": "ఆస్తి",
    "Business": "వ్యాపారం",
    "Morning": "ఉదయం",
    "Afternoon": "మధ్యాహ్నం",
    "Evening": "సాయంత్రం",
    "Step {n}": "దశ {n}",
    "Fill in the name details": "పేరు వివరాలు నింపండి",
    "Pick a time": "సమయం ఎంచుకోండి",
    "Holding your seat…": "మీ స్థానం కేటాయిస్తున్నాం…",
    "Hold my seat & pay": "స్థానం కేటాయించి చెల్లించండి",
    "Hold & pay": "చెల్లించండి",
    "{price} per name": "ఒక పేరుకు {price}",
    "about {m} min": "సుమారు {m} నిమిషాలు",
    "Prasadam available": "ప్రసాదం లభిస్తుంది",
    "Who is this prayer for?": "ఈ ప్రార్థన ఎవరి కోసం?",
    "Up to {max} names in one booking · {price} each": "ఒక బుకింగ్‌లో {max} పేర్ల వరకు · ఒక్కొక్కటి {price}",
    "Your saved family": "మీరు భద్రపరచిన కుటుంబం",
    "Name {n}": "పేరు {n}",
    "Remove this name": "ఈ పేరు తొలగించండి",
    "Add another name": "మరో పేరు చేర్చండి",
    "Tip: save your family once in": "సూచన: మీ కుటుంబాన్ని ఒకసారి భద్రపరచండి:",
    "My profiles": "నా ప్రొఫైల్‌లు",
    "and pick them here with one tap.": "తర్వాత ఇక్కడ ఒక్క ట్యాప్‌తో ఎంచుకోవచ్చు.",
    "Pick a date and time": "తేదీ, సమయం ఎంచుకోండి",
    "Times are temple time (IST)": "సమయాలు ఆలయ కాలమానం (IST)",
    "The temple hasn’t opened any dates yet. Please check back soon.": "ఆలయం ఇంకా తేదీలు తెరవలేదు. త్వరలో మళ్లీ చూడండి.",
    "Today": "ఈరోజు",
    "Tomorrow": "రేపు",
    "Full": "నిండింది",
    "Only {n} left": "{n} మాత్రమే ఉన్నాయి",
    "{n} seats open": "{n} స్థానాలు ఖాళీ",
    "A word for the priest": "అర్చకునికి ఒక మాట",
    "Optional: an occasion or prayer intention": "ఐచ్ఛికం: సందర్భం లేదా కోరిక",
    "e.g. Amma’s 60th birthday, for good health": "ఉదా. అమ్మ 60వ పుట్టినరోజు, మంచి ఆరోగ్యం కోసం",
    "Your booking": "మీ బుకింగ్",
    "No names yet": "ఇంకా పేర్లు లేవు",
    "No time picked yet": "ఇంకా సమయం ఎంచుకోలేదు",
    "Service fee": "సేవా రుసుము",
    "shown before you pay": "చెల్లించే ముందు చూపబడుతుంది",
    "Total": "మొత్తం",
    "Seat held for 15 minutes while you pay": "చెల్లించే వరకు 15 నిమిషాలు స్థానం ఉంచబడుతుంది",
    "Full refund if the temple can’t perform it": "ఆలయం నిర్వహించలేకపోతే పూర్తి డబ్బు వాపసు",
    "Performed by the temple’s own priest": "ఆలయ అర్చకులే నిర్వహిస్తారు",
  },
  hi: {
    "(optional)": "(वैकल्पिक)",
    "Choose…": "चुनें…",
    "Not sure / skip": "पता नहीं / छोड़ें",
    "e.g. Lakshmi": "जैसे: लक्ष्मी",
    "e.g. Bruno": "जैसे: Bruno",
    "e.g. TN 07 AB 1234": "जैसे: TN 07 AB 1234",
    "e.g. Sri Murugan Stores": "जैसे: श्री मुरुगन स्टोर्स",
    "Door no, street, town": "मकान नंबर, गली, शहर",
    "e.g. Kashyapa": "जैसे: कश्यप",
    "Name": "नाम",
    "Person": "व्यक्ति",
    "Pet": "पालतू जानवर",
    "Vehicle": "वाहन",
    "Property": "संपत्ति",
    "Business": "व्यापार",
    "Morning": "सुबह",
    "Afternoon": "दोपहर",
    "Evening": "शाम",
    "Step {n}": "चरण {n}",
    "Fill in the name details": "नाम का विवरण भरें",
    "Pick a time": "समय चुनें",
    "Holding your seat…": "आपकी जगह रोकी जा रही है…",
    "Hold my seat & pay": "जगह रोकें और भुगतान करें",
    "Hold & pay": "भुगतान करें",
    "{price} per name": "{price} प्रति नाम",
    "about {m} min": "लगभग {m} मिनट",
    "Prasadam available": "प्रसाद उपलब्ध",
    "Who is this prayer for?": "यह प्रार्थना किसके लिए है?",
    "Up to {max} names in one booking · {price} each": "एक बुकिंग में {max} नाम तक · प्रत्येक {price}",
    "Your saved family": "आपका सहेजा हुआ परिवार",
    "Name {n}": "नाम {n}",
    "Remove this name": "यह नाम हटाएँ",
    "Add another name": "एक और नाम जोड़ें",
    "Tip: save your family once in": "सुझाव: अपने परिवार को एक बार यहाँ सहेजें:",
    "My profiles": "प्रोफ़ाइल",
    "and pick them here with one tap.": "फिर यहाँ एक टैप में चुनें।",
    "Pick a date and time": "तारीख और समय चुनें",
    "Times are temple time (IST)": "समय मंदिर के अनुसार (IST)",
    "The temple hasn’t opened any dates yet. Please check back soon.": "मंदिर ने अभी कोई तारीख नहीं खोली है। जल्द दोबारा देखें।",
    "Today": "आज",
    "Tomorrow": "कल",
    "Full": "भर गया",
    "Only {n} left": "केवल {n} बची",
    "{n} seats open": "{n} सीटें खाली",
    "A word for the priest": "पुजारी के लिए संदेश",
    "Optional: an occasion or prayer intention": "वैकल्पिक: कोई अवसर या मनोकामना",
    "e.g. Amma’s 60th birthday, for good health": "जैसे: अम्मा का 60वाँ जन्मदिन, अच्छे स्वास्थ्य के लिए",
    "Your booking": "आपकी बुकिंग",
    "No names yet": "अभी कोई नाम नहीं",
    "No time picked yet": "अभी समय नहीं चुना",
    "Service fee": "सेवा शुल्क",
    "shown before you pay": "भुगतान से पहले दिखेगा",
    "Total": "कुल",
    "Seat held for 15 minutes while you pay": "भुगतान के लिए 15 मिनट तक जगह रुकी रहेगी",
    "Full refund if the temple can’t perform it": "मंदिर पूजा न कर सके तो पूरा पैसा वापस",
    "Performed by the temple’s own priest": "मंदिर के अपने पुजारी द्वारा",
  },
  kn: {
    "(optional)": "(ಐಚ್ಛಿಕ)",
    "Choose…": "ಆಯ್ಕೆಮಾಡಿ…",
    "Not sure / skip": "ಗೊತ್ತಿಲ್ಲ / ಬಿಟ್ಟುಬಿಡಿ",
    "e.g. Lakshmi": "ಉದಾ. ಲಕ್ಷ್ಮಿ",
    "e.g. Bruno": "ಉದಾ. Bruno",
    "e.g. TN 07 AB 1234": "ಉದಾ. TN 07 AB 1234",
    "e.g. Sri Murugan Stores": "ಉದಾ. ಶ್ರೀ ಮುರುಗನ್ ಸ್ಟೋರ್ಸ್",
    "Door no, street, town": "ಮನೆ ಸಂಖ್ಯೆ, ಬೀದಿ, ಊರು",
    "e.g. Kashyapa": "ಉದಾ. ಕಾಶ್ಯಪ",
    "Name": "ಹೆಸರು",
    "Person": "ವ್ಯಕ್ತಿ",
    "Pet": "ಸಾಕುಪ್ರಾಣಿ",
    "Vehicle": "ವಾಹನ",
    "Property": "ಆಸ್ತಿ",
    "Business": "ವ್ಯಾಪಾರ",
    "Morning": "ಬೆಳಿಗ್ಗೆ",
    "Afternoon": "ಮಧ್ಯಾಹ್ನ",
    "Evening": "ಸಂಜೆ",
    "Step {n}": "ಹಂತ {n}",
    "Fill in the name details": "ಹೆಸರಿನ ವಿವರ ತುಂಬಿ",
    "Pick a time": "ಸಮಯ ಆಯ್ಕೆಮಾಡಿ",
    "Holding your seat…": "ನಿಮ್ಮ ಸ್ಥಾನ ಕಾಯ್ದಿರಿಸಲಾಗುತ್ತಿದೆ…",
    "Hold my seat & pay": "ಸ್ಥಾನ ಕಾಯ್ದಿರಿಸಿ ಪಾವತಿಸಿ",
    "Hold & pay": "ಪಾವತಿಸಿ",
    "{price} per name": "ಒಂದು ಹೆಸರಿಗೆ {price}",
    "about {m} min": "ಸುಮಾರು {m} ನಿಮಿಷ",
    "Prasadam available": "ಪ್ರಸಾದ ಲಭ್ಯ",
    "Who is this prayer for?": "ಈ ಪ್ರಾರ್ಥನೆ ಯಾರಿಗಾಗಿ?",
    "Up to {max} names in one booking · {price} each": "ಒಂದು ಬುಕಿಂಗ್‌ನಲ್ಲಿ {max} ಹೆಸರುಗಳವರೆಗೆ · ತಲಾ {price}",
    "Your saved family": "ನೀವು ಉಳಿಸಿದ ಕುಟುಂಬ",
    "Name {n}": "ಹೆಸರು {n}",
    "Remove this name": "ಈ ಹೆಸರು ತೆಗೆಯಿರಿ",
    "Add another name": "ಇನ್ನೊಂದು ಹೆಸರು ಸೇರಿಸಿ",
    "Tip: save your family once in": "ಸಲಹೆ: ನಿಮ್ಮ ಕುಟುಂಬವನ್ನು ಒಮ್ಮೆ ಇಲ್ಲಿ ಉಳಿಸಿ:",
    "My profiles": "ನನ್ನ ಪ್ರೊಫೈಲ್‌ಗಳು",
    "and pick them here with one tap.": "ನಂತರ ಇಲ್ಲಿ ಒಂದೇ ಟ್ಯಾಪ್‌ನಲ್ಲಿ ಆಯ್ಕೆಮಾಡಿ.",
    "Pick a date and time": "ದಿನಾಂಕ ಮತ್ತು ಸಮಯ ಆಯ್ಕೆಮಾಡಿ",
    "Times are temple time (IST)": "ಸಮಯ ದೇವಾಲಯದ ಕಾಲಮಾನ (IST)",
    "The temple hasn’t opened any dates yet. Please check back soon.": "ದೇವಾಲಯ ಇನ್ನೂ ದಿನಾಂಕ ತೆರೆದಿಲ್ಲ. ಶೀಘ್ರದಲ್ಲಿ ಮತ್ತೆ ನೋಡಿ.",
    "Today": "ಇಂದು",
    "Tomorrow": "ನಾಳೆ",
    "Full": "ಭರ್ತಿ",
    "Only {n} left": "{n} ಮಾತ್ರ ಉಳಿದಿವೆ",
    "{n} seats open": "{n} ಸ್ಥಾನ ಖಾಲಿ",
    "A word for the priest": "ಅರ್ಚಕರಿಗೆ ಒಂದು ಮಾತು",
    "Optional: an occasion or prayer intention": "ಐಚ್ಛಿಕ: ಸಂದರ್ಭ ಅಥವಾ ಕೋರಿಕೆ",
    "e.g. Amma’s 60th birthday, for good health": "ಉದಾ. ಅಮ್ಮನ 60ನೇ ಹುಟ್ಟುಹಬ್ಬ, ಉತ್ತಮ ಆರೋಗ್ಯಕ್ಕಾಗಿ",
    "Your booking": "ನಿಮ್ಮ ಬುಕಿಂಗ್",
    "No names yet": "ಇನ್ನೂ ಹೆಸರಿಲ್ಲ",
    "No time picked yet": "ಇನ್ನೂ ಸಮಯ ಆಯ್ಕೆಯಾಗಿಲ್ಲ",
    "Service fee": "ಸೇವಾ ಶುಲ್ಕ",
    "shown before you pay": "ಪಾವತಿಗೆ ಮುನ್ನ ತೋರಿಸಲಾಗುತ್ತದೆ",
    "Total": "ಒಟ್ಟು",
    "Seat held for 15 minutes while you pay": "ಪಾವತಿಗೆ 15 ನಿಮಿಷ ಸ್ಥಾನ ಕಾಯ್ದಿರಿಸಲಾಗುತ್ತದೆ",
    "Full refund if the temple can’t perform it": "ದೇವಾಲಯ ನಡೆಸಲಾಗದಿದ್ದರೆ ಪೂರ್ಣ ಹಣ ವಾಪಸ್",
    "Performed by the temple’s own priest": "ದೇವಾಲಯದ ಅರ್ಚಕರೇ ನೆರವೇರಿಸುತ್ತಾರೆ",
  },
};
function useWords() {
  const { lang } = usePrefs();
  return {
    tx: (english: string) => WORDS[lang]?.[english] ?? english,
    locale: WORDS[lang] ? `${lang}-IN` : 'en-IN',
  };
}

type Item = { key: string; profileId?: string; kind: string; label: string; details: Record<string, string> };

// What we can fill in automatically from a saved profile
const fromProfile = (p: any): Record<string, string> => ({
  FULL_NAME: p.displayName ?? '',
  ...(p.kind === 'PET' ? { PET_NAME: p.displayName } : {}),
  ...(p.kind === 'BUSINESS' ? { BUSINESS_NAME: p.displayName } : {}),
  ...(p.nakshatra ? { NAKSHATRA: p.nakshatra } : {}),
  ...(p.rasi ? { RASI: p.rasi } : {}),
  ...(p.gotra ? { GOTRA: p.gotra } : {}),
  ...(p.attributes?.registrationNo ? { VEHICLE_REGISTRATION: p.attributes.registrationNo } : {}),
  ...(p.attributes?.location ? { PROPERTY_ADDRESS: p.attributes.location } : {}),
});

const PLACEHOLDER: Record<string, string> = {
  FULL_NAME: 'e.g. Lakshmi', PET_NAME: 'e.g. Bruno', VEHICLE_REGISTRATION: 'e.g. TN 07 AB 1234',
  BUSINESS_NAME: 'e.g. Sri Murugan Stores', PROPERTY_ADDRESS: 'Door no, street, town', GOTRA: 'e.g. Kashyapa',
};

const time12 = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const partOfDay = (hhmm: string): [string, IconName] => {
  const h = Number(hhmm.slice(0, 2));
  return h < 12 ? ['Morning', 'sunrise'] : h < 16 ? ['Afternoon', 'sun'] : ['Evening', 'moon'];
};
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function Step({ n, icon, title, hint, done, children }: { n: number; icon: IconName; title: string; hint?: string; done?: boolean; children: ReactNode }) {
  const { tx } = useWords();
  return (
    <section className="card !p-5 sm:!p-6">
      <div className="flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${done ? 'bg-maroon text-onaccent' : 'bg-maroon-soft text-maroon'}`}>
          {done ? <Icon name="check" size={20} strokeWidth={2.4} /> : <Icon name={icon} size={20} />}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-maroon">{tx('Step {n}').replace('{n}', String(n))}</p>
          <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-charcoal-muted">{hint}</p>}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Field({ r, value, onChange }: { r: any; value: string; onChange: (v: string) => void }) {
  const { tx } = useWords();
  const label = <span className="label">{tx(r.label)}{r.isRequired ? <span className="text-maroon"> *</span> : <span className="font-normal"> {tx('(optional)')}</span>}</span>;
  const list = r.field === 'NAKSHATRA' ? NAKSHATRAS : r.field === 'RASI' ? RASIS : null;
  if (list)
    return (
      <div className="block">
        {label}
        <Select value={value} onChange={onChange} searchable placeholder={tx(r.isRequired ? 'Choose…' : 'Not sure / skip')}
          options={[...(r.isRequired ? [] : [{ value: '', label: tx('Not sure / skip') }]), ...list.map(([en, ta]) => ({ value: en, label: en, hint: ta }))]} />
      </div>
    );
  return (
    <label className="block">
      {label}
      <input className="input !bg-surface" value={value} onChange={(e) => onChange(e.target.value)}
        type={r.field === 'DATE_OF_BIRTH' ? 'date' : 'text'} placeholder={tx(PLACEHOLDER[r.field] ?? '')}
        autoComplete={r.field === 'FULL_NAME' ? 'name' : 'off'} />
    </label>
  );
}

function Book({ slug, serviceId }: { slug: string; serviceId: string }) {
  const { tx, locale } = useWords();
  const router = useRouter();
  const [temple, setTemple] = useState<any>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [date, setDate] = useState('');
  const [slotId, setSlotId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [idem] = useState(() => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).replace(/-/g, ''));

  useEffect(() => {
    api(`/temples/${slug}`).then(setTemple).catch((e) => setError(e.message));
    api('/me/profiles').then(setProfiles).catch(() => setProfiles([]));
    api(`/services/${serviceId}/slots?from=${ymd(new Date())}`).then(setSlots).catch((e) => setError(e.message));
  }, [slug, serviceId]);

  const [percentOff, setPercentOff] = useState(0);
  useEffect(() => { api(`/services/${serviceId}/discount`).then((r) => setPercentOff(r.percentOff)).catch(() => setPercentOff(0)); }, [serviceId]);
  const listed = temple?.services?.find((s: any) => s.id === serviceId);
  // Shown price only; the server calculates the amount charged. Same rounding as the API.
  const service = useMemo(() => listed && {
    ...listed,
    priceMinor: percentOff ? Math.max(Math.round((listed.priceMinor * (100 - percentOff)) / 100), Math.min(listed.priceMinor, 100)) : listed.priceMinor,
  }, [listed, percentOff]);
  const allowed: string[] = service?.allowedEntityKinds ?? [];
  const usable = profiles.filter((p) => allowed.includes(p.kind));
  const dates = useMemo(() => Array.from(new Set(slots.map((s) => s.date))), [slots]);
  const daySlots = slots.filter((s) => s.date === date);
  const reqsFor = (kind: string) => {
    const r = (service?.requirements ?? []).filter((x: any) => x.appliesTo.includes(kind));
    return r.length ? r : [{ field: 'FULL_NAME', label: 'Name', isRequired: true }];
  };

  // Open with one empty name card and the first open date, so nothing looks empty.
  useEffect(() => {
    if (service && items.length === 0) setItems([{ key: 't0', kind: allowed[0] ?? 'PERSON', label: '', details: {} }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service]);
  useEffect(() => { if (!date && dates.length) setDate(dates[0]); }, [dates, date]);

  const max = service?.maxProfilesPerBooking ?? 5;
  const toggleProfile = (p: any) => {
    setItems((cur) => {
      if (cur.some((i) => i.profileId === p.id)) return cur.filter((i) => i.profileId !== p.id);
      const kept = cur.filter((i) => i.profileId || Object.values(i.details).some(Boolean)); // drop the untouched empty card
      return kept.length >= max ? kept : [...kept, { key: p.id, profileId: p.id, kind: p.kind, label: p.displayName, details: fromProfile(p) }];
    });
  };
  const addTyped = () => setItems((cur) => (cur.length >= max ? cur : [...cur, { key: `t${Date.now()}`, kind: allowed[0] ?? 'PERSON', label: '', details: {} }]));
  const setDetail = (key: string, field: string, value: string) =>
    setItems((cur) => cur.map((i) => (i.key === key ? { ...i, details: { ...i.details, [field]: value } } : i)));

  const missing = items.flatMap((i) => reqsFor(i.kind).filter((r: any) => r.isRequired && !(i.details[r.field] ?? '').trim()));
  const whoDone = items.length > 0 && missing.length === 0;
  const slot = slots.find((s) => s.id === slotId);

  const submit = async () => {
    setError(''); setBusy(true);
    try {
      const b = await api('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          serviceId, slotId, idempotencyKey: idem, specialNotes: notes || undefined,
          items: items.map((i) => ({ profileId: i.profileId, kind: i.profileId ? undefined : i.kind, details: i.details })),
        }),
      });
      router.push(`/bookings/${b.reference}`);
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  if (error && !temple) return <p className="card mx-auto mt-10 max-w-lg text-center">{error}</p>;
  if (!temple || !service)
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        {[0, 1, 2].map((n) => <div key={n} className="mb-5 h-40 animate-pulse rounded-3xl bg-surface" />)}
      </div>
    );

  const count = Math.max(items.length, 1);
  const total = service.priceMinor * count;
  const ready = whoDone && !!slotId;
  const cta = tx(!whoDone ? 'Fill in the name details' : !slotId ? 'Pick a time' : busy ? 'Holding your seat…' : 'Hold my seat & pay');
  const today = ymd(new Date());
  const tomorrow = ymd(new Date(Date.now() + 86400000));
  const groups = daySlots.reduce<Record<string, any[]>>((g, s) => { (g[partOfDay(s.startTime)[0]] ??= []).push(s); return g; }, {});

  return (
    <div className="mx-auto max-w-5xl px-4 pb-32 pt-6 sm:px-8 lg:pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <Link href={`/temples/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-maroon">
            <Icon name="temple" size={16} /> {temple.name}
          </Link>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{service.name}</h1>
          <div className="mt-2 flex flex-wrap gap-2 text-sm">
            <span className="chip inline-flex items-center gap-1"><Icon name="flame" size={14} /> {tx('{price} per name').replace('{price}', rupees(service.priceMinor))}</span>
            {percentOff > 0 && <span className="chip"><s>{rupees(listed.priceMinor)}</s> · {percentOff}% off</span>}
            <span className="chip inline-flex items-center gap-1"><Icon name="clock" size={14} /> {tx('about {m} min').replace('{m}', String(service.durationMinutes))}</span>
            {service.prasadamAvailable && <span className="chip">{tx("Prasadam available")}</span>}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          {/* 1. Who */}
          <Step n={1} icon="users" title={tx('Who is this prayer for?')} done={whoDone}
            hint={tx('Up to {max} names in one booking · {price} each').replace('{max}', String(max)).replace('{price}', rupees(service.priceMinor))}>
            {usable.length > 0 && (
              <>
                <p className="label">{tx("Your saved family")}</p>
                <div className="mb-4 flex flex-wrap gap-2">
                  {usable.map((p) => {
                    const on = items.some((i) => i.profileId === p.id);
                    return (
                      <button key={p.id} type="button" onClick={() => toggleProfile(p)} aria-pressed={on}
                        className={`inline-flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm ring-1 transition ${on ? 'bg-maroon text-onaccent ring-maroon' : 'bg-surface ring-maroon/25 hover:ring-maroon'}`}>
                        <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${on ? 'bg-white/20' : 'bg-maroon-soft text-maroon'}`}>
                          {on ? <Icon name="check" size={14} strokeWidth={2.6} /> : p.displayName.slice(0, 1).toUpperCase()}
                        </span>
                        {p.displayName}{p.relationship ? <span className="opacity-70">· {p.relationship}</span> : null}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <div className="flex flex-col gap-3">
              {items.map((i, n) => (
                <div key={i.key} className="rounded-2xl border border-maroon/15 bg-ivory p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <b className="inline-flex min-w-0 items-center gap-2">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-maroon-soft text-maroon"><Icon name={KIND_ICON[i.kind] ?? 'user'} size={15} /></span>
                      <span className="truncate">{i.profileId ? i.label : tx('Name {n}').replace('{n}', String(n + 1))}</span>
                    </b>
                    {items.length > 1 || i.profileId ? (
                      <button type="button" aria-label={tx('Remove this name')} onClick={() => setItems((c) => c.filter((x) => x.key !== i.key))}
                        className="grid h-8 w-8 place-items-center rounded-full text-charcoal-muted hover:bg-maroon-soft hover:text-maroon">
                        <Icon name="x" size={16} />
                      </button>
                    ) : null}
                  </div>
                  {!i.profileId && allowed.length > 1 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {allowed.map((k) => (
                        <button key={k} type="button" onClick={() => setItems((c) => c.map((x) => (x.key === i.key ? { ...x, kind: k } : x)))}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ring-1 ${i.kind === k ? 'bg-maroon text-onaccent ring-maroon' : 'ring-maroon/25'}`}>
                          <Icon name={KIND_ICON[k] ?? 'star'} size={15} /> {tx(KIND_LABEL[k] ?? k)}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {reqsFor(i.kind).map((r: any) => (
                      <Field key={r.field + r.label} r={r} value={i.details[r.field] ?? ''} onChange={(v) => setDetail(i.key, r.field, v)} />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {items.length < max && (
              <button type="button" onClick={addTyped}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-maroon/30 py-3 font-medium text-maroon hover:bg-maroon-soft">
                <Icon name="plus" size={18} /> {tx('Add another name')}
              </button>
            )}
            {usable.length === 0 && (
              <p className="mt-3 text-sm text-charcoal-muted">
                {tx('Tip: save your family once in')} <Link href="/account" className="text-maroon underline">{tx('My profiles')}</Link> {tx('and pick them here with one tap.')}
              </p>
            )}
          </Step>

          {/* 2. When */}
          <Step n={2} icon="calendar" title={tx('Pick a date and time')} done={!!slotId} hint={tx('Times are temple time (IST)')}>
            {dates.length === 0 ? (
              <p className="rounded-2xl bg-ivory p-4 text-charcoal-muted">{tx("The temple hasn’t opened any dates yet. Please check back soon.")}</p>
            ) : (
              <>
                <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {dates.map((d) => {
                    const dt = new Date(`${d}T00:00:00`);
                    const on = date === d;
                    const tag = d === today ? tx('Today') : d === tomorrow ? tx('Tomorrow') : dt.toLocaleDateString(locale, { weekday: 'short' });
                    return (
                      <button key={d} type="button" onClick={() => { setDate(d); setSlotId(''); }} aria-pressed={on}
                        className={`w-[74px] shrink-0 snap-start rounded-2xl py-2.5 text-center ring-1 transition ${on ? 'bg-maroon text-onaccent ring-maroon shadow-md' : 'bg-surface ring-maroon/20 hover:ring-maroon'}`}>
                        <span className="block text-[11px] font-medium">{tag}</span>
                        <b className="block font-display text-2xl leading-tight">{dt.getDate()}</b>
                        <span className="block text-[11px]">{dt.toLocaleDateString(locale, { month: 'short' })}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-col gap-4">
                  {Object.entries(groups).map(([part, list]) => (
                    <div key={part}>
                      <p className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-charcoal-muted">
                        <Icon name={partOfDay(list[0].startTime)[1]} size={16} /> {tx(part)}
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {list.map((s) => {
                          const on = slotId === s.id;
                          const full = s.seatsLeft <= 0;
                          return (
                            <button key={s.id} type="button" disabled={full} onClick={() => setSlotId(s.id)} aria-pressed={on}
                              className={`rounded-2xl px-3 py-3 text-left ring-1 transition disabled:opacity-40 ${on ? 'bg-maroon text-onaccent ring-maroon shadow-md' : 'bg-surface ring-maroon/20 hover:ring-maroon'}`}>
                              <b className="block text-lg">{time12(s.startTime)}</b>
                              <span className={`text-xs ${on ? 'opacity-90' : s.seatsLeft <= 3 ? 'font-bold text-maroon' : 'text-charcoal-muted'}`}>
                                {full ? tx('Full') : tx(s.seatsLeft <= 3 ? 'Only {n} left' : '{n} seats open').replace('{n}', String(s.seatsLeft))}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Step>

          {/* 3. Note */}
          <Step n={3} icon="note" title={tx('A word for the priest')} hint={tx('Optional: an occasion or prayer intention')}>
            <textarea className="input min-h-24" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder={tx('e.g. Amma’s 60th birthday, for good health')} />
            <p className="mt-1 text-right text-xs text-charcoal-muted">{notes.length}/500</p>
          </Step>
        </div>

        {/* Summary (desktop: sticky side card) */}
        <aside className="card hidden flex-col gap-4 lg:sticky lg:top-24 lg:flex">
          <Summary service={service} items={items} slot={slot} count={count} total={total} />
          {error && <p className="error">{error}</p>}
          <button className="btn-primary w-full !py-3.5 text-base" disabled={!ready || busy} onClick={submit}>
            {ready && <Icon name="lock" size={18} />} {cta}
          </button>
          <Trust />
        </aside>
      </div>

      {/* Phone: total + button always at the bottom of the screen */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-maroon/15 bg-ivory/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur lg:hidden">
        {error && <p className="error mb-2 text-sm">{error}</p>}
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-charcoal-muted">{tx('Name')}: {count}{slot ? ` · ${new Date(`${slot.date}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}, ${time12(slot.startTime)}` : ''}</p>
            <b className="font-display text-xl">{rupees(total)}</b>
          </div>
          <button className="btn-primary !px-5 !py-3" disabled={!ready || busy} onClick={submit}>
            {ready ? tx('Hold & pay') : cta}
          </button>
        </div>
      </div>
    </div>
  );
}

function Summary({ service, items, slot, count, total }: any) {
  const { tx, locale } = useWords();
  const names = items.map((i: Item) => i.details.FULL_NAME || i.details.PET_NAME || i.details.BUSINESS_NAME || i.details.VEHICLE_REGISTRATION || i.label).filter(Boolean);
  return (
    <>
      <h2 className="text-xl font-bold">{tx("Your booking")}</h2>
      <ul className="flex flex-col gap-3 text-sm">
        <li className="flex gap-3"><Icon name="flame" className="mt-0.5 text-maroon" /><span><b>{service.name}</b><br /><span className="text-charcoal-muted">{rupees(service.priceMinor)} × {count}</span></span></li>
        <li className="flex gap-3"><Icon name="users" className="mt-0.5 text-maroon" /><span className={names.length ? '' : 'text-charcoal-muted'}>{names.length ? names.join(', ') : tx('No names yet')}</span></li>
        <li className="flex gap-3"><Icon name="calendar" className="mt-0.5 text-maroon" />
          <span className={slot ? '' : 'text-charcoal-muted'}>
            {slot ? `${new Date(`${slot.date}T00:00:00`).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })} · ${time12(slot.startTime)}` : tx('No time picked yet')}
          </span>
        </li>
      </ul>
      <div className="flex justify-between border-t border-maroon/15 pt-3 text-sm text-charcoal-muted"><span>{tx("Service fee")}</span><span>{tx("shown before you pay")}</span></div>
      <div className="flex items-baseline justify-between"><b className="text-lg">{tx("Total")}</b><b className="font-display text-2xl">{rupees(total)}</b></div>
    </>
  );
}

function Trust() {
  const { tx } = useWords();
  return (
    <ul className="flex flex-col gap-2 border-t border-maroon/15 pt-4 text-xs text-charcoal-muted">
      <li className="flex items-center gap-2"><Icon name="clock" size={16} className="text-maroon" /> {tx("Seat held for 15 minutes while you pay")}</li>
      <li className="flex items-center gap-2"><Icon name="refund" size={16} className="text-maroon" /> {tx("Full refund if the temple can’t perform it")}</li>
      <li className="flex items-center gap-2"><Icon name="shield" size={16} className="text-maroon" /> {tx("Performed by the temple’s own priest")}</li>
    </ul>
  );
}

export default function BookPage({ params }: { params: { slug: string; serviceId: string } }) {
  return <RequireLogin><Book slug={params.slug} serviceId={params.serviceId} /></RequireLogin>;
}