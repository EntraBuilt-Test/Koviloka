// Koviloka language list: 220 languages, each in its own script.
// Indian languages first, then the world A–Z.
export type Language = { code: string; name: string; native: string };
export const INDIAN_LANGUAGES: Language[] = [
{
"code": "en",
"name": "English",
"native": "English"
},
{
"code": "ta",
"name": "Tamil",
"native": "தமிழ்"
},
{
"code": "hi",
"name": "Hindi",
"native": "हिन्दी"
},
{
"code": "te",
"name": "Telugu",
"native": "తెలుగు"
},
{
"code": "kn",
"name": "Kannada",
"native": "ಕನ್ನಡ"
},
{
"code": "ml",
"name": "Malayalam",
"native": "മലയാളം"
},
{
"code": "mr",
"name": "Marathi",
"native": "मराठी"
},
{
"code": "bn",
"name": "Bengali",
"native": "বাংলা"
},
{
"code": "gu",
"name": "Gujarati",
"native": "ગુજરાતી"
},
{
"code": "pa",
"name": "Punjabi",
"native": "ਪੰਜਾਬੀ"
},
{
"code": "or",
"name": "Odia",
"native": "ଓଡ଼ିଆ"
},
{
"code": "as",
"name": "Assamese",
"native": "অসমীয়া"
},
{
"code": "ur",
"name": "Urdu",
"native": "اردو"
},
{
"code": "sa",
"name": "Sanskrit",
"native": "संस्कृतम्"
},
{
"code": "ks",
"name": "Kashmiri",
"native": "कॉशुर"
},
{
"code": "sd",
"name": "Sindhi",
"native": "سنڌي"
},
{
"code": "ne",
"name": "Nepali",
"native": "नेपाली"
},
{
"code": "kok",
"name": "Konkani",
"native": "कोंकणी"
},
{
"code": "mai",
"name": "Maithili",
"native": "मैथिली"
},
{
"code": "doi",
"name": "Dogri",
"native": "डोगरी"
},
{
"code": "mni",
"name": "Manipuri",
"native": "ꯃꯤꯇꯩꯂꯣꯟ"
},
{
"code": "sat",
"name": "Santali",
"native": "ᱥᱟᱱᱛᱟᱲᱤ"
},
{
"code": "brx",
"name": "Bodo",
"native": "बड़ो"
},
{
"code": "bho",
"name": "Bhojpuri",
"native": "भोजपुरी"
},
{
"code": "raj",
"name": "Rajasthani",
"native": "राजस्थानी"
},
{
"code": "tcy",
"name": "Tulu",
"native": "ತುಳು"
},
{
"code": "awa",
"name": "Awadhi",
"native": "अवधी"
},
{
"code": "mag",
"name": "Magahi",
"native": "मगही"
},
{
"code": "hne",
"name": "Chhattisgarhi",
"native": "छत्तीसगढ़ी"
},
{
"code": "gom",
"name": "Goan Konkani",
"native": "कोंकणी"
},
{
"code": "lus",
"name": "Mizo",
"native": "Mizo ṭawng"
},
{
"code": "kha",
"name": "Khasi",
"native": "Khasi"
},
{
"code": "sck",
"name": "Sadri",
"native": "सादरी"
},
{
"code": "gon",
"name": "Gondi",
"native": "Gondi"
},
{
"code": "bhb",
"name": "Bhili",
"native": "Bhili"
},
{
"code": "kru",
"name": "Kurukh",
"native": "Kurukh"
}
];
export const WORLD_LANGUAGES: Language[] = [
{
"code": "ab",
"name": "Abkhaz",
"native": "Аҧсшәа"
},
{
"code": "ace",
"name": "Acehnese",
"native": "Bahsa Acèh"
},
{
"code": "ach",
"name": "Acholi",
"native": "Lwo"
},
{
"code": "af",
"name": "Afrikaans",
"native": "Afrikaans"
},
{
"code": "sq",
"name": "Albanian",
"native": "Shqip"
},
{
"code": "alz",
"name": "Alur",
"native": "Alur"
},
{
"code": "am",
"name": "Amharic",
"native": "አማርኛ"
},
{
"code": "ar",
"name": "Arabic",
"native": "العربية"
},
{
"code": "hy",
"name": "Armenian",
"native": "Հայերեն"
},
{
"code": "ay",
"name": "Aymara",
"native": "Aymar aru"
},
{
"code": "az",
"name": "Azerbaijani",
"native": "Azərbaycanca"
},
{
"code": "ban",
"name": "Balinese",
"native": "Basa Bali"
},
{
"code": "bm",
"name": "Bambara",
"native": "Bamanankan"
},
{
"code": "bci",
"name": "Baoulé",
"native": "Baoulé"
},
{
"code": "ba",
"name": "Bashkir",
"native": "Башҡортса"
},
{
"code": "eu",
"name": "Basque",
"native": "Euskara"
},
{
"code": "btx",
"name": "Batak Karo",
"native": "Cakap Karo"
},
{
"code": "bts",
"name": "Batak Simalungun",
"native": "Simalungun"
},
{
"code": "bbc",
"name": "Batak Toba",
"native": "Batak Toba"
},
{
"code": "be",
"name": "Belarusian",
"native": "Беларуская"
},
{
"code": "bem",
"name": "Bemba",
"native": "Ichibemba"
},
{
"code": "bew",
"name": "Betawi",
"native": "Betawi"
},
{
"code": "bik",
"name": "Bikol",
"native": "Bikol"
},
{
"code": "bs",
"name": "Bosnian",
"native": "Bosanski"
},
{
"code": "br",
"name": "Breton",
"native": "Brezhoneg"
},
{
"code": "bg",
"name": "Bulgarian",
"native": "Български"
},
{
"code": "my",
"name": "Burmese",
"native": "မြန်မာ"
},
{
"code": "yue",
"name": "Cantonese",
"native": "粵語"
},
{
"code": "ca",
"name": "Catalan",
"native": "Català"
},
{
"code": "ceb",
"name": "Cebuano",
"native": "Cebuano"
},
{
"code": "ny",
"name": "Chichewa",
"native": "Chicheŵa"
},
{
"code": "cgg",
"name": "Chiga",
"native": "Rukiga"
},
{
"code": "zh-Hans",
"name": "Chinese (Simplified)",
"native": "简体中文"
},
{
"code": "zh-Hant",
"name": "Chinese (Traditional)",
"native": "繁體中文"
},
{
"code": "cv",
"name": "Chuvash",
"native": "Чӑвашла"
},
{
"code": "co",
"name": "Corsican",
"native": "Corsu"
},
{
"code": "crh",
"name": "Crimean Tatar",
"native": "Qırımtatarca"
},
{
"code": "hr",
"name": "Croatian",
"native": "Hrvatski"
},
{
"code": "cs",
"name": "Czech",
"native": "Čeština"
},
{
"code": "da",
"name": "Danish",
"native": "Dansk"
},
{
"code": "dv",
"name": "Dhivehi",
"native": "ދިވެހި"
},
{
"code": "din",
"name": "Dinka",
"native": "Thuɔŋjäŋ"
},
{
"code": "dov",
"name": "Dombe",
"native": "Dombe"
},
{
"code": "nl",
"name": "Dutch",
"native": "Nederlands"
},
{
"code": "dz",
"name": "Dzongkha",
"native": "རྫོང་ཁ"
},
{
"code": "eo",
"name": "Esperanto",
"native": "Esperanto"
},
{
"code": "et",
"name": "Estonian",
"native": "Eesti"
},
{
"code": "ee",
"name": "Ewe",
"native": "Eʋegbe"
},
{
"code": "fo",
"name": "Faroese",
"native": "Føroyskt"
},
{
"code": "fj",
"name": "Fijian",
"native": "Vosa Vakaviti"
},
{
"code": "fil",
"name": "Filipino",
"native": "Filipino"
},
{
"code": "fi",
"name": "Finnish",
"native": "Suomi"
},
{
"code": "fr",
"name": "French",
"native": "Français"
},
{
"code": "fr-CA",
"name": "French (Canada)",
"native": "Français (Canada)"
},
{
"code": "fy",
"name": "Frisian",
"native": "Frysk"
},
{
"code": "ff",
"name": "Fulah",
"native": "Fulfulde"
},
{
"code": "gaa",
"name": "Ga",
"native": "Gã"
},
{
"code": "gl",
"name": "Galician",
"native": "Galego"
},
{
"code": "lg",
"name": "Ganda",
"native": "Luganda"
},
{
"code": "ka",
"name": "Georgian",
"native": "ქართული"
},
{
"code": "de",
"name": "German",
"native": "Deutsch"
},
{
"code": "el",
"name": "Greek",
"native": "Ελληνικά"
},
{
"code": "gn",
"name": "Guarani",
"native": "Avañe'ẽ"
},
{
"code": "ht",
"name": "Haitian Creole",
"native": "Kreyòl ayisyen"
},
{
"code": "cnh",
"name": "Hakha Chin",
"native": "Laiholh"
},
{
"code": "ha",
"name": "Hausa",
"native": "Hausa"
},
{
"code": "haw",
"name": "Hawaiian",
"native": "ʻŌlelo Hawaiʻi"
},
{
"code": "he",
"name": "Hebrew",
"native": "עברית"
},
{
"code": "hil",
"name": "Hiligaynon",
"native": "Hiligaynon"
},
{
"code": "hmn",
"name": "Hmong",
"native": "Hmoob"
},
{
"code": "hu",
"name": "Hungarian",
"native": "Magyar"
},
{
"code": "hrx",
"name": "Hunsrik",
"native": "Hunsrik"
},
{
"code": "iba",
"name": "Iban",
"native": "Jaku Iban"
},
{
"code": "is",
"name": "Icelandic",
"native": "Íslenska"
},
{
"code": "ig",
"name": "Igbo",
"native": "Igbo"
},
{
"code": "ilo",
"name": "Ilocano",
"native": "Ilokano"
},
{
"code": "id",
"name": "Indonesian",
"native": "Bahasa Indonesia"
},
{
"code": "ga",
"name": "Irish",
"native": "Gaeilge"
},
{
"code": "it",
"name": "Italian",
"native": "Italiano"
},
{
"code": "ja",
"name": "Japanese",
"native": "日本語"
},
{
"code": "jv",
"name": "Javanese",
"native": "Basa Jawa"
},
{
"code": "jw",
"name": "Javanese (Krama)",
"native": "Basa Krama"
},
{
"code": "kl",
"name": "Kalaallisut",
"native": "Kalaallisut"
},
{
"code": "pam",
"name": "Kapampangan",
"native": "Kapampangan"
},
{
"code": "kk",
"name": "Kazakh",
"native": "Қазақша"
},
{
"code": "km",
"name": "Khmer",
"native": "ខ្មែរ"
},
{
"code": "rw",
"name": "Kinyarwanda",
"native": "Ikinyarwanda"
},
{
"code": "ktu",
"name": "Kituba",
"native": "Kituba"
},
{
"code": "ko",
"name": "Korean",
"native": "한국어"
},
{
"code": "kri",
"name": "Krio",
"native": "Krio"
},
{
"code": "ku",
"name": "Kurdish (Kurmanji)",
"native": "Kurdî"
},
{
"code": "ckb",
"name": "Kurdish (Sorani)",
"native": "کوردی"
},
{
"code": "ky",
"name": "Kyrgyz",
"native": "Кыргызча"
},
{
"code": "lo",
"name": "Lao",
"native": "ລາວ"
},
{
"code": "la",
"name": "Latin",
"native": "Latina"
},
{
"code": "lv",
"name": "Latvian",
"native": "Latviešu"
},
{
"code": "lij",
"name": "Ligurian",
"native": "Ligure"
},
{
"code": "li",
"name": "Limburgish",
"native": "Limburgs"
},
{
"code": "ln",
"name": "Lingala",
"native": "Lingála"
},
{
"code": "lt",
"name": "Lithuanian",
"native": "Lietuvių"
},
{
"code": "lmo",
"name": "Lombard",
"native": "Lombard"
},
{
"code": "luo",
"name": "Luo",
"native": "Dholuo"
},
{
"code": "lb",
"name": "Luxembourgish",
"native": "Lëtzebuergesch"
},
{
"code": "mk",
"name": "Macedonian",
"native": "Македонски"
},
{
"code": "mg",
"name": "Malagasy",
"native": "Malagasy"
},
{
"code": "ms",
"name": "Malay",
"native": "Bahasa Melayu"
},
{
"code": "ms-Arab",
"name": "Malay (Jawi)",
"native": "بهاس ملايو"
},
{
"code": "mt",
"name": "Maltese",
"native": "Malti"
},
{
"code": "mi",
"name": "Maori",
"native": "Te Reo Māori"
},
{
"code": "chm",
"name": "Meadow Mari",
"native": "Марий йылме"
},
{
"code": "min",
"name": "Minangkabau",
"native": "Baso Minang"
},
{
"code": "mn",
"name": "Mongolian",
"native": "Монгол"
},
{
"code": "sr-ME",
"name": "Montenegrin",
"native": "Crnogorski"
},
{
"code": "nhe",
"name": "Nahuatl",
"native": "Nāhuatl"
},
{
"code": "ndc",
"name": "Ndau",
"native": "Ndau"
},
{
"code": "nr",
"name": "Ndebele",
"native": "isiNdebele"
},
{
"code": "new",
"name": "Newar",
"native": "नेपाल भाषा"
},
{
"code": "nso",
"name": "Northern Sotho",
"native": "Sesotho sa Leboa"
},
{
"code": "no",
"name": "Norwegian",
"native": "Norsk"
},
{
"code": "nus",
"name": "Nuer",
"native": "Thok Naath"
},
{
"code": "oc",
"name": "Occitan",
"native": "Occitan"
},
{
"code": "om",
"name": "Oromo",
"native": "Afaan Oromoo"
},
{
"code": "pag",
"name": "Pangasinan",
"native": "Pangasinan"
},
{
"code": "pap",
"name": "Papiamento",
"native": "Papiamentu"
},
{
"code": "ps",
"name": "Pashto",
"native": "پښتو"
},
{
"code": "fa",
"name": "Persian",
"native": "فارسی"
},
{
"code": "pl",
"name": "Polish",
"native": "Polski"
},
{
"code": "pt-BR",
"name": "Portuguese (Brazil)",
"native": "Português (Brasil)"
},
{
"code": "pt-PT",
"name": "Portuguese (Portugal)",
"native": "Português (Portugal)"
},
{
"code": "kek",
"name": "Q'eqchi'",
"native": "Q'eqchi'"
},
{
"code": "qu",
"name": "Quechua",
"native": "Runa Simi"
},
{
"code": "rom",
"name": "Romani",
"native": "Romani"
},
{
"code": "ro",
"name": "Romanian",
"native": "Română"
},
{
"code": "rm",
"name": "Romansh",
"native": "Rumantsch"
},
{
"code": "rn",
"name": "Rundi",
"native": "Ikirundi"
},
{
"code": "ru",
"name": "Russian",
"native": "Русский"
},
{
"code": "sm",
"name": "Samoan",
"native": "Gagana Sāmoa"
},
{
"code": "sg",
"name": "Sango",
"native": "Sängö"
},
{
"code": "gd",
"name": "Scottish Gaelic",
"native": "Gàidhlig"
},
{
"code": "sr",
"name": "Serbian",
"native": "Српски"
},
{
"code": "st",
"name": "Sesotho",
"native": "Sesotho"
},
{
"code": "shn",
"name": "Shan",
"native": "လိၵ်ႈတႆး"
},
{
"code": "sn",
"name": "Shona",
"native": "chiShona"
},
{
"code": "scn",
"name": "Sicilian",
"native": "Sicilianu"
},
{
"code": "szl",
"name": "Silesian",
"native": "Ślōnski"
},
{
"code": "si",
"name": "Sinhala",
"native": "සිංහල"
},
{
"code": "sk",
"name": "Slovak",
"native": "Slovenčina"
},
{
"code": "sl",
"name": "Slovenian",
"native": "Slovenščina"
},
{
"code": "so",
"name": "Somali",
"native": "Soomaali"
},
{
"code": "es-419",
"name": "Spanish (Latin America)",
"native": "Español (Latinoamérica)"
},
{
"code": "es",
"name": "Spanish (Spain)",
"native": "Español (España)"
},
{
"code": "su",
"name": "Sundanese",
"native": "Basa Sunda"
},
{
"code": "sw",
"name": "Swahili",
"native": "Kiswahili"
},
{
"code": "ss",
"name": "Swati",
"native": "siSwati"
},
{
"code": "sv",
"name": "Swedish",
"native": "Svenska"
},
{
"code": "ty",
"name": "Tahitian",
"native": "Reo Tahiti"
},
{
"code": "tg",
"name": "Tajik",
"native": "Тоҷикӣ"
},
{
"code": "tt",
"name": "Tatar",
"native": "Татарча"
},
{
"code": "tet",
"name": "Tetum",
"native": "Tetun"
},
{
"code": "th",
"name": "Thai",
"native": "ไทย"
},
{
"code": "bo",
"name": "Tibetan",
"native": "བོད་ཡིག"
},
{
"code": "ti",
"name": "Tigrinya",
"native": "ትግርኛ"
},
{
"code": "tiv",
"name": "Tiv",
"native": "Tiv"
},
{
"code": "tpi",
"name": "Tok Pisin",
"native": "Tok Pisin"
},
{
"code": "to",
"name": "Tongan",
"native": "Lea faka-Tonga"
},
{
"code": "ts",
"name": "Tsonga",
"native": "Xitsonga"
},
{
"code": "tn",
"name": "Tswana",
"native": "Setswana"
},
{
"code": "tr",
"name": "Turkish",
"native": "Türkçe"
},
{
"code": "tk",
"name": "Turkmen",
"native": "Türkmençe"
},
{
"code": "tw",
"name": "Twi",
"native": "Twi"
},
{
"code": "udm",
"name": "Udmurt",
"native": "Удмурт"
},
{
"code": "uk",
"name": "Ukrainian",
"native": "Українська"
},
{
"code": "ug",
"name": "Uyghur",
"native": "ئۇيغۇرچە"
},
{
"code": "uz",
"name": "Uzbek",
"native": "Oʻzbekcha"
},
{
"code": "ve",
"name": "Venda",
"native": "Tshivenḓa"
},
{
"code": "vec",
"name": "Venetian",
"native": "Vèneto"
},
{
"code": "vi",
"name": "Vietnamese",
"native": "Tiếng Việt"
},
{
"code": "cy",
"name": "Welsh",
"native": "Cymraeg"
},
{
"code": "wo",
"name": "Wolof",
"native": "Wolof"
},
{
"code": "xh",
"name": "Xhosa",
"native": "isiXhosa"
},
{
"code": "sah",
"name": "Yakut",
"native": "Саха тыла"
},
{
"code": "yi",
"name": "Yiddish",
"native": "ייִדיש"
},
{
"code": "yo",
"name": "Yoruba",
"native": "Yorùbá"
},
{
"code": "zu",
"name": "Zulu",
"native": "isiZulu"
}
];
export const ALL_LANGUAGES = [...INDIAN_LANGUAGES, ...WORLD_LANGUAGES];
export const RTL_LANGUAGES = new Set(["ar", "ckb", "dv", "fa", "he", "ms-Arab", "ps", "sd", "ug", "ur", "yi"]);
