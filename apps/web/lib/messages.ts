// Interface text that is already translated. Any other language falls back to English
// until the translation service fills it in. Temple names, deity names and ritual words
// (Archanai, prasadam, nakshatra) are never machine-translated: they come from the temple.
export type Messages = { h1: string; sub: string; find: string; signin: string };
export const MESSAGES: Record<string, Messages> = {
 "en": {
  "h1": "Your prayer, carried to the sanctum.",
  "sub": "Book Archanai at Tamil Nadu’s temples for the people and things you love: parents, children, pets, a new car, a new home, a new shop. The temple’s own priest performs it. You watch, and prasadam comes home.",
  "find": "Find a temple",
  "signin": "Sign in"
 },
 "ta": {
  "h1": "உங்கள் பிரார்த்தனை, கருவறை வரை.",
  "sub": "நீங்கள் நேசிப்பவர்களுக்காக தமிழ்நாட்டுக் கோயில்களில் அர்ச்சனை பதிவு செய்யுங்கள்: பெற்றோர், குழந்தைகள், செல்லப்பிராணிகள், புதிய வாகனம், புதிய வீடு, புதிய கடை. கோயிலின் சொந்த அர்ச்சகர் அதைச் செய்வார். நீங்கள் பார்க்கலாம், பிரசாதம் வீடு தேடி வரும்.",
  "find": "கோயிலைத் தேடுங்கள்",
  "signin": "உள்நுழைக"
 },
 "hi": {
  "h1": "आपकी प्रार्थना, गर्भगृह तक।",
  "sub": "अपने प्रियजनों के लिए तमिलनाडु के मंदिरों में अर्चना बुक करें: माता-पिता, बच्चे, पालतू जानवर, नई गाड़ी, नया घर, नई दुकान। मंदिर के अपने पुजारी इसे करते हैं। आप देखते हैं, और प्रसाद घर आता है।",
  "find": "मंदिर खोजें",
  "signin": "साइन इन"
 },
 "te": {
  "h1": "మీ ప్రార్థన, గర్భగుడి వరకు.",
  "sub": "మీరు ప్రేమించే వారి కోసం తమిళనాడు ఆలయాల్లో అర్చన బుక్ చేయండి: తల్లిదండ్రులు, పిల్లలు, పెంపుడు జంతువులు, కొత్త వాహనం, కొత్త ఇల్లు, కొత్త దుకాణం. ఆలయ అర్చకులే దానిని నిర్వహిస్తారు. మీరు చూడవచ్చు, ప్రసాదం ఇంటికి వస్తుంది.",
  "find": "ఆలయాన్ని వెతకండి",
  "signin": "సైన్ ఇన్"
 },
 "kn": {
  "h1": "ನಿಮ್ಮ ಪ್ರಾರ್ಥನೆ, ಗರ್ಭಗುಡಿಯವರೆಗೆ.",
  "sub": "ನೀವು ಪ್ರೀತಿಸುವವರಿಗಾಗಿ ತಮಿಳುನಾಡಿನ ದೇವಾಲಯಗಳಲ್ಲಿ ಅರ್ಚನೆ ಬುಕ್ ಮಾಡಿ: ತಂದೆ-ತಾಯಿ, ಮಕ್ಕಳು, ಸಾಕುಪ್ರಾಣಿಗಳು, ಹೊಸ ವಾಹನ, ಹೊಸ ಮನೆ, ಹೊಸ ಅಂಗಡಿ. ದೇವಾಲಯದ ಅರ್ಚಕರೇ ಅದನ್ನು ನಡೆಸುತ್ತಾರೆ. ನೀವು ನೋಡಬಹುದು, ಪ್ರಸಾದ ಮನೆಗೆ ಬರುತ್ತದೆ.",
  "find": "ದೇವಾಲಯ ಹುಡುಕಿ",
  "signin": "ಸೈನ್ ಇನ್"
 },
 "ml": {
  "h1": "നിങ്ങളുടെ പ്രാർത്ഥന, ശ്രീകോവിൽ വരെ.",
  "sub": "നിങ്ങൾ സ്നേഹിക്കുന്നവർക്കായി തമിഴ്നാട്ടിലെ ക്ഷേത്രങ്ങളിൽ അർച്ചന ബുക്ക് ചെയ്യൂ: മാതാപിതാക്കൾ, കുട്ടികൾ, വളർത്തുമൃഗങ്ങൾ, പുതിയ വാഹനം, പുതിയ വീട്, പുതിയ കട. ക്ഷേത്രത്തിലെ പൂജാരി തന്നെ അത് നടത്തും. നിങ്ങൾക്ക് കാണാം, പ്രസാദം വീട്ടിലെത്തും.",
  "find": "ക്ഷേത്രം തിരയുക",
  "signin": "സൈൻ ഇൻ"
 },
 "mr": {
  "h1": "तुमची प्रार्थना, गाभाऱ्यापर्यंत.",
  "sub": "तुमच्या प्रियजनांसाठी तमिळनाडूच्या मंदिरांमध्ये अर्चना बुक करा: आई-वडील, मुले, पाळीव प्राणी, नवीन गाडी, नवीन घर, नवीन दुकान. मंदिराचे स्वतःचे पुजारी ती करतात. तुम्ही पाहू शकता आणि प्रसाद घरी येतो.",
  "find": "मंदिर शोधा",
  "signin": "साइन इन"
 },
 "bn": {
  "h1": "আপনার প্রার্থনা, গর্ভগৃহ পর্যন্ত।",
  "sub": "প্রিয়জনদের জন্য তামিলনাড়ুর মন্দিরে অর্চনা বুক করুন: বাবা-মা, সন্তান, পোষা প্রাণী, নতুন গাড়ি, নতুন বাড়ি, নতুন দোকান। মন্দিরের নিজস্ব পুরোহিত তা সম্পন্ন করেন। আপনি দেখতে পান, আর প্রসাদ বাড়িতে পৌঁছে যায়।",
  "find": "মন্দির খুঁজুন",
  "signin": "সাইন ইন"
 },
 "gu": {
  "h1": "તમારી પ્રાર્થના, ગર્ભગૃહ સુધી.",
  "sub": "તમારા પ્રિયજનો માટે તમિલનાડુના મંદિરોમાં અર્ચના બુક કરો: માતા-પિતા, બાળકો, પાલતુ પ્રાણીઓ, નવું વાહન, નવું ઘર, નવી દુકાન. મંદિરના પોતાના પૂજારી તે કરે છે. તમે જુઓ છો, અને પ્રસાદ ઘરે આવે છે.",
  "find": "મંદિર શોધો",
  "signin": "સાઇન ઇન"
 },
 "ms": {
  "h1": "Doa anda, dibawa ke ruang suci kuil.",
  "sub": "Tempah Archanai di kuil-kuil Tamil Nadu untuk insan tersayang: ibu bapa, anak-anak, haiwan peliharaan, kereta baharu, rumah baharu, kedai baharu. Pendeta kuil sendiri yang melaksanakannya. Anda menonton, dan prasadam dihantar ke rumah.",
  "find": "Cari kuil",
  "signin": "Log masuk"
 },
 "fr": {
  "h1": "Votre prière, portée jusqu’au sanctuaire.",
  "sub": "Réservez une Archanai dans les temples du Tamil Nadu pour ceux que vous aimez : parents, enfants, animaux, une nouvelle voiture, une nouvelle maison, une nouvelle boutique. Le prêtre du temple l’accomplit. Vous la regardez, et le prasadam arrive chez vous.",
  "find": "Trouver un temple",
  "signin": "Se connecter"
 },
 "es": {
  "h1": "Tu oración, llevada hasta el santuario.",
  "sub": "Reserva una Archanai en los templos de Tamil Nadu para quienes amas: padres, hijos, mascotas, un coche nuevo, una casa nueva, una tienda nueva. La realiza el propio sacerdote del templo. Tú la ves, y el prasadam llega a tu casa.",
  "find": "Buscar un templo",
  "signin": "Iniciar sesión"
 },
 "es-419": {
  "h1": "Tu oración, llevada hasta el santuario.",
  "sub": "Reserva una Archanai en los templos de Tamil Nadu para quienes amas: padres, hijos, mascotas, un coche nuevo, una casa nueva, una tienda nueva. La realiza el propio sacerdote del templo. Tú la ves, y el prasadam llega a tu casa.",
  "find": "Buscar un templo",
  "signin": "Iniciar sesión"
 }
};
