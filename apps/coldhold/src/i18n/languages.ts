/** Every language ColdHold ships, with its own name for the picker. Keep in step with `locales/` and app.json (tested). */
export const LANGUAGES = {
  en: 'English', af: 'Afrikaans', am: 'አማርኛ', ar: 'العربية', az: 'Azərbaycan', bg: 'Български', bn: 'বাংলা', ca: 'Català',
  cs: 'Čeština', da: 'Dansk', de: 'Deutsch', el: 'Ελληνικά', es: 'Español', et: 'Eesti', eu: 'Euskara', fa: 'فارسی',
  fi: 'Suomi', fil: 'Filipino', fr: 'Français', gl: 'Galego', gu: 'ગુજરાતી', he: 'עברית', hi: 'हिन्दी', hr: 'Hrvatski',
  hu: 'Magyar', hy: 'Հայերեն', id: 'Indonesia', is: 'Íslenska', it: 'Italiano', ja: '日本語', ka: 'ქართული', kk: 'Қазақ тілі',
  km: 'ខ្មែរ', kn: 'ಕನ್ನಡ', ko: '한국어', lo: 'ລາວ', lt: 'Lietuvių', lv: 'Latviešu', mk: 'Македонски', ml: 'മലയാളം',
  mn: 'Монгол', mr: 'मराठी', ms: 'Melayu', my: 'မြန်မာ', nb: 'Norsk', ne: 'नेपाली', nl: 'Nederlands', or: 'ଓଡ଼ିଆ', pa: 'ਪੰਜਾਬੀ',
  pl: 'Polski', 'pt-BR': 'Português (Brasil)', 'pt-PT': 'Português (Portugal)', ro: 'Română', ru: 'Русский', si: 'සිංහල',
  sk: 'Slovenčina', sl: 'Slovenščina', sq: 'Shqip', sr: 'Српски', sv: 'Svenska', sw: 'Kiswahili', ta: 'தமிழ்', te: 'తెలుగు',
  th: 'ไทย', tr: 'Türkçe', uk: 'Українська', ur: 'اردو', uz: 'O‘zbek', vi: 'Tiếng Việt', 'zh-Hans': '简体中文', 'zh-Hant': '繁體中文',
} as const;

/** English names, so support staff or a manager can find a language they cannot read. The app's engine has no Intl.DisplayNames. */
export const ENGLISH_NAMES: Readonly<Record<keyof typeof LANGUAGES, string>> = {
  en: 'English', af: 'Afrikaans', am: 'Amharic', ar: 'Arabic', az: 'Azerbaijani', bg: 'Bulgarian', bn: 'Bangla', ca: 'Catalan',
  cs: 'Czech', da: 'Danish', de: 'German', el: 'Greek', es: 'Spanish', et: 'Estonian', eu: 'Basque', fa: 'Persian',
  fi: 'Finnish', fil: 'Filipino', fr: 'French', gl: 'Galician', gu: 'Gujarati', he: 'Hebrew', hi: 'Hindi', hr: 'Croatian',
  hu: 'Hungarian', hy: 'Armenian', id: 'Indonesian', is: 'Icelandic', it: 'Italian', ja: 'Japanese', ka: 'Georgian', kk: 'Kazakh',
  km: 'Khmer', kn: 'Kannada', ko: 'Korean', lo: 'Lao', lt: 'Lithuanian', lv: 'Latvian', mk: 'Macedonian', ml: 'Malayalam',
  mn: 'Mongolian', mr: 'Marathi', ms: 'Malay', my: 'Burmese', nb: 'Norwegian', ne: 'Nepali', nl: 'Dutch', or: 'Odia', pa: 'Punjabi',
  pl: 'Polish', 'pt-BR': 'Portuguese (Brazil)', 'pt-PT': 'Portuguese (Portugal)', ro: 'Romanian', ru: 'Russian', si: 'Sinhala',
  sk: 'Slovak', sl: 'Slovenian', sq: 'Albanian', sr: 'Serbian', sv: 'Swedish', sw: 'Swahili', ta: 'Tamil', te: 'Telugu',
  th: 'Thai', tr: 'Turkish', uk: 'Ukrainian', ur: 'Urdu', uz: 'Uzbek', vi: 'Vietnamese', 'zh-Hans': 'Chinese (Simplified)', 'zh-Hant': 'Chinese (Traditional)',
};

export type LanguageTag = keyof typeof LANGUAGES;
export const LANGUAGE_TAGS = Object.keys(LANGUAGES) as LanguageTag[];
export const isLanguageTag = (value: string): value is LanguageTag => Object.hasOwn(LANGUAGES, value);
