/**
 * Text for the Settings switch, in every language the Foundry apps ship. Each entry says the same
 * three things: what the switch is, what is counted, and that entered content is never sent.
 * English is the source. Keep every language in step when the English changes.
 */
export interface SwitchText {
  title: string;
  caption: string;
}

export const SWITCH_TEXT = {
  en: {
    title: 'Share anonymous usage statistics',
    caption: 'App opens, session length and feature counts. Never the content you enter.',
  },
  ar: {
    title: 'مشاركة إحصاءات استخدام مجهولة الهوية',
    caption: 'مرات فتح التطبيق ومدة الجلسة وعدد مرات استخدام الميزات. لا يشمل أبدًا المحتوى الذي تُدخله.',
  },
  ca: {
    title: "Compartir estadístiques d'ús anònimes",
    caption: "Obertures de l'app, durada de la sessió i recompte de funcions. Mai el contingut introduït.",
  },
  cs: {
    title: 'Sdílet anonymní statistiky používání',
    caption: 'Spuštění aplikace, délka relace a počty použití funkcí. Nikdy zadaný obsah.',
  },
  da: {
    title: 'Del anonyme brugsstatistikker',
    caption: 'Åbninger af appen, sessionslængde og antal brug af funktioner. Aldrig indhold, du skriver.',
  },
  de: {
    title: 'Anonyme Nutzungsstatistiken teilen',
    caption: 'App-Starts, Sitzungsdauer und Funktionszähler. Niemals eingegebene Inhalte.',
  },
  el: {
    title: 'Κοινοποίηση ανώνυμων στατιστικών χρήσης',
    caption: 'Ανοίγματα εφαρμογής, διάρκεια συνεδρίας και μετρήσεις λειτουργιών. Ποτέ το περιεχόμενο που καταχωρείτε.',
  },
  es: {
    title: 'Compartir estadísticas de uso anónimas',
    caption: 'Aperturas de la app, duración de la sesión y recuento de funciones. Nunca el contenido introducido.',
  },
  fi: {
    title: 'Jaa nimettömiä käyttötilastoja',
    caption: 'Sovelluksen avaukset, istunnon pituus ja toimintojen käyttömäärät. Ei koskaan syötettyä sisältöä.',
  },
  fr: {
    title: "Partager des statistiques d'utilisation anonymes",
    caption: "Ouvertures de l'app, durée de session et nombre d'utilisations des fonctions. Jamais le contenu saisi.",
  },
  he: {
    title: 'שיתוף סטטיסטיקות שימוש אנונימיות',
    caption: 'פתיחות של האפליקציה, משך השימוש ומספר השימושים בתכונות. לעולם לא התוכן שמוזן.',
  },
  hi: {
    title: 'अनाम उपयोग आँकड़े साझा करें',
    caption: 'ऐप कितनी बार खुला, सत्र की अवधि और फ़ीचर उपयोग की गिनती। आपकी दर्ज की गई सामग्री कभी नहीं।',
  },
  hr: {
    title: 'Dijeli anonimnu statistiku korištenja',
    caption: 'Otvaranja aplikacije, trajanje sesije i broj korištenja značajki. Nikad uneseni sadržaj.',
  },
  hu: {
    title: 'Névtelen használati statisztikák megosztása',
    caption: 'Alkalmazásmegnyitások, munkamenethossz és funkcióhasználati számok. Soha nem a beírt tartalom.',
  },
  id: {
    title: 'Bagikan statistik penggunaan anonim',
    caption: 'Jumlah aplikasi dibuka, durasi sesi, dan jumlah penggunaan fitur. Tidak pernah konten yang dimasukkan.',
  },
  it: {
    title: "Condividi statistiche d'uso anonime",
    caption: "Aperture dell'app, durata della sessione e conteggi delle funzioni. Mai i contenuti inseriti.",
  },
  ja: {
    title: '匿名の利用統計を共有',
    caption: 'アプリの起動回数、利用時間、機能の使用回数のみ。入力した内容は送信されません。',
  },
  ko: {
    title: '익명 사용 통계 공유',
    caption: '앱 실행 횟수, 세션 시간, 기능 사용 횟수만 보냅니다. 입력한 내용은 보내지 않습니다.',
  },
  ms: {
    title: 'Kongsi statistik penggunaan tanpa nama',
    caption: 'Bilangan aplikasi dibuka, tempoh sesi dan kiraan penggunaan ciri. Tidak sekali-kali kandungan yang dimasukkan.',
  },
  nb: {
    title: 'Del anonym bruksstatistikk',
    caption: 'Appåpninger, øktlengde og antall bruk av funksjoner. Aldri innhold du skriver inn.',
  },
  nl: {
    title: 'Anonieme gebruiksstatistieken delen',
    caption: 'App-starts, sessieduur en hoe vaak functies worden gebruikt. Nooit ingevoerde inhoud.',
  },
  pl: {
    title: 'Udostępniaj anonimowe statystyki użycia',
    caption: 'Uruchomienia aplikacji, długość sesji i liczba użyć funkcji. Nigdy wprowadzone treści.',
  },
  'pt-BR': {
    title: 'Compartilhar estatísticas de uso anônimas',
    caption: 'Aberturas do app, duração da sessão e contagem de recursos usados. Nunca o conteúdo digitado.',
  },
  'pt-PT': {
    title: 'Partilhar estatísticas de utilização anónimas',
    caption: 'Aberturas da app, duração da sessão e contagem de funcionalidades usadas. Nunca o conteúdo introduzido.',
  },
  ro: {
    title: 'Trimite statistici de utilizare anonime',
    caption: 'Deschideri ale aplicației, durata sesiunii și numărul de utilizări ale funcțiilor. Niciodată conținutul introdus.',
  },
  ru: {
    title: 'Отправлять анонимную статистику использования',
    caption: 'Запуски приложения, длительность сеанса и счётчики использования функций. Никогда не введённые данные.',
  },
  sk: {
    title: 'Zdieľať anonymné štatistiky používania',
    caption: 'Spustenia aplikácie, dĺžka relácie a počty použitia funkcií. Nikdy zadaný obsah.',
  },
  sv: {
    title: 'Dela anonym användningsstatistik',
    caption: 'Appstarter, sessionslängd och hur ofta funktioner används. Aldrig innehåll du skriver in.',
  },
  th: {
    title: 'แชร์สถิติการใช้งานแบบไม่ระบุตัวตน',
    caption: 'จำนวนครั้งที่เปิดแอป ระยะเวลาการใช้งาน และจำนวนการใช้ฟีเจอร์ ไม่รวมเนื้อหาที่คุณป้อน',
  },
  tr: {
    title: 'Anonim kullanım istatistiklerini paylaş',
    caption: 'Uygulama açılışları, oturum süresi ve özellik kullanım sayıları. Girilen içerik asla gönderilmez.',
  },
  uk: {
    title: 'Надсилати анонімну статистику використання',
    caption: 'Запуски застосунку, тривалість сеансу та лічильники використання функцій. Ніколи не введені дані.',
  },
  vi: {
    title: 'Chia sẻ thống kê sử dụng ẩn danh',
    caption: 'Số lần mở ứng dụng, thời lượng phiên và số lần dùng tính năng. Không bao giờ gồm nội dung bạn nhập.',
  },
  'zh-Hans': {
    title: '共享匿名使用统计',
    caption: '仅包括应用打开次数、使用时长和功能使用次数，绝不包括你输入的内容。',
  },
  'zh-Hant': {
    title: '分享匿名使用統計',
    caption: '僅包括 App 開啟次數、使用時長和功能使用次數，絕不包括你輸入的內容。',
  },
} as const satisfies Record<string, SwitchText>;

export type SwitchLocale = keyof typeof SWITCH_TEXT;

const ALIASES: Readonly<Record<string, SwitchLocale>> = { iw: 'he', in: 'id', no: 'nb', nn: 'nb' };
const TRADITIONAL_REGIONS = new Set(['TW', 'HK', 'MO']);

/** Maps a BCP 47 tag ("de-AT", "zh-Hant-TW", "pt_PT") to a supported language, English otherwise. */
export function switchLocale(tag: string | undefined): SwitchLocale {
  const parts = (tag ?? '').trim().replace(/_/g, '-').split('-').filter(Boolean);
  const lang = parts[0]?.toLowerCase() ?? '';
  const rest = parts.slice(1);
  if (lang === 'zh') {
    const script = rest.find((p) => p.length === 4)?.toLowerCase();
    if (script === 'hant') return 'zh-Hant';
    if (script === 'hans') return 'zh-Hans';
    return rest.some((p) => TRADITIONAL_REGIONS.has(p.toUpperCase())) ? 'zh-Hant' : 'zh-Hans';
  }
  if (lang === 'pt')
    return rest.some((p) => p.length === 2 && p.toUpperCase() !== 'BR') ? 'pt-PT' : 'pt-BR';
  const aliased = ALIASES[lang];
  if (aliased) return aliased;
  return Object.prototype.hasOwnProperty.call(SWITCH_TEXT, lang) ? (lang as SwitchLocale) : 'en';
}

export function switchText(tag: string | undefined): SwitchText {
  return SWITCH_TEXT[switchLocale(tag)];
}
