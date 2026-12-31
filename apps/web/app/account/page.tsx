'use client';
import { usePrefs } from '@/lib/preferences';
import { useEffect, useState } from 'react';
import { api, useAuth } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';

// Page words, keyed by the English text. Missing entries show English.
const WORDS: Record<string, Record<string, string>> = {
  ta: {
    "Person / family member": "நபர் / குடும்ப உறுப்பினர்",
    "Pet": "செல்லப்பிராணி",
    "Vehicle": "வாகனம்",
    "Property": "சொத்து",
    "Business": "தொழில்",
    "Animal type": "விலங்கு வகை",
    "Prayer intention": "வேண்டுதல்",
    "Vehicle type": "வாகன வகை",
    "Registration number (optional)": "பதிவு எண் (விருப்பம்)",
    "Owner name": "உரிமையாளர் பெயர்",
    "Property type": "சொத்து வகை",
    "Location": "இடம்",
    "Purpose of prayer": "பிரார்த்தனை நோக்கம்",
    "Business category": "தொழில் வகை",
    "Owner": "உரிமையாளர்",
    "Occasion": "விசேஷம்",
    "Remove this profile? Past bookings will keep their details.": "இந்த விவரத்தை நீக்கவா? பழைய முன்பதிவுகளின் விவரங்கள் அப்படியே இருக்கும்.",
    "Vanakkam, {name}": "வணக்கம், {name}",
    "My Devotional Profiles — save the people and things you pray for, and reuse them for every booking.": "எனது பக்தி விவரங்கள் — நீங்கள் வேண்டிக்கொள்ளும் நபர்கள், பொருட்களைச் சேமித்து ஒவ்வொரு முன்பதிவிலும் பயன்படுத்துங்கள்.",
    "Remove": "நீக்கு",
    "Nakshatra": "நட்சத்திரம்",
    "Rasi": "ராசி",
    "+ Add a profile": "+ விவரம் சேர்",
    "New profile": "புதிய விவரம்",
    "Name": "பெயர்",
    "Relationship to you (optional)": "உங்களுடன் உறவு (விருப்பம்)",
    "Father, Daughter, Self…": "அப்பா, மகள், நான்…",
    "Nakshatra (only if temples ask)": "நட்சத்திரம் (கோயில் கேட்டால் மட்டும்)",
    "Rasi (optional)": "ராசி (விருப்பம்)",
    "Gotra (optional)": "கோத்திரம் (விருப்பம்)",
    "Save profile": "விவரத்தைச் சேமி",
    "Cancel": "ரத்து செய்",
  },
  te: {
    "Person / family member": "వ్యక్తి / కుటుంబ సభ్యుడు",
    "Pet": "పెంపుడు జంతువు",
    "Vehicle": "వాహనం",
    "Property": "ఆస్తి",
    "Business": "వ్యాపారం",
    "Animal type": "జంతువు రకం",
    "Prayer intention": "కోరిక",
    "Vehicle type": "వాహనం రకం",
    "Registration number (optional)": "రిజిస్ట్రేషన్ నంబర్ (ఐచ్ఛికం)",
    "Owner name": "యజమాని పేరు",
    "Property type": "ఆస్తి రకం",
    "Location": "స్థలం",
    "Purpose of prayer": "ప్రార్థన ఉద్దేశం",
    "Business category": "వ్యాపార రకం",
    "Owner": "యజమాని",
    "Occasion": "సందర్భం",
    "Remove this profile? Past bookings will keep their details.": "ఈ ప్రొఫైల్ తొలగించాలా? పాత బుకింగ్‌ల వివరాలు అలాగే ఉంటాయి.",
    "Vanakkam, {name}": "నమస్కారం, {name}",
    "My Devotional Profiles — save the people and things you pray for, and reuse them for every booking.": "నా భక్తి ప్రొఫైల్‌లు — మీరు ప్రార్థించే వ్యక్తులు, వస్తువులను భద్రపరచి ప్రతి బుకింగ్‌లో వాడండి.",
    "Remove": "తొలగించు",
    "Nakshatra": "నక్షత్రం",
    "Rasi": "రాశి",
    "+ Add a profile": "+ ప్రొఫైల్ చేర్చండి",
    "New profile": "కొత్త ప్రొఫైల్",
    "Name": "పేరు",
    "Relationship to you (optional)": "మీతో బంధుత్వం (ఐచ్ఛికం)",
    "Father, Daughter, Self…": "తండ్రి, కూతురు, నేను…",
    "Nakshatra (only if temples ask)": "నక్షత్రం (ఆలయం అడిగితే మాత్రమే)",
    "Rasi (optional)": "రాశి (ఐచ్ఛికం)",
    "Gotra (optional)": "గోత్రం (ఐచ్ఛికం)",
    "Save profile": "ప్రొఫైల్ భద్రపరచు",
    "Cancel": "రద్దు చేయి",
  },
  hi: {
    "Person / family member": "व्यक्ति / परिवार का सदस्य",
    "Pet": "पालतू जानवर",
    "Vehicle": "वाहन",
    "Property": "संपत्ति",
    "Business": "व्यापार",
    "Animal type": "जानवर का प्रकार",
    "Prayer intention": "मनोकामना",
    "Vehicle type": "वाहन का प्रकार",
    "Registration number (optional)": "पंजीकरण संख्या (वैकल्पिक)",
    "Owner name": "मालिक का नाम",
    "Property type": "संपत्ति का प्रकार",
    "Location": "स्थान",
    "Purpose of prayer": "प्रार्थना का उद्देश्य",
    "Business category": "व्यापार की श्रेणी",
    "Owner": "मालिक",
    "Occasion": "अवसर",
    "Remove this profile? Past bookings will keep their details.": "यह प्रोफ़ाइल हटाएँ? पुरानी बुकिंग का विवरण बना रहेगा।",
    "Vanakkam, {name}": "नमस्कार, {name}",
    "My Devotional Profiles — save the people and things you pray for, and reuse them for every booking.": "मेरी भक्ति प्रोफ़ाइल — जिनके लिए प्रार्थना करते हैं उन्हें सहेजें और हर बुकिंग में इस्तेमाल करें।",
    "Remove": "हटाएँ",
    "Nakshatra": "नक्षत्र",
    "Rasi": "राशि",
    "+ Add a profile": "+ प्रोफ़ाइल जोड़ें",
    "New profile": "नई प्रोफ़ाइल",
    "Name": "नाम",
    "Relationship to you (optional)": "आपसे रिश्ता (वैकल्पिक)",
    "Father, Daughter, Self…": "पिता, बेटी, स्वयं…",
    "Nakshatra (only if temples ask)": "नक्षत्र (केवल मंदिर पूछे तो)",
    "Rasi (optional)": "राशि (वैकल्पिक)",
    "Gotra (optional)": "गोत्र (वैकल्पिक)",
    "Save profile": "प्रोफ़ाइल सहेजें",
    "Cancel": "रद्द करें",
  },
  kn: {
    "Person / family member": "ವ್ಯಕ್ತಿ / ಕುಟುಂಬ ಸದಸ್ಯ",
    "Pet": "ಸಾಕುಪ್ರಾಣಿ",
    "Vehicle": "ವಾಹನ",
    "Property": "ಆಸ್ತಿ",
    "Business": "ವ್ಯಾಪಾರ",
    "Animal type": "ಪ್ರಾಣಿಯ ವಿಧ",
    "Prayer intention": "ಕೋರಿಕೆ",
    "Vehicle type": "ವಾಹನದ ವಿಧ",
    "Registration number (optional)": "ನೋಂದಣಿ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ)",
    "Owner name": "ಮಾಲೀಕರ ಹೆಸರು",
    "Property type": "ಆಸ್ತಿಯ ವಿಧ",
    "Location": "ಸ್ಥಳ",
    "Purpose of prayer": "ಪ್ರಾರ್ಥನೆಯ ಉದ್ದೇಶ",
    "Business category": "ವ್ಯಾಪಾರದ ವರ್ಗ",
    "Owner": "ಮಾಲೀಕರು",
    "Occasion": "ಸಂದರ್ಭ",
    "Remove this profile? Past bookings will keep their details.": "ಈ ಪ್ರೊಫೈಲ್ ತೆಗೆಯಬೇಕೇ? ಹಳೆಯ ಬುಕಿಂಗ್ ವಿವರಗಳು ಹಾಗೆಯೇ ಇರುತ್ತವೆ.",
    "Vanakkam, {name}": "ನಮಸ್ಕಾರ, {name}",
    "My Devotional Profiles — save the people and things you pray for, and reuse them for every booking.": "ನನ್ನ ಭಕ್ತಿ ಪ್ರೊಫೈಲ್‌ಗಳು — ನೀವು ಪ್ರಾರ್ಥಿಸುವ ವ್ಯಕ್ತಿ, ವಸ್ತುಗಳನ್ನು ಉಳಿಸಿ ಪ್ರತಿ ಬುಕಿಂಗ್‌ನಲ್ಲಿ ಬಳಸಿ.",
    "Remove": "ತೆಗೆಯಿರಿ",
    "Nakshatra": "ನಕ್ಷತ್ರ",
    "Rasi": "ರಾಶಿ",
    "+ Add a profile": "+ ಪ್ರೊಫೈಲ್ ಸೇರಿಸಿ",
    "New profile": "ಹೊಸ ಪ್ರೊಫೈಲ್",
    "Name": "ಹೆಸರು",
    "Relationship to you (optional)": "ನಿಮ್ಮೊಂದಿಗಿನ ಸಂಬಂಧ (ಐಚ್ಛಿಕ)",
    "Father, Daughter, Self…": "ತಂದೆ, ಮಗಳು, ನಾನು…",
    "Nakshatra (only if temples ask)": "ನಕ್ಷತ್ರ (ದೇವಾಲಯ ಕೇಳಿದರೆ ಮಾತ್ರ)",
    "Rasi (optional)": "ರಾಶಿ (ಐಚ್ಛಿಕ)",
    "Gotra (optional)": "ಗೋತ್ರ (ಐಚ್ಛಿಕ)",
    "Save profile": "ಪ್ರೊಫೈಲ್ ಉಳಿಸಿ",
    "Cancel": "ರದ್ದುಮಾಡಿ",
  },
};
function useWords() {
  const { lang } = usePrefs();
  return {
    tx: (english: string) => WORDS[lang]?.[english] ?? english,
    locale: WORDS[lang] ? `${lang}-IN` : 'en-IN',
  };
}

const KINDS = [
  { v: 'PERSON', l: 'Person / family member', icon: '🙏' },
  { v: 'PET', l: 'Pet', icon: '🐾' },
  { v: 'VEHICLE', l: 'Vehicle', icon: '🚗' },
  { v: 'PROPERTY', l: 'Property', icon: '🏠' },
  { v: 'BUSINESS', l: 'Business', icon: '🏪' },
];

// Kind-specific fields saved into `attributes` (must match API's allowed keys)
const EXTRA: Record<string, [string, string][]> = {
  PET: [['animalType', 'Animal type'], ['intention', 'Prayer intention']],
  VEHICLE: [['vehicleType', 'Vehicle type'], ['registrationNo', 'Registration number (optional)'], ['ownerName', 'Owner name']],
  PROPERTY: [['propertyType', 'Property type'], ['location', 'Location'], ['purpose', 'Purpose of prayer']],
  BUSINESS: [['category', 'Business category'], ['ownerName', 'Owner'], ['location', 'Location'], ['occasion', 'Occasion']],
};

const empty = { kind: 'PERSON', displayName: '', relationship: '', nakshatra: '', rasi: '', gotra: '', attributes: {} as Record<string, string> };

function Account() {
  const { tx } = useWords();
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [form, setForm] = useState({ ...empty });
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  const load = () => api('/me/profiles').then(setProfiles).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const save = async () => {
    setError('');
    try {
      const body: any = { kind: form.kind, displayName: form.displayName };
      if (form.relationship) body.relationship = form.relationship;
      if (form.kind === 'PERSON') {
        if (form.nakshatra) body.nakshatra = form.nakshatra;
        if (form.rasi) body.rasi = form.rasi;
        if (form.gotra) body.gotra = form.gotra;
      } else {
        body.attributes = Object.fromEntries(Object.entries(form.attributes).filter(([, v]) => v));
      }
      await api('/me/profiles', { method: 'POST', body: JSON.stringify(body) });
      setForm({ ...empty });
      setOpen(false);
      load();
    } catch (e: any) { setError(e.message); }
  };

  const archive = async (id: string) => {
    if (!confirm(tx('Remove this profile? Past bookings will keep their details.'))) return;
    await api(`/me/profiles/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-4xl">{tx('Vanakkam, {name}').replace('{name}', user?.fullName?.split(' ')[0] ?? '')}</h1>
      <p className="mt-2 text-charcoal-muted">{tx("My Devotional Profiles — save the people and things you pray for, and reuse them for every booking.")}</p>
      {error && <p className="error mt-4">{error}</p>}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {profiles.map((p) => (
          <div key={p.id} className="card">
            <div className="flex items-center justify-between">
              <span className="chip">{KINDS.find((k) => k.v === p.kind)?.icon} {tx(KINDS.find((k) => k.v === p.kind)?.l ?? p.kind)}</span>
              <button onClick={() => archive(p.id)} className="text-xs text-charcoal-muted hover:text-maroon">{tx("Remove")}</button>
            </div>
            <p className="mt-3 font-serif text-2xl text-maroon">{p.displayName}</p>
            {p.relationship && <p className="text-sm text-charcoal-muted">{p.relationship}</p>}
            {p.nakshatra && <p className="mt-2 text-sm">{tx('Nakshatra')}: {p.nakshatra}</p>}
            {p.rasi && <p className="text-sm">{tx('Rasi')}: {p.rasi}</p>}
            {Object.entries(p.attributes ?? {}).map(([k, v]) => <p key={k} className="text-sm">{k}: {String(v)}</p>)}
          </div>
        ))}
        <button onClick={() => setOpen(true)} className="card grid min-h-40 place-items-center border-2 border-dashed border-gold/40 !bg-transparent text-maroon">
          {tx('+ Add a profile')}
        </button>
      </div>

      {open && (
        <div className="card mt-8">
          <h2 className="text-2xl">{tx("New profile")}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button key={k.v} onClick={() => setForm({ ...empty, kind: k.v })}
                className={`rounded-full px-4 py-2 text-sm ring-1 ${form.kind === k.v ? 'bg-maroon text-onaccent ring-maroon' : 'ring-gold/30'}`}>
                {k.icon} {tx(k.l)}
              </button>
            ))}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label><span className="label">{tx('Name')}</span>
              <input className="input" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} /></label>
            <label><span className="label">{tx("Relationship to you (optional)")}</span>
              <input className="input" value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })} placeholder={tx('Father, Daughter, Self…')} /></label>
            {form.kind === 'PERSON' ? (
              <>
                <label><span className="label">{tx("Nakshatra (only if temples ask)")}</span>
                  <input className="input" value={form.nakshatra} onChange={(e) => setForm({ ...form, nakshatra: e.target.value })} /></label>
                <label><span className="label">{tx("Rasi (optional)")}</span>
                  <input className="input" value={form.rasi} onChange={(e) => setForm({ ...form, rasi: e.target.value })} /></label>
                <label><span className="label">{tx("Gotra (optional)")}</span>
                  <input className="input" value={form.gotra} onChange={(e) => setForm({ ...form, gotra: e.target.value })} /></label>
              </>
            ) : (
              (EXTRA[form.kind] ?? []).map(([key, label]) => (
                <label key={key}><span className="label">{tx(label)}</span>
                  <input className="input" value={form.attributes[key] ?? ''}
                    onChange={(e) => setForm({ ...form, attributes: { ...form.attributes, [key]: e.target.value } })} /></label>
              ))
            )}
          </div>
          <div className="mt-6 flex gap-3">
            <button className="btn-primary" onClick={save} disabled={!form.displayName}>{tx("Save profile")}</button>
            <button className="btn-ghost" onClick={() => setOpen(false)}>{tx("Cancel")}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AccountPage() {
  return <RequireLogin><Account /></RequireLogin>;
}