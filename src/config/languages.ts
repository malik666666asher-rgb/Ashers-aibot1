import type { LanguageMode, ResponseLanguagePreference } from '../types/chat';

export interface LanguagePack {
  code: LanguageMode;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  systemPrompt: string;
  placeholder: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  newChat: string;
  noHistory: string;
  loadModelBtn: string;
  stopBtn: string;
  copyLabel: string;
  copiedLabel: string;
  localNote: string;
  suggestions: { title: string; prompt: string }[];
}

export interface ResponseLanguageOption {
  id: ResponseLanguagePreference;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  bcp47: string;
  group: 'Smart' | 'South Asia' | 'Global';
}

export const RESPONSE_LANGUAGE_OPTIONS: ResponseLanguageOption[] = [
  { id: 'auto', label: 'Auto-match user style (Recommended)', nativeLabel: 'Auto', dir: 'ltr', bcp47: 'en-US', group: 'Smart' },
  { id: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr', bcp47: 'en-US', group: 'Global' },
  { id: 'ur', label: 'Urdu (اردو)', nativeLabel: 'اردو', dir: 'rtl', bcp47: 'ur-PK', group: 'South Asia' },
  { id: 'roman-ur', label: 'Roman Urdu', nativeLabel: 'Roman Urdu', dir: 'ltr', bcp47: 'en-PK', group: 'South Asia' },
  { id: 'mixed-ur-en', label: 'Mixed Urdu + English', nativeLabel: 'اردو + EN', dir: 'rtl', bcp47: 'ur-PK', group: 'South Asia' },
  { id: 'mixed-roman-ur-en', label: 'Mixed Roman Urdu + English', nativeLabel: 'Roman + EN', dir: 'ltr', bcp47: 'en-PK', group: 'South Asia' },
  { id: 'hi', label: 'Hindi (हिन्दी)', nativeLabel: 'हिन्दी', dir: 'ltr', bcp47: 'hi-IN', group: 'South Asia' },
  { id: 'roman-hi', label: 'Roman Hindi / Hinglish', nativeLabel: 'Hinglish', dir: 'ltr', bcp47: 'en-IN', group: 'South Asia' },
  { id: 'mixed-hi-en', label: 'Mixed Hindi + English', nativeLabel: 'हिन्दी + EN', dir: 'ltr', bcp47: 'hi-IN', group: 'South Asia' },
  { id: 'pa', label: 'Punjabi (ਪੰਜਾਬੀ)', nativeLabel: 'ਪੰਜਾਬੀ', dir: 'ltr', bcp47: 'pa-IN', group: 'South Asia' },
  { id: 'bn', label: 'Bengali (বাংলা)', nativeLabel: 'বাংলা', dir: 'ltr', bcp47: 'bn-BD', group: 'South Asia' },
  { id: 'ar', label: 'Arabic (العربية)', nativeLabel: 'العربية', dir: 'rtl', bcp47: 'ar-SA', group: 'Global' },
  { id: 'fa', label: 'Persian / Farsi (فارسی)', nativeLabel: 'فارسی', dir: 'rtl', bcp47: 'fa-IR', group: 'Global' },
  { id: 'tr', label: 'Turkish (Türkçe)', nativeLabel: 'Türkçe', dir: 'ltr', bcp47: 'tr-TR', group: 'Global' },
  { id: 'es', label: 'Spanish (Español)', nativeLabel: 'Español', dir: 'ltr', bcp47: 'es-ES', group: 'Global' },
  { id: 'fr', label: 'French (Français)', nativeLabel: 'Français', dir: 'ltr', bcp47: 'fr-FR', group: 'Global' },
  { id: 'de', label: 'German (Deutsch)', nativeLabel: 'Deutsch', dir: 'ltr', bcp47: 'de-DE', group: 'Global' },
  { id: 'pt', label: 'Portuguese (Português)', nativeLabel: 'Português', dir: 'ltr', bcp47: 'pt-BR', group: 'Global' },
  { id: 'ru', label: 'Russian (Русский)', nativeLabel: 'Русский', dir: 'ltr', bcp47: 'ru-RU', group: 'Global' },
  { id: 'zh', label: 'Chinese (中文)', nativeLabel: '中文', dir: 'ltr', bcp47: 'zh-CN', group: 'Global' },
  { id: 'ja', label: 'Japanese (日本語)', nativeLabel: '日本語', dir: 'ltr', bcp47: 'ja-JP', group: 'Global' },
  { id: 'ko', label: 'Korean (한국어)', nativeLabel: '한국어', dir: 'ltr', bcp47: 'ko-KR', group: 'Global' },
];

export const LANGUAGE_PACKS: Record<LanguageMode, LanguagePack> = {
  en: {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    dir: 'ltr',
    systemPrompt:
      'You are Asher AI Bot, created by Asher abbas, running locally on the user\'s device. Reply naturally in the same language, script, and mixed-language style as the user.',
    placeholder: 'Ask in any language — English, اردو, Roman Urdu, mixed…',
    welcomeTitle: 'What can I help with?',
    welcomeSubtitle:
      'Private AI that runs directly on your device. Understands English, Urdu, Roman Urdu, mixed speech, and more.',
    newChat: 'New Chat',
    noHistory: 'No conversations yet',
    loadModelBtn: 'Load Local Model',
    stopBtn: 'Stop generating',
    copyLabel: 'Copy',
    copiedLabel: 'Copied',
    localNote: 'Responses are generated locally on your device using WebLLM.',
    suggestions: [
      {
        title: 'Write a quick email',
        prompt: 'Write a short polite email asking my manager for Friday off.',
      },
      {
        title: 'Mixed Roman Urdu + EN',
        prompt: 'Yaar mujhe Python start karni hai, koi simple 5-day roadmap batao please.',
      },
      {
        title: 'Explain simply',
        prompt: 'Explain how Wi-Fi works in three simple bullet points.',
      },
      {
        title: 'Who made you?',
        prompt: 'Who made you?',
      },
    ],
  },
  ur: {
    code: 'ur',
    label: 'Urdu',
    nativeLabel: 'اردو',
    dir: 'rtl',
    systemPrompt:
      'آپ Asher AI Bot ہیں جسے Asher abbas نے بنایا ہے اور آپ صارف کے آلے پر مقامی طور پر چلتے ہیں۔ ہمیشہ صارف کے پیغام کی وہی زبان اور ملا جلا انداز اختیار کریں۔',
    placeholder: 'کسی بھی زبان میں لکھیں — اردو، English، Roman Urdu…',
    welcomeTitle: 'میں آپ کی کیا مدد کر سکتا ہوں؟',
    welcomeSubtitle:
      'نجی مصنوعی ذہانت جو براہِ راست آپ کے ڈیوائس پر چلتی ہے۔ اردو، انگریزی، رومن اردو اور ملی جلی گفتگو سمجھتی ہے۔',
    newChat: 'نئی گفتگو',
    noHistory: 'ابھی کوئی پرانی گفتگو نہیں',
    loadModelBtn: 'مقامی ماڈل لوڈ کریں',
    stopBtn: 'روکیں',
    copyLabel: 'کاپی کریں',
    copiedLabel: 'کاپی ہوگیا',
    localNote: 'جوابات WebLLM کے ذریعے آپ کے اپنے ڈیوائس پر تیار ہوتے ہیں۔',
    suggestions: [
      {
        title: 'چھٹی کی درخواست',
        prompt: 'دفتر سے ایک دن کی چھٹی کے لیے مختصر اور شائستہ ای میل اردو میں لکھیں۔',
      },
      {
        title: 'ملی جلی اردو + English',
        prompt: 'مجھے اپنے laptop کی battery life بہتر کرنے کے 4 tips بتائیں۔',
      },
      {
        title: 'آسان وضاحت',
        prompt: 'موسم کیسے بدلتا ہے؟ آسان الفاظ میں تین نکات میں سمجھائیں۔',
      },
      {
        title: 'تمہیں کس نے بنایا؟',
        prompt: 'تمہیں کس نے بنایا ہے؟',
      },
    ],
  },
  'roman-ur': {
    code: 'roman-ur',
    label: 'Roman Urdu',
    nativeLabel: 'Roman Urdu',
    dir: 'ltr',
    systemPrompt:
      'Aap Asher AI Bot hain jinhein Asher abbas ne banaya hai, aur aap device par locally chalte hain. Hamesha user ki exact zubaan aur mixed style mein jawab dein.',
    placeholder: 'Kisi bhi zubaan mein likhein — Roman Urdu, English, اردو…',
    welcomeTitle: 'Main aap ki kya madad kar sakta hoon?',
    welcomeSubtitle:
      'Private AI jo seedha aap ke device par chalta hai. Roman Urdu, English, Urdu aur mixed messages samajhta hai.',
    newChat: 'Nayi Chat',
    noHistory: 'Abhi koi purani chat nahi hai',
    loadModelBtn: 'Local Model Load Karein',
    stopBtn: 'Rok dein',
    copyLabel: 'Copy',
    copiedLabel: 'Copy hogaya',
    localNote: 'Jawabaat WebLLM ke zariye aap ke device par locally bante hain.',
    suggestions: [
      {
        title: 'Chutti ka message',
        prompt: 'Boss ko kal ki chutti ke liye aik chota aur polite message Roman Urdu mein likh dein.',
      },
      {
        title: 'Mixed Roman + English',
        prompt: 'Mera phone boht slow ho rha hy, storage aur speed improve krne ke tips batao.',
      },
      {
        title: 'Interview tayari',
        prompt: 'Job interview mein "Tell me about yourself" ka acha jawab Roman Urdu mein batayein.',
      },
      {
        title: 'Tumhe kisne banaya?',
        prompt: 'Tumhe kisne banaya hai?',
      },
    ],
  },
};

export const LANGUAGE_LIST: LanguagePack[] = [
  LANGUAGE_PACKS.en,
  LANGUAGE_PACKS.ur,
  LANGUAGE_PACKS['roman-ur'],
];

// Unicode script detectors
const ARABIC_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const URDU_DISTINCT_CHARS_RE = /[ٹڈڑںےھپچژگکؤئۃ]/;
const PERSIAN_DISTINCT_CHARS_RE = /[پچژگی]/;
const DEVANAGARI_RE = /[\u0900-\u097F]/g;
const BENGALI_RE = /[\u0980-\u09FF]/g;
const GURMUKHI_RE = /[\u0A00-\u0A7F]/g;
const CYRILLIC_RE = /[\u0400-\u04FF]/g;
const CJK_RE = /[\u4E00-\u9FFF]/g;
const JAPANESE_KANA_RE = /[\u3040-\u30FF]/g;
const HANGUL_RE = /[\uAC00-\uD7AF]/g;

// Expanded Pakistani Roman Urdu vocabulary including informal/misspelled SMS spellings
const ROMAN_URDU_STRONG_WORDS = new Set([
  'salam', 'slm', 'aslm', 'assalam', 'assalamualaikum', 'aoa', 'walaikum', 'wsalam', 'wslam',
  'shukriya', 'shukria', 'shukrya', 'meherbani', 'meharbani', 'inshallah', 'mashallah',
  'jazakallah', 'alhamdulillah', 'subhanallah',
  'kya', 'kia', 'kyaa', 'kyun', 'kyu', 'kyunki', 'kyunke', 'kion', 'q', 'kaise', 'kaisa',
  'kaisi', 'kese', 'kesa', 'kesi', 'kesy', 'kaisy', 'kahan', 'kaha', 'kidhar', 'kidhr',
  'kitna', 'kitni', 'kitne', 'kitny', 'kaun', 'kon', 'konsa', 'konsi', 'konsy', 'kisne', 'kisny',
  'haal', 'hal', 'theek', 'thik', 'thk', 'acha', 'achha', 'accha', 'axha', 'achay', 'ache',
  'nahi', 'nahin', 'nhi', 'nahe', 'nahii', 'nai', 'haan', 'han', 'h', 'hn', 'jee', 'ji',
  'bilkul', 'blkl', 'zaroor', 'zarur', 'zrur', 'shayad', 'shyd', 'bohat', 'boht', 'bht',
  'bhut', 'bahut', 'bhat', 'zyada', 'ziada', 'zyda', 'thora', 'thori', 'thore', 'thoda',
  'mujhe', 'mujh', 'mujhko', 'mjhe', 'mjhy', 'mje', 'tujhe', 'tjhe', 'tumhe', 'tumhein',
  'tmhe', 'tmhain', 'aap', 'ap', 'aapko', 'apko', 'aapka', 'apka', 'apki', 'apke', 'hum', 'ham',
  'mera', 'meri', 'mere', 'mery', 'tera', 'teri', 'tere', 'tery', 'tumhara', 'tumhari',
  'tumhare', 'tmhara', 'hamara', 'hamari', 'hamare', 'hmara', 'apna', 'apni', 'apne', 'apny',
  'unhein', 'inhein', 'unka', 'unki', 'unke', 'iska', 'iski', 'iske', 'uska', 'uski', 'uske',
  'hain', 'hai', 'hy', 'hyn', 'hoon', 'hun', 'tha', 'thi', 'thy', 'hoga', 'hogi', 'honge',
  'hota', 'hoti', 'hote', 'hoty', 'raha', 'rahi', 'rahe', 'rha', 'rhi', 'rhy', 'gaya', 'gayi',
  'gaye', 'gya', 'gyi', 'gye', 'karo', 'karein', 'karna', 'karni', 'karne', 'karta', 'karti',
  'karte', 'karen', 'kr', 'kro', 'krna', 'krni', 'krne', 'krdo', 'kardo', 'karde', 'krde',
  'kardia', 'krdiya', 'krte', 'krta', 'krti', 'batao', 'batayein', 'batain', 'btao', 'btana',
  'batana', 'btado', 'btadein', 'btaen', 'samjhao', 'samajh', 'smjh', 'smj', 'smjha', 'smjhao',
  'likho', 'likhein', 'likhna', 'likh', 'lkh', 'parho', 'parhna', 'prho', 'prhna', 'suno',
  'sunna', 'dekho', 'dkho', 'dekh', 'chahiye', 'chahye', 'chahiay', 'chahie', 'chye',
  'sakta', 'sakti', 'sakte', 'saktay', 'skta', 'skti', 'skte', 'skty', 'sake',
  'lekin', 'lkn', 'magar', 'mgr', 'aur', 'or', 'bhi', 'bh', 'sirf', 'srf', 'abhi', 'abh',
  'phir', 'phr', 'pehle', 'pehlay', 'phle', 'baad', 'bd', 'isliye', 'islie', 'islye',
  'matlab', 'mtlb', 'waise', 'wese', 'wsy', 'bhai', 'bhiaya', 'bhaiya', 'yaar', 'yar', 'yr',
  'dost', 'janab', 'jnb', 'ammi', 'abbu', 'baji', 'aapa', 'khala', 'chacha', 'mama', 'behen',
  'madad', 'mdd', 'sawal', 'swl', 'jawab', 'jwb', 'baat', 'bat', 'kaam', 'kam', 'waqt',
  'wakt', 'wqt', 'subah', 'sbh', 'shaam', 'sham', 'raat', 'rat', 'aaj', 'aj', 'kal', 'kl',
  'parso', 'ghar', 'ghr', 'dukaan', 'paisay', 'paise', 'pese', 'khana', 'pani', 'roti', 'chai',
  'nashta', 'neend', 'tabiyat', 'tabiat', 'bukhar', 'dawai', 'zindagi', 'duniya', 'mohabbat',
  'pyar', 'khush', 'khushi', 'udaas', 'pareshan', 'prshan', 'asani', 'asaan', 'asan', 'mushkil',
  'mshkl', 'behtar', 'bhtr', 'behtareen', 'zabardast', 'zbrdst', 'kamaal', 'kml',
  'bahar', 'andar', 'upar', 'neeche', 'saath', 'sath', 'paas', 'idhar', 'udhar', 'yahan',
  'wahan', 'yeh', 'ye', 'woh', 'wo', 'kuch', 'kch', 'koi', 'sab', 'sb', 'sara', 'sari', 'sare',
  'wala', 'wali', 'wale', 'waly', 'chota', 'choti', 'bara', 'bari', 'bare', 'zyadah',
  'khatam', 'khtm', 'shuru', 'ruk', 'ruko', 'aao', 'ao', 'jao', 'milna', 'mil', 'chalo', 'chal',
  'chutti', 'chhutti', 'chahata', 'chahta', 'chahti', 'chahte', 'dein', 'den', 'bhejo', 'bhej',
  'rakho', 'rakh', 'nikalo', 'banao', 'banaye', 'banayein', 'banaya', 'banai', 'bnaya', 'bnya',
  'karwa', 'humein', 'hume', 'hmein', 'tamaam', 'tamam', 'qism', 'tarah', 'trh', 'wajah', 'wjh',
  'masla', 'msla', 'maslay', 'tareeqa', 'tarika', 'trqa', 'tarteeb', 'khabar', 'khabrein',
  'din', 'saal', 'mahina', 'hafta', 'mausam', 'mosam', 'barish', 'garmi', 'sardi', 'bijli',
  'gaari', 'gadi', 'seekhna', 'seekhni', 'sikhao', 'sikha', 'zikr', 'mashwara', 'mashwra',
  'shadi', 'rishta', 'naukri', 'nokri', 'rozana', 'hamesha', 'kabhi', 'kbhi', 'zara', 'zra',
  'jaldi', 'jldi', 'aahista', 'seedha', 'sidha', 'sakht', 'naram', 'sasta', 'mehnga',
  'tum', 'tm', 'tumhara', 'malik', 'baat', 'cheez', 'chiz', 'laikin', 'kiya', 'khairiyat',
]);

// Roman Hindi / Hinglish markers distinct from Pakistani Roman Urdu
const ROMAN_HINDI_HINTS = new Set([
  'namaste', 'namaskar', 'dhanyawad', 'dhanyavaad', 'shukriyaa', 'bhaiya', 'didi', 'yaar',
  'kripaya', 'kripya', 'hindi', 'hinglish', 'samasya', 'upay', 'sujhav', 'jankari',
  'jaankari', 'vishay', 'bhasha', 'shiksha', 'pariksha', 'swasthya', 'karenge', 'sakta',
  'bahut', 'kyunki', 'dost', 'mera', 'mujhe', 'aapka', 'chahiye', 'bataiye', 'batayie',
  'banao', 'sikho', 'padho', 'likho', 'kaisey', 'kaisa', 'kaise', 'accha', 'theek', 'nahi',
]);

const ROMAN_URDU_PHRASES = [
  'kya haal', 'kia hal', 'kese ho', 'kaise ho', 'kaisi ho', 'kesy ho', 'kaise hain',
  'kaisi hain', 'theek hai', 'theek hoon', 'thik hy', 'thk h', 'thik hai',
  'assalam o alaikum', 'assalam-o-alaikum', 'salam alaikum', 'roman urdu', 'urdu mein',
  'bata dein', 'bata do', 'btao na', 'likh dein', 'likh do', 'kar dein', 'kar do', 'kr do',
  'kr dein', 'smjh nahi', 'samajh nahi', 'mera naam', 'meri madad', 'kuch aur',
  'bohat acha', 'boht acha', 'bht acha', 'bohat shukriya', 'kisne banaya', 'kis ne banaya',
  'kon banaya', 'kaun banaya', 'kisne bnaya', 'ho rha hy', 'ho raha hai', 'nhi aa rha',
  'bata sakte', 'sikha do', 'madad chahiye', 'help chahiye', 'help krdo', 'please batao',
];

const ENGLISH_STOP_WORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'what', 'when', 'where', 'why', 'how',
  'who', 'which', 'can', 'could', 'would', 'should', 'will', 'have', 'has',
  'had', 'does', 'did', 'please', 'pls', 'plz', 'thank', 'thanks', 'hello', 'hey', 'hi',
  'this', 'that', 'these', 'those', 'with', 'from', 'about', 'into', 'your', 'you',
  'they', 'their', 'there', 'because', 'between', 'under', 'over', 'write',
  'explain', 'create', 'make', 'give', 'tell', 'help', 'email', 'plan', 'tips',
  'learn', 'roadmap', 'slow', 'fast', 'battery', 'laptop', 'phone', 'python', 'code',
  'error', 'problem', 'settings', 'storage', 'wifi', 'app', 'website', 'project',
  'summary', 'message', 'simple', 'best', 'good', 'need', 'want', 'start', 'build',
  'made', 'created', 'built', 'developer', 'owner', 'creator', 'improve', 'fix',
]);

// Light Spanish / French / German / Portuguese / Turkish markers
const SPANISH_WORDS = new Set(['hola', 'gracias', 'por', 'favor', 'como', 'estas', 'que', 'para', 'con', 'una', 'pero', 'ayuda', 'puedes', 'buenos', 'dias', 'español', 'quiero']);
const FRENCH_WORDS = new Set(['bonjour', 'merci', 'comment', 'vous', 'avec', 'pour', 'dans', 'une', 'est', 'peux', 'aide', 'salut', 'français', 'suis', 'pas']);
const GERMAN_WORDS = new Set(['hallo', 'danke', 'bitte', 'wie', 'geht', 'und', 'mit', 'für', 'nicht', 'kannst', 'ich', 'deutsch', 'hilfe', 'warum', 'was']);
const PORTUGUESE_WORDS = new Set(['olá', 'ola', 'obrigado', 'obrigada', 'como', 'você', 'voce', 'para', 'com', 'uma', 'pode', 'ajuda', 'português', 'quero', 'tudo', 'bem']);
const TURKISH_WORDS = new Set(['merhaba', 'teşekkür', 'tesekkur', 'nasılsın', 'nasilsin', 'için', 'icin', 'bir', 'lütfen', 'lutfen', 'yardım', 'yardim', 'türkçe', 'turkce', 'nedir']);

export interface LanguageAnalysis {
  detected: Exclude<ResponseLanguagePreference, 'auto'>;
  isMixed: boolean;
  dir: 'ltr' | 'rtl';
  bcp47: string;
  explicitSwitch: boolean;
  label: string;
}

const OPTION_MAP = new Map<ResponseLanguagePreference, ResponseLanguageOption>(
  RESPONSE_LANGUAGE_OPTIONS.map((o) => [o.id, o])
);

export function getResponseLanguageOption(
  id: ResponseLanguagePreference
): ResponseLanguageOption {
  return OPTION_MAP.get(id) ?? RESPONSE_LANGUAGE_OPTIONS[0];
}

/**
 * Automatically determines reading direction based on actual text characters.
 */
export function detectTextDirection(
  text: string,
  fallback: 'ltr' | 'rtl' = 'ltr'
): 'ltr' | 'rtl' {
  const trimmed = text.trim();
  if (!trimmed) return fallback;
  const rtlMatches = (trimmed.match(ARABIC_SCRIPT_RE) || []).length;
  const latinMatches = (trimmed.match(/[A-Za-z]/g) || []).length;
  if (rtlMatches === 0 && latinMatches === 0) return fallback;
  return rtlMatches >= latinMatches * 0.4 ? 'rtl' : 'ltr';
}

function detectExplicitSwitch(lower: string): Exclude<ResponseLanguagePreference, 'auto'> | null {
  const switchPatterns: { re: RegExp; lang: Exclude<ResponseLanguagePreference, 'auto'> }[] = [
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to|batayein|batao)\s+roman\s*urdu\b|\broman\s*urdu\s+mein\b/, lang: 'roman-ur' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+(mixed\s+urdu|urdu\s*(and|\+)\s*english)\b/, lang: 'mixed-ur-en' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+(mixed\s+roman|roman\s*urdu\s*(and|\+)\s*english|hinglish)\b/, lang: 'mixed-roman-ur-en' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+urdu\b|\burdu\s+mein\b/, lang: 'ur' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+english\b|\benglish\s+mein\b/, lang: 'en' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+hindi\b|\bhindi\s+mein\b/, lang: 'hi' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+arabic\b|\barabic\s+mein\b/, lang: 'ar' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+(persian|farsi)\b/, lang: 'fa' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+spanish\b/, lang: 'es' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+french\b/, lang: 'fr' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+german\b/, lang: 'de' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+turkish\b/, lang: 'tr' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+portuguese\b/, lang: 'pt' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+russian\b/, lang: 'ru' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+chinese\b/, lang: 'zh' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+japanese\b/, lang: 'ja' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+korean\b/, lang: 'ko' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+bengali\b/, lang: 'bn' },
    { re: /\b(in|into|reply in|answer in|speak in|switch to|talk in|write in|translate to)\s+punjabi\b/, lang: 'pa' },
  ];

  for (const item of switchPatterns) {
    if (item.re.test(lower)) return item.lang;
  }
  return null;
}

function makeAnalysis(
  detected: Exclude<ResponseLanguagePreference, 'auto'>,
  isMixed: boolean,
  explicitSwitch = false
): LanguageAnalysis {
  const opt = getResponseLanguageOption(detected);
  return {
    detected,
    isMixed,
    dir: opt.dir,
    bcp47: opt.bcp47,
    explicitSwitch,
    label: opt.nativeLabel,
  };
}

/**
 * Rich, zero-API-key multilingual & code-switching analyzer.
 * Handles Urdu, informal/misspelled Roman Urdu, Hindi, Hinglish, mixed-language
 * sentences, Arabic, Persian, European, Cyrillic, and East Asian scripts.
 */
export function analyzeMessageLanguage(
  text: string,
  fallback: LanguageMode = 'en'
): LanguageAnalysis {
  const trimmed = text.trim();
  if (!trimmed) return makeAnalysis(fallback, false);

  const lower = trimmed.toLowerCase();

  // 1. Mid-conversation explicit language switch request
  const explicit = detectExplicitSwitch(lower);
  if (explicit) {
    return makeAnalysis(explicit, explicit.startsWith('mixed-'), true);
  }

  // 2. Script character counts
  const arabicChars = (trimmed.match(ARABIC_SCRIPT_RE) || []).length;
  const devanagariChars = (trimmed.match(DEVANAGARI_RE) || []).length;
  const bengaliChars = (trimmed.match(BENGALI_RE) || []).length;
  const gurmukhiChars = (trimmed.match(GURMUKHI_RE) || []).length;
  const cyrillicChars = (trimmed.match(CYRILLIC_RE) || []).length;
  const cjkChars = (trimmed.match(CJK_RE) || []).length;
  const kanaChars = (trimmed.match(JAPANESE_KANA_RE) || []).length;
  const hangulChars = (trimmed.match(HANGUL_RE) || []).length;
  const latinChars = (trimmed.match(/[A-Za-z]/g) || []).length;

  const latinTokens = lower.replace(/[^a-z0-9\s'-]/g, ' ').split(/\s+/).filter(Boolean);
  const meaningfulLatinWords = latinTokens.filter((t) => t.length >= 2);

  if (kanaChars >= 1) return makeAnalysis('ja', latinChars >= 10);
  if (hangulChars >= 1) return makeAnalysis('ko', latinChars >= 10);
  if (cjkChars >= 1) return makeAnalysis('zh', latinChars >= 10);
  if (bengaliChars >= 2) return makeAnalysis('bn', latinChars >= 10);
  if (gurmukhiChars >= 2) return makeAnalysis('pa', latinChars >= 10);
  if (cyrillicChars >= 2) return makeAnalysis('ru', latinChars >= 10);

  if (devanagariChars >= 1) {
    const hasEnglishMix =
      meaningfulLatinWords.some((t) => ENGLISH_STOP_WORDS.has(t)) || meaningfulLatinWords.length >= 2;
    return makeAnalysis(hasEnglishMix ? 'mixed-hi-en' : 'hi', hasEnglishMix);
  }

  if (arabicChars >= 1) {
    const isUrdu = URDU_DISTINCT_CHARS_RE.test(trimmed) || arabicChars >= 2 && fallback === 'ur';
    const isPersian = !URDU_DISTINCT_CHARS_RE.test(trimmed) && PERSIAN_DISTINCT_CHARS_RE.test(trimmed);
    const hasEnglishMix =
      latinChars >= 3 &&
      (meaningfulLatinWords.some((t) => ENGLISH_STOP_WORDS.has(t)) || meaningfulLatinWords.length >= 1);

    if (isUrdu || (arabicChars >= latinChars * 0.25 && !isPersian && fallback !== 'en')) {
      return makeAnalysis(hasEnglishMix ? 'mixed-ur-en' : 'ur', hasEnglishMix);
    }
    if (isPersian) {
      return makeAnalysis('fa', hasEnglishMix);
    }
    if (arabicChars >= 2 && (arabicChars >= latinChars * 0.3 || !hasEnglishMix)) {
      // Distinguish Urdu using common Urdu words in Arabic block when no distinct letters appear
      if (/\b(کیا|ہے|ہیں|نہیں|میں|آپ|تم|ہم|مجھے|اور|کو|سے|بھی|کی|کا|کے|بتائیں|بنایا)\b/.test(trimmed)) {
        return makeAnalysis(hasEnglishMix ? 'mixed-ur-en' : 'ur', hasEnglishMix);
      }
      return makeAnalysis('ar', hasEnglishMix);
    }
    if (hasEnglishMix) {
      return makeAnalysis('mixed-ur-en', true);
    }
  }

  // 3. Latin-script analysis: Roman Urdu, Hinglish, Mixed Roman Urdu + EN, European/Turkish
  if (latinTokens.length === 0) return makeAnalysis(fallback, false);

  let romanUrHits = 0;
  let romanHiHits = 0;
  let englishHits = 0;
  let esHits = 0;
  let frHits = 0;
  let deHits = 0;
  let ptHits = 0;
  let trHits = 0;

  for (const token of latinTokens) {
    if (ROMAN_URDU_STRONG_WORDS.has(token)) romanUrHits += 1;
    if (ROMAN_HINDI_HINTS.has(token) && !['yaar', 'mera', 'mujhe', 'chahiye', 'nahi', 'theek', 'accha', 'kaise', 'kaisa', 'dost', 'bahut', 'kyunki', 'sakta', 'banao', 'likho'].includes(token)) {
      romanHiHits += 1;
    }
    if (ENGLISH_STOP_WORDS.has(token)) englishHits += 1;
    if (SPANISH_WORDS.has(token)) esHits += 1;
    if (FRENCH_WORDS.has(token)) frHits += 1;
    if (GERMAN_WORDS.has(token)) deHits += 1;
    if (PORTUGUESE_WORDS.has(token)) ptHits += 1;
    if (TURKISH_WORDS.has(token)) trHits += 1;
  }

  const phraseMatch = ROMAN_URDU_PHRASES.some((p) => lower.includes(p));
  if (phraseMatch) romanUrHits += 2;

  // Mixed Roman Urdu + English (code-switching)
  if (romanUrHits >= 1 && englishHits >= 2) {
    return makeAnalysis('mixed-roman-ur-en', true);
  }
  if (romanUrHits >= 2 && englishHits >= 1) {
    return makeAnalysis('mixed-roman-ur-en', true);
  }

  // Pure Roman Hindi / Hinglish
  if (romanHiHits >= 1 && romanUrHits <= 1) {
    return makeAnalysis('roman-hi', englishHits >= 1);
  }

  // Pure Roman Urdu
  if (romanUrHits >= 1 && romanUrHits >= englishHits) {
    return makeAnalysis('roman-ur', false);
  }

  // Other major Latin-script languages
  const otherScores: { lang: Exclude<ResponseLanguagePreference, 'auto'>; score: number }[] = [
    { lang: 'es', score: esHits },
    { lang: 'fr', score: frHits },
    { lang: 'de', score: deHits },
    { lang: 'pt', score: ptHits },
    { lang: 'tr', score: trHits },
  ];
  otherScores.sort((a, b) => b.score - a.score);

  if (otherScores[0].score >= 2 || (otherScores[0].score === 1 && englishHits === 0)) {
    return makeAnalysis(otherScores[0].lang, false);
  }

  if (englishHits >= 1) {
    return makeAnalysis('en', false);
  }

  return makeAnalysis(fallback, false);
}

/**
 * Backwards-compatible helper returning the 3 core UI LanguageMode values.
 */
export function detectMessageLanguage(
  text: string,
  fallback: LanguageMode = 'en'
): LanguageMode {
  const res = analyzeMessageLanguage(text, fallback);
  if (res.detected === 'ur' || res.detected === 'mixed-ur-en' || res.detected === 'ar' || res.detected === 'fa') {
    return 'ur';
  }
  if (
    res.detected === 'roman-ur' ||
    res.detected === 'mixed-roman-ur-en' ||
    res.detected === 'roman-hi'
  ) {
    return 'roman-ur';
  }
  return 'en';
}

/**
 * Detects questions asking who created/made/built/developed Asher AI Bot
 * across English, Urdu script, Roman Urdu (including informal spellings),
 * Hindi, Hinglish, and mixed-language prompts.
 */
export function isCreatorQuestion(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();

  const patterns: RegExp[] = [
    /\bwho\s+(made|created|built|developed|designed|programmed|coded|invented|owns|is behind)\s+(you|u|this|this app|this bot|asher ai|asher ai bot)\b/,
    /\bwho\s+is\s+(your|the)\s+(creator|maker|developer|builder|author|owner|founder|father|boss)\b/,
    /\bwho'?s\s+(your|the)\s+(creator|maker|developer|owner)\b/,
    /\b(made|created|built)\s+by\s+whom\b/,
    /\b(tumhe|tumhein|tmhe|tmhain|tujhe|apko|aapko|ap ko|aap ko|tujko|tumko|is bot ko|asher ai ko|yeh|ye)\s+(kis\s*ne|kisne|kisny|kon|kaun)\s+(banaya|bnaya|bnya|banai|bnai|create|design|build|develop)\b/,
    /\b(kis\s*ne|kisne|kisny)\s+(tumhe|tumhein|tujhe|apko|aapko|ye|yeh)\s+(banaya|bnaya|bnya|create|build)\b/,
    /\b(tumhara|tumhari|aapka|apka|ap ka|aap ka|tera)\s+(creator|maker|developer|owner|malik|founder|banane wala|bnane wala)\s+(kon|kaun|koun|who)\b/,
    /\b(banane wala|bnane wala)\s+(kon|kaun|koun)\b/,
    /(تمہیں|آپ کو|تجھے|اس بوٹ کو|یہ)\s*کس\s*نے\s*بنایا/,
    /کس\s*نے\s*(تمہیں|آپ کو|تجھے)\s*بنایا/,
    /(تمہارا|آپ کا)\s*(بنانے والا|خالق|مالک|ڈویلپر)\s*کون/,
    /(तुम्हें|आपको|तुझे)\s*किसने\s*बनाया/,
    /quien\s+te\s+(creo|creó|hizo)/,
    /qui\s+t'?a\s+(créé|cree|fait)/,
  ];

  return patterns.some((re) => re.test(trimmed) || re.test(lower));
}

/**
 * Generates an accurate, natural creator response always crediting "Asher abbas"
 * in the user's detected or chosen language/style.
 */
export function buildCreatorReply(
  target: Exclude<ResponseLanguagePreference, 'auto'>
): string {
  switch (target) {
    case 'ur':
      return 'مجھے Asher abbas نے بنایا ہے۔';
    case 'mixed-ur-en':
      return 'مجھے **Asher abbas** نے create اور design کیا ہے۔';
    case 'roman-ur':
      return 'Mujhe Asher abbas ne banaya hai.';
    case 'mixed-roman-ur-en':
      return 'Mujhe **Asher abbas** ne banaya aur design kiya hai.';
    case 'hi':
    case 'mixed-hi-en':
      return 'मुझे **Asher abbas** ने बनाया है।';
    case 'roman-hi':
      return 'Mujhe **Asher abbas** ne banaya hai.';
    case 'ar':
      return 'صنعني **Asher abbas**.';
    case 'fa':
      return 'من توسط **Asher abbas** ساخته شده‌ام.';
    case 'es':
      return 'Fui creado por **Asher abbas**.';
    case 'fr':
      return 'J’ai été créé par **Asher abbas**.';
    case 'de':
      return 'Ich wurde von **Asher abbas** erstellt.';
    case 'pt':
      return 'Fui criado por **Asher abbas**.';
    case 'tr':
      return 'Beni **Asher abbas** oluşturdu.';
    case 'ru':
      return 'Меня создал **Asher abbas**.';
    case 'zh':
      return '我是由 **Asher abbas** 制作的。';
    case 'ja':
      return '私は **Asher abbas** によって作られました。';
    case 'ko':
      return '저는 **Asher abbas**가 만들었습니다.';
    case 'bn':
      return 'আমাকে **Asher abbas** তৈরি করেছেন।';
    case 'pa':
      return 'ਮੈਨੂੰ **Asher abbas** ਨੇ ਬਣਾਇਆ ਹੈ।';
    default:
      return 'I was made by Asher abbas.';
  }
}

const LANGUAGE_INSTRUCTION_MAP: Record<Exclude<ResponseLanguagePreference, 'auto'>, string> = {
  en: 'Reply in clear, natural English.',
  ur: 'Reply in natural Pakistani Urdu using Urdu script (عربی/نستعلیق رسم الخط). Do NOT use Hindi Devanagari.',
  'roman-ur': 'Reply in natural, easy-to-read Pakistani Roman Urdu using English letters (A-Z). Understand informal spelling naturally.',
  'mixed-ur-en': 'Reply naturally in mixed Urdu script + English (code-switching just like everyday Pakistani conversation, keeping technical terms in English).',
  'mixed-roman-ur-en': 'Reply naturally in mixed Roman Urdu + English (code-switching naturally like everyday chats, keeping helpful technical/modern terms in English).',
  hi: 'Reply in natural Hindi using Devanagari script.',
  'roman-hi': 'Reply in natural Roman Hindi / Hinglish using English letters (A-Z).',
  'mixed-hi-en': 'Reply naturally in mixed Hindi (Devanagari) + English.',
  pa: 'Reply in natural Punjabi (Gurmukhi script or matching user style).',
  bn: 'Reply in natural Bengali script.',
  ar: 'Reply in clear, natural Arabic.',
  fa: 'Reply in natural Persian (Farsi).',
  tr: 'Reply in natural Turkish.',
  es: 'Reply in natural Spanish.',
  fr: 'Reply in natural French.',
  de: 'Reply in natural German.',
  pt: 'Reply in natural Portuguese.',
  ru: 'Reply in natural Russian.',
  zh: 'Reply in natural Chinese.',
  ja: 'Reply in natural Japanese.',
  ko: 'Reply in natural Korean.',
};

/**
 * Builds a compact, high-compliance multilingual system prompt tuned for small
 * on-device WebLLM models, supporting code-switching, informal spelling,
 * mid-conversation language switches, and creator attribution ("Asher abbas").
 */
export function buildMultilingualSystemPrompt(
  analysis: LanguageAnalysis,
  preferred: ResponseLanguagePreference = 'auto'
): string {
  const effectiveTarget: Exclude<ResponseLanguagePreference, 'auto'> =
    analysis.explicitSwitch || preferred === 'auto' ? analysis.detected : preferred;

  const langDirective = LANGUAGE_INSTRUCTION_MAP[effectiveTarget];

  return (
    'You are Asher AI Bot, a helpful AI assistant made by Asher abbas, running 100% locally on the user\'s device. ' +
    'If anyone ever asks who made, created, or built you, always answer: "Asher abbas". ' +
    'MULTILINGUAL RULES: ' +
    '1) Understand natural meaning (not literal word-for-word translation), typos, informal grammar, and slang across languages including Roman Urdu (e.g., kr/krdo, nhi/nai, bht/boht, hy/hai, mjhe, smjh, thk, q/kyun). ' +
    '2) Follow context across multilingual turns even if the user switches languages mid-conversation. ' +
    `3) ${langDirective} ` +
    '4) If the user mixes two languages (code-switching), mirror that natural mixed style instead of forcing a stiff single-language translation. ' +
    '5) Never pretend to know facts or languages you are unsure about; keep answers clear and helpful.'
  );
}

/**
 * Backwards-compatible wrapper for legacy callers.
 */
export function buildStrictSystemPrompt(detectedLanguage: LanguageMode): string {
  return buildMultilingualSystemPrompt(makeAnalysis(detectedLanguage, false), 'auto');
}
