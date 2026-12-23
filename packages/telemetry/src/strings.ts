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
    caption:
      'مرات فتح التطبيق ومدة الجلسة وعدد مرات استخدام الميزات. لا يشمل أبدًا المحتوى الذي تُدخله.',
  },
  ca: {
    title: "Compartir estadístiques d'ús anònimes",
    caption:
      "Obertures de l'app, durada de la sessió i recompte de funcions. Mai el contingut introduït.",
  },
  cs: {
    title: 'Sdílet anonymní statistiky používání',
    caption: 'Spuštění aplikace, délka relace a počty použití funkcí. Nikdy zadaný obsah.',
  },
  da: {
    title: 'Del anonyme brugsstatistikker',
    caption:
      'Åbninger af appen, sessionslængde og antal brug af funktioner. Aldrig indhold, du skriver.',
  },
  de: {
    title: 'Anonyme Nutzungsstatistiken teilen',
    caption: 'App-Starts, Sitzungsdauer und Funktionszähler. Niemals eingegebene Inhalte.',
  },
  el: {
    title: 'Κοινοποίηση ανώνυμων στατιστικών χρήσης',
    caption:
      'Ανοίγματα εφαρμογής, διάρκεια συνεδρίας και μετρήσεις λειτουργιών. Ποτέ το περιεχόμενο που καταχωρείτε.',
  },
  es: {
    title: 'Compartir estadísticas de uso anónimas',
    caption:
      'Aperturas de la app, duración de la sesión y recuento de funciones. Nunca el contenido introducido.',
  },
  fi: {
    title: 'Jaa nimettömiä käyttötilastoja',
    caption:
      'Sovelluksen avaukset, istunnon pituus ja toimintojen käyttömäärät. Ei koskaan syötettyä sisältöä.',
  },
  fr: {
    title: "Partager des statistiques d'utilisation anonymes",
    caption:
      "Ouvertures de l'app, durée de session et nombre d'utilisations des fonctions. Jamais le contenu saisi.",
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
    caption:
      'Otvaranja aplikacije, trajanje sesije i broj korištenja značajki. Nikad uneseni sadržaj.',
  },
  hu: {
    title: 'Névtelen használati statisztikák megosztása',
    caption:
      'Alkalmazásmegnyitások, munkamenethossz és funkcióhasználati számok. Soha nem a beírt tartalom.',
  },
  id: {
    title: 'Bagikan statistik penggunaan anonim',
    caption:
      'Jumlah aplikasi dibuka, durasi sesi, dan jumlah penggunaan fitur. Tidak pernah konten yang dimasukkan.',
  },
  it: {
    title: "Condividi statistiche d'uso anonime",
    caption:
      "Aperture dell'app, durata della sessione e conteggi delle funzioni. Mai i contenuti inseriti.",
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
    caption:
      'Bilangan aplikasi dibuka, tempoh sesi dan kiraan penggunaan ciri. Tidak sekali-kali kandungan yang dimasukkan.',
  },
  nb: {
    title: 'Del anonym bruksstatistikk',
    caption: 'Appåpninger, øktlengde og antall bruk av funksjoner. Aldri innhold du skriver inn.',
  },
  nl: {
    title: 'Anonieme gebruiksstatistieken delen',
    caption:
      'App-starts, sessieduur en hoe vaak functies worden gebruikt. Nooit ingevoerde inhoud.',
  },
  pl: {
    title: 'Udostępniaj anonimowe statystyki użycia',
    caption:
      'Uruchomienia aplikacji, długość sesji i liczba użyć funkcji. Nigdy wprowadzone treści.',
  },
  'pt-BR': {
    title: 'Compartilhar estatísticas de uso anônimas',
    caption:
      'Aberturas do app, duração da sessão e contagem de recursos usados. Nunca o conteúdo digitado.',
  },
  'pt-PT': {
    title: 'Partilhar estatísticas de utilização anónimas',
    caption:
      'Aberturas da app, duração da sessão e contagem de funcionalidades usadas. Nunca o conteúdo introduzido.',
  },
  ro: {
    title: 'Trimite statistici de utilizare anonime',
    caption:
      'Deschideri ale aplicației, durata sesiunii și numărul de utilizări ale funcțiilor. Niciodată conținutul introdus.',
  },
  ru: {
    title: 'Отправлять анонимную статистику использования',
    caption:
      'Запуски приложения, длительность сеанса и счётчики использования функций. Никогда не введённые данные.',
  },
  sk: {
    title: 'Zdieľať anonymné štatistiky používania',
    caption: 'Spustenia aplikácie, dĺžka relácie a počty použitia funkcií. Nikdy zadaný obsah.',
  },
  sv: {
    title: 'Dela anonym användningsstatistik',
    caption:
      'Appstarter, sessionslängd och hur ofta funktioner används. Aldrig innehåll du skriver in.',
  },
  th: {
    title: 'แชร์สถิติการใช้งานแบบไม่ระบุตัวตน',
    caption: 'จำนวนครั้งที่เปิดแอป ระยะเวลาการใช้งาน และจำนวนการใช้ฟีเจอร์ ไม่รวมเนื้อหาที่คุณป้อน',
  },
  tr: {
    title: 'Anonim kullanım istatistiklerini paylaş',
    caption:
      'Uygulama açılışları, oturum süresi ve özellik kullanım sayıları. Girilen içerik asla gönderilmez.',
  },
  uk: {
    title: 'Надсилати анонімну статистику використання',
    caption:
      'Запуски застосунку, тривалість сеансу та лічильники використання функцій. Ніколи не введені дані.',
  },
  vi: {
    title: 'Chia sẻ thống kê sử dụng ẩn danh',
    caption:
      'Số lần mở ứng dụng, thời lượng phiên và số lần dùng tính năng. Không bao giờ gồm nội dung bạn nhập.',
  },
  'zh-Hans': {
    title: '共享匿名使用统计',
    caption: '仅包括应用打开次数、使用时长和功能使用次数，绝不包括你输入的内容。',
  },
  'zh-Hant': {
    title: '分享匿名使用統計',
    caption: '僅包括 App 開啟次數、使用時長和功能使用次數，絕不包括你輸入的內容。',
  },
  af: {
    title: 'Deel anonieme gebruikstatistieke',
    caption:
      'Kere wat die app oopgemaak word, sessieduur en hoe dikwels funksies gebruik word. Nooit die inhoud wat jy invoer nie.',
  },
  am: {
    title: 'ማንነትን የማይገልጽ የአጠቃቀም ስታቲስቲክስ ያጋሩ',
    caption: 'መተግበሪያው የተከፈተበት ብዛት፣ የአጠቃቀም ጊዜ ርዝመት እና የባህሪያት አጠቃቀም ቆጠራ። የሚያስገቡት ይዘት ፈጽሞ አይላክም።',
  },
  az: {
    title: 'Anonim istifadə statistikasını paylaş',
    caption:
      'Tətbiqin açılışları, sessiyanın müddəti və funksiyaların istifadə sayı. Daxil etdiyiniz məzmun heç vaxt göndərilmir.',
  },
  bg: {
    title: 'Споделяне на анонимна статистика за употреба',
    caption:
      'Отваряния на приложението, продължителност на сесиите и броячи на функциите. Никога съдържанието, което въвеждате.',
  },
  bn: {
    title: 'নাম-পরিচয়হীন ব্যবহারের পরিসংখ্যান শেয়ার করুন',
    caption:
      'অ্যাপ কতবার খোলা হল, সেশন কতক্ষণ চলল আর কোন ফিচার কতবার ব্যবহার হল। আপনি যা লেখেন তা কখনও নয়।',
  },
  et: {
    title: 'Jaga anonüümset kasutusstatistikat',
    caption:
      'Rakenduse avamised, seansi pikkus ja funktsioonide kasutuskorrad. Mitte kunagi sisestatud sisu.',
  },
  eu: {
    title: 'Partekatu erabilera-estatistika anonimoak',
    caption:
      'Aplikazioaren irekierak, saioaren iraupena eta funtzioen erabilera-kopuruak. Inoiz ez zuk idazten duzun edukia.',
  },
  fa: {
    title: 'ارسال آمار استفاده ناشناس',
    caption:
      'دفعات باز کردن برنامه، مدت استفاده و تعداد استفاده از امکانات. محتوایی که وارد می‌کنید هرگز ارسال نمی‌شود.',
  },
  fil: {
    title: 'Ibahagi ang anonymous na datos ng paggamit',
    caption:
      'Pagbukas ng app, haba ng session at bilang ng gamit ng mga feature. Hindi kailanman ang inilalagay mo.',
  },
  gl: {
    title: 'Compartir estatísticas de uso anónimas',
    caption:
      'Aperturas da app, duración da sesión e reconto de funcións. Nunca o contido que introduces.',
  },
  gu: {
    title: 'નામ વગરના વપરાશના આંકડા શેર કરો',
    caption: 'એપ કેટલી વાર ખૂલી, સેશન કેટલું ચાલ્યું અને કયું ફીચર કેટલી વાર વપરાયું. તમે નાખેલું લખાણ ક્યારેય નહીં.',
  },
  hy: {
    title: 'Ուղարկել անանուն օգտագործման վիճակագրություն',
    caption:
      'Հավելվածի բացումներ, օգտագործման տևողություն և գործառույթների հաշվիչներ։ Ձեր մուտքագրած բովանդակությունը երբեք չի ուղարկվում։',
  },
  is: {
    title: 'Deila nafnlausum notkunargögnum',
    caption:
      'Opnanir appsins, lengd notkunarlota og fjöldi aðgerða. Aldrei efnið sem þú slærð inn.',
  },
  ka: {
    title: 'გამოყენების ანონიმური სტატისტიკის გაგზავნა',
    caption:
      'აპის გახსნები, სესიის ხანგრძლივობა და ფუნქციების გამოყენების რაოდენობა. თქვენ მიერ შეყვანილი შინაარსი არასდროს იგზავნება.',
  },
  kk: {
    title: 'Анонимді пайдалану статистикасын жіберу',
    caption:
      'Қолданбаның ашылуы, сеанс ұзақтығы және функцияларды пайдалану саны. Сіз енгізген мазмұн ешқашан жіберілмейді.',
  },
  km: {
    title: 'ចែករំលែកស្ថិតិប្រើប្រាស់អនាមិក',
    caption: 'ចំនួនដងបើកកម្មវិធី រយៈពេលប្រើ និងចំនួនដងប្រើមុខងារ។ មិនដែលរួមបញ្ចូលខ្លឹមសារដែលអ្នកវាយបញ្ចូលទេ។',
  },
  kn: {
    title: 'ಅನಾಮಧೇಯ ಬಳಕೆ ಅಂಕಿಅಂಶ ಹಂಚಿ',
    caption: 'ಆ್ಯಪ್ ತೆರೆದ ಸಲಗಳು, ಸೆಷನ್ ಅವಧಿ ಮತ್ತು ವೈಶಿಷ್ಟ್ಯ ಬಳಕೆಯ ಎಣಿಕೆ. ನೀವು ನಮೂದಿಸುವ ವಿಷಯ ಎಂದಿಗೂ ಇಲ್ಲ.',
  },
  lo: {
    title: 'ແບ່ງປັນສະຖິຕິການໃຊ້ງານແບບບໍ່ລະບຸຕົວຕົນ',
    caption: 'ຈຳນວນເທື່ອທີ່ເປີດແອັບ, ໄລຍະເວລາໃຊ້ງານ ແລະ ຈຳນວນການໃຊ້ຟີເຈີ ບໍ່ລວມເນື້ອຫາທີ່ທ່ານປ້ອນຢ່າງເດັດຂາດ',
  },
  lt: {
    title: 'Bendrinti anoniminę naudojimo statistiką',
    caption:
      'Programėlės atidarymai, seanso trukmė ir funkcijų naudojimo skaičius. Niekada jūsų įvestas turinys.',
  },
  lv: {
    title: 'Kopīgot anonīmu lietošanas statistiku',
    caption:
      'Lietotnes atvēršanas reizes, sesijas ilgums un funkciju lietošanas skaits. Nekad jūsu ievadītais saturs.',
  },
  mk: {
    title: 'Споделувај анонимна статистика за користење',
    caption:
      'Отворања на апликацијата, траење на сесиите и бројачи на функциите. Никогаш содржината што ја внесувате.',
  },
  ml: {
    title: 'അജ്ഞാത ഉപയോഗ കണക്കുകൾ പങ്കിടുക',
    caption: 'ആപ്പ് തുറന്ന തവണകൾ, സെഷൻ ദൈർഘ്യം, ഫീച്ചർ ഉപയോഗ എണ്ണം. നിങ്ങൾ നൽകുന്ന ഉള്ളടക്കം ഒരിക്കലും ഇല്ല.',
  },
  mn: {
    title: 'Нэргүй ашиглалтын статистик илгээх',
    caption:
      'Апп нээсэн тоо, ашигласан хугацаа, функц ашигласан тоо. Таны оруулсан агуулгыг хэзээ ч илгээхгүй.',
  },
  mr: {
    title: 'निनावी वापर आकडेवारी शेअर करा',
    caption:
      'अ‍ॅप किती वेळा उघडले, सेशन किती वेळ चालले आणि फीचर किती वेळा वापरले. तुम्ही टाकलेला मजकूर कधीच नाही.',
  },
  my: {
    title: 'အမည်မဖော်သော အသုံးပြုမှု စာရင်းအင်း မျှဝေရန်',
    caption:
      'အက်ပ်ဖွင့်သည့်အကြိမ်၊ အသုံးပြုချိန်နှင့် လုပ်ဆောင်ချက် အသုံးပြုသည့် အရေအတွက်။ သင်ထည့်သွင်းသော အကြောင်းအရာ ဘယ်တော့မှ မပါပါ။',
  },
  ne: {
    title: 'बेनामी प्रयोग तथ्याङ्क सेयर गर्नुहोस्',
    caption:
      'एप कति पटक खुल्यो, सेसन कति लामो भयो र कुन फिचर कति पटक चलाइयो। तपाईंले टिपेको कुरा कहिल्यै होइन।',
  },
  or: {
    title: 'ପରିଚୟବିହୀନ ବ୍ୟବହାର ପରିସଂଖ୍ୟାନ ସେୟାର କରନ୍ତୁ',
    caption:
      'ଆପ୍ କେତେ ଥର ଖୋଲିଲା, କେତେ ସମୟ ଚାଲିଲା ଓ କେଉଁ ଫିଚର କେତେ ଥର ବ୍ୟବହାର ହେଲା। ଆପଣ ଲେଖୁଥିବା ତଥ୍ୟ କେବେ ନୁହେଁ।',
  },
  pa: {
    title: 'ਗੁਮਨਾਮ ਵਰਤੋਂ ਦੇ ਅੰਕੜੇ ਸ਼ੇਅਰ ਕਰੋ',
    caption: 'ਐਪ ਕਿੰਨੀ ਵਾਰ ਖੁੱਲ੍ਹੀ, ਸੈਸ਼ਨ ਕਿੰਨਾ ਚੱਲਿਆ ਤੇ ਕਿਹੜਾ ਫੀਚਰ ਕਿੰਨੀ ਵਾਰ ਵਰਤਿਆ। ਤੁਹਾਡੀ ਭਰੀ ਸਮੱਗਰੀ ਕਦੇ ਨਹੀਂ।',
  },
  si: {
    title: 'නිර්නාමික භාවිත සංඛ්‍යාලේඛන බෙදාගන්න',
    caption: 'යෙදුම ඇරිය වාර, සැසියේ දිග සහ විශේෂාංග භාවිත කළ ගණන්. ඔබ ඇතුළත් කරන දේ කිසිවිටෙක නොවේ.',
  },
  sl: {
    title: 'Deli anonimno statistiko uporabe',
    caption:
      'Odpiranja aplikacije, dolžina seje in število uporab funkcij. Nikoli vsebina, ki jo vnesete.',
  },
  sq: {
    title: 'Ndaj statistika anonime përdorimi',
    caption:
      'Hapjet e aplikacionit, kohëzgjatja e sesionit dhe numri i përdorimeve të funksioneve. Kurrë përmbajtja që shkruani.',
  },
  sr: {
    title: 'Дели анонимну статистику коришћења',
    caption: 'Отварања апликације, трајање сесија и бројачи функција. Никада садржај који уносите.',
  },
  sw: {
    title: 'Shiriki takwimu za matumizi bila kutambulisha',
    caption:
      'Mara programu inapofunguliwa, muda wa matumizi na idadi ya matumizi ya vipengele. Kamwe si maudhui unayoandika.',
  },
  ta: {
    title: 'அடையாளமற்ற பயன்பாட்டுப் புள்ளிவிவரங்களைப் பகிர்',
    caption:
      'செயலி திறப்புகள், பயன்பாட்டு நேரம், அம்சப் பயன்பாட்டு எண்ணிக்கை. நீங்கள் உள்ளிடும் உள்ளடக்கம் ஒருபோதும் இல்லை.',
  },
  te: {
    title: 'అజ్ఞాత వినియోగ గణాంకాలు షేర్ చేయి',
    caption: 'యాప్ ఎన్నిసార్లు తెరిచారు, సెషన్ నిడివి, ఫీచర్ల వాడకం లెక్కలు. మీరు నమోదు చేసే సమాచారం ఎప్పటికీ పంపబడదు.',
  },
  ur: {
    title: 'گمنام استعمال کے اعداد و شمار بھیجیں',
    caption:
      'ایپ کھلنے کی تعداد، استعمال کا دورانیہ اور خصوصیات کے استعمال کی گنتی۔ آپ کا درج کیا ہوا مواد کبھی نہیں بھیجا جاتا۔',
  },
  uz: {
    title: 'Anonim foydalanish statistikasini ulashish',
    caption:
      'Ilova ochilishlari, seans davomiyligi va funksiyalardan foydalanish soni. Siz kiritgan ma’lumotlar hech qachon yuborilmaydi.',
  },
} as const satisfies Record<string, SwitchText>;

export type SwitchLocale = keyof typeof SWITCH_TEXT;

const ALIASES: Readonly<Record<string, SwitchLocale>> = {
  iw: 'he',
  in: 'id',
  no: 'nb',
  nn: 'nb',
  tl: 'fil',
};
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
