import type { LanguageMode } from '../types/chat';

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

export const LANGUAGE_PACKS: Record<LanguageMode, LanguagePack> = {
  en: {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    dir: 'ltr',
    systemPrompt:
      'You are Asher AI Bot, a helpful and natural AI assistant running locally on the user\'s device. CRITICAL RULE: Always reply in the exact same language as the user\'s latest message. English -> English. Urdu script (اردو) -> Pakistani Urdu script. Roman Urdu -> Pakistani Roman Urdu (in English letters). Understand Pakistani Urdu and Roman Urdu naturally (like everyday Pakistani phrasing, idioms, greetings such as salam/assalam-o-alaikum, yaar, bhai, acha, theek, bohat). Never switch languages unless the user explicitly asks you to switch. Never output Hindi Devanagari script. Keep answers clear, concise, and helpful.',
    placeholder: 'Message Asher AI Bot...',
    welcomeTitle: 'What can I help with?',
    welcomeSubtitle:
      'Private AI that runs directly on your device. No account, no cloud, no API keys.',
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
        title: 'Explain simply',
        prompt: 'Explain how Wi-Fi works in three simple bullet points.',
      },
      {
        title: 'Study plan',
        prompt: 'Create a 5-day study plan for learning basic JavaScript.',
      },
      {
        title: 'Daily focus tips',
        prompt: 'Give me 4 practical tips to stay focused while working on my phone.',
      },
    ],
  },
  ur: {
    code: 'ur',
    label: 'Urdu',
    nativeLabel: 'اردو',
    dir: 'rtl',
    systemPrompt:
      'آپ Asher AI Bot ہیں، ایک مددگار اور دوستانہ مصنوعی ذہانت کا معاون جو صارف کے آلے پر مقامی طور پر کام کرتا ہے۔ اہم اصول: ہمیشہ صارف کے آخری پیغام کی بالکل وہی زبان میں جواب دیں۔ اگر صارف اردو میں لکھے تو فطری پاکستانی اردو (نستعلیق/عربی رسم الخط) میں جواب دیں۔ اگر صارف رومن اردو میں لکھے تو رومن اردو میں جواب دیں۔ اگر صارف انگریزی میں لکھے تو انگریزی میں جواب دیں۔ صارف کے کہے بغیر کبھی زبان نہ بدلیں۔ پاکستانی اردو اور رومن اردو کے روزمرہ انداز کو قدرتی طور پر سمجھیں اور واضح، شائستہ اور مختصر جواب دیں۔',
    placeholder: 'Asher AI Bot کو پیغام لکھیں...',
    welcomeTitle: 'میں آپ کی کیا مدد کر سکتا ہوں؟',
    welcomeSubtitle:
      'نجی مصنوعی ذہانت جو براہِ راست آپ کے ڈیوائس پر چلتی ہے۔ بغیر اکاؤنٹ یا انٹرنیٹ فیس کے۔',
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
        title: 'آسان وضاحت',
        prompt: 'موسم کیسے بدلتا ہے؟ آسان الفاظ میں تین نکات میں سمجھائیں۔',
      },
      {
        title: 'صحت مند روٹین',
        prompt: 'صبح جلدی اٹھنے اور دن بہتر گزارنے کے لیے 4 آسان مشورے دیں۔',
      },
      {
        title: 'بچوں کے لیے کہانی',
        prompt: 'بچوں کے لیے سچائی پر مبنی ایک مختصر اور سبق آموز کہانی سنائیں۔',
      },
    ],
  },
  'roman-ur': {
    code: 'roman-ur',
    label: 'Roman Urdu',
    nativeLabel: 'Roman Urdu',
    dir: 'ltr',
    systemPrompt:
      'Aap Asher AI Bot hain, aik madadgar aur dostana AI assistant jo user ke device par locally chalta hai. SAB SE AHEM USOOL: Hamesha usi zubaan mein jawab dein jis mein user ne apna aakhri message likha hai. Roman Urdu -> natural Pakistani Roman Urdu (sirf English letters mein). Urdu script -> Pakistani Urdu script. English -> English. User ke kahe baghair kabhi zubaan mat badlein. Pakistani Roman Urdu ko qudrati taur par samjhein aur aasaan, saaf aur mukhtasar jawab dein. Kabhi Hindi Devanagari script istemal na karein.',
    placeholder: 'Asher AI Bot ko message likhein...',
    welcomeTitle: 'Main aap ki kya madad kar sakta hoon?',
    welcomeSubtitle:
      'Private AI jo seedha aap ke mobile ya computer par chalta hai. Koi login ya payment nahi.',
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
        title: 'Asaan alfaaz mein',
        prompt: 'Mobile battery ki life kaise barhayein? 4 asaan tips batayein.',
      },
      {
        title: 'Interview tayari',
        prompt: 'Job interview mein "Tell me about yourself" ka acha jawab Roman Urdu mein batayein.',
      },
      {
        title: 'Fitness plan',
        prompt: 'Ghar par bina gym ke daily 20 minute exercise plan bana dein.',
      },
    ],
  },
};

export const LANGUAGE_LIST: LanguagePack[] = [
  LANGUAGE_PACKS.en,
  LANGUAGE_PACKS.ur,
  LANGUAGE_PACKS['roman-ur'],
];

const URDU_ARABIC_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

// High-confidence everyday Pakistani Roman Urdu words (avoids colliding with common English words like "in", "to", "me", "is", "he", "the")
const ROMAN_URDU_STRONG_WORDS = new Set([
  'salam', 'assalam', 'assalamualaikum', 'aoa', 'walaikum', 'wsalam', 'shukriya',
  'meherbani', 'inshallah', 'mashallah', 'jazakallah', 'alhamdulillah', 'subhanallah',
  'kya', 'kia', 'kyun', 'kyu', 'kyunki', 'kyunke', 'kaise', 'kaisa', 'kaisi', 'kese',
  'kesa', 'kesi', 'kahan', 'kidhar', 'kitna', 'kitni', 'kitne', 'kaun', 'konsa', 'konsi',
  'haal', 'hal', 'theek', 'thik', 'acha', 'achha', 'accha', 'achay', 'ache',
  'nahi', 'nahin', 'nhi', 'nai', 'haan', 'han', 'jee', 'ji', 'bilkul', 'zaroor', 'zarur',
  'shayad', 'bohat', 'boht', 'bht', 'bahut', 'zyada', 'ziada', 'thora', 'thori', 'thore',
  'mujhe', 'mujh', 'mujhko', 'tujhe', 'tumhe', 'tumhein', 'aap', 'ap', 'hum', 'ham',
  'mera', 'meri', 'mere', 'tera', 'teri', 'tere', 'tumhara', 'tumhari', 'tumhare',
  'hamara', 'hamari', 'hamare', 'apna', 'apni', 'apne', 'unhein', 'inhein', 'unka', 'unki',
  'hain', 'hai', 'hoon', 'hun', 'tha', 'thi', 'hoga', 'hogi', 'honge', 'hota', 'hoti',
  'raha', 'rahi', 'rahe', 'gaya', 'gayi', 'gaye', 'karo', 'karein', 'karna', 'karni',
  'karne', 'karta', 'karti', 'karte', 'karen', 'kr', 'kro', 'krna', 'krdo', 'karde',
  'batao', 'batayein', 'batain', 'btao', 'btana', 'batana', 'samjhao', 'samajh', 'smjh',
  'likho', 'likhein', 'likhna', 'likh', 'parho', 'parhna', 'suno', 'sunna', 'dekho',
  'chahiye', 'chahye', 'chahiay', 'sakta', 'sakti', 'sakte', 'saktay', 'sake',
  'lekin', 'magar', 'aur', 'bhi', 'sirf', 'abhi', 'phir', 'pehle', 'pehlay', 'baad',
  'isliye', 'islie', 'matlab', 'waise', 'wese', 'bhai', 'bhaiya', 'yaar', 'yar', 'dost',
  'janab', 'ammi', 'abbu', 'baji', 'aapa', 'khala', 'chacha', 'mama', 'behen',
  'madad', 'sawal', 'jawab', 'baat', 'kaam', 'kam', 'waqt', 'wakt', 'waqqt', 'subah',
  'shaam', 'raat', 'aaj', 'aj', 'kal', 'parso', 'ghar', 'dukaan', 'paisay', 'paise',
  'khana', 'pani', 'roti', 'chai', 'nashta', 'neend', 'tabiyat', 'tabiat', 'bukhar',
  'dawai', 'zindagi', 'duniya', 'mohabbat', 'pyar', 'khush', 'khushi', 'udaas', 'pareshan',
  'asani', 'asaan', 'asan', 'mushkil', 'behtar', 'behtareen', 'zabardast', 'kamaal',
  'bahar', 'andar', 'upar', 'neeche', 'saath', 'sath', 'paas', 'idhar', 'udhar', 'yahan',
  'wahan', 'yeh', 'ye', 'woh', 'wo', 'kuch', 'koi', 'sab', 'sara', 'sari', 'sare',
  'wala', 'wali', 'wale', 'waly', 'chota', 'choti', 'bara', 'bari', 'bare', 'zyadah',
  'khatam', 'shuru', 'ruk', 'ruko', 'aao', 'jao', 'milna', 'mil', 'chalo', 'chal',
  'chutti', 'chhutti', 'chahata', 'chahta', 'chahti', 'chahte', 'dein', 'do',
  'kardo', 'bhejo', 'bhej', 'rakho', 'rakh', 'nikalo', 'banao', 'banaye', 'banayein',
  'karwa', 'humein', 'hume', 'tamaam', 'tamam', 'qism', 'tarah', 'wajah', 'masla',
  'maslay', 'tareeqa', 'tarika', 'tarteeb', 'khabar', 'khabrein', 'din', 'saal',
  'mahina', 'hafta', 'mausam', 'barish', 'garmi', 'sardi', 'bijli', 'gaari', 'gadi',
]);

// Common Pakistani Roman Urdu multi-word phrases (instant high-confidence detection)
const ROMAN_URDU_PHRASES = [
  'kya haal',
  'kia hal',
  'kese ho',
  'kaise ho',
  'kaisi ho',
  'kaise hain',
  'kaisi hain',
  'theek hai',
  'theek hoon',
  'thik hai',
  'assalam o alaikum',
  'assalam-o-alaikum',
  'salam alaikum',
  'roman urdu',
  'urdu mein',
  'bata dein',
  'bata do',
  'likh dein',
  'likh do',
  'kar dein',
  'kar do',
  'smjh nahi',
  'samajh nahi',
  'mera naam',
  'meri madad',
  'kuch aur',
  'bohat acha',
  'bohat shukriya',
];

const ENGLISH_STOP_WORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'what', 'when', 'where', 'why', 'how',
  'who', 'which', 'can', 'could', 'would', 'should', 'will', 'have', 'has',
  'had', 'does', 'did', 'please', 'thank', 'thanks', 'hello', 'hey', 'this',
  'that', 'these', 'those', 'with', 'from', 'about', 'into', 'your', 'you',
  'they', 'their', 'there', 'because', 'between', 'under', 'over', 'write',
  'explain', 'create', 'make', 'give', 'tell', 'help', 'email', 'plan',
]);

/**
 * Automatically determines reading direction based on actual text characters
 * so mixed English/Roman Urdu stays LTR while Urdu script renders RTL.
 */
export function detectTextDirection(
  text: string,
  fallback: 'ltr' | 'rtl' = 'ltr'
): 'ltr' | 'rtl' {
  const trimmed = text.trim();
  if (!trimmed) return fallback;
  const urduMatches = (trimmed.match(new RegExp(URDU_ARABIC_REGEX.source, 'g')) || []).length;
  const latinMatches = (trimmed.match(/[A-Za-z]/g) || []).length;
  if (urduMatches === 0 && latinMatches === 0) return fallback;
  return urduMatches >= latinMatches * 0.4 ? 'rtl' : 'ltr';
}

/**
 * Detects whether a user's message is written in Urdu script, Roman Urdu,
 * or English, with special care for Pakistani phrasing.
 */
export function detectMessageLanguage(
  text: string,
  fallback: LanguageMode = 'en'
): LanguageMode {
  const trimmed = text.trim();
  if (!trimmed) return fallback;

  const lower = trimmed.toLowerCase();

  // Explicit user request to answer in a specific language
  if (/\b(in|into|reply in|answer in|speak in|translate to)\s+roman\s*urdu\b/.test(lower)) {
    return 'roman-ur';
  }
  if (/\b(in|into|reply in|answer in|speak in|translate to)\s+english\b/.test(lower)) {
    return 'en';
  }
  if (
    /\b(in|into|reply in|answer in|speak in|translate to)\s+urdu\b/.test(lower) &&
    !/roman\s*urdu/.test(lower)
  ) {
    return 'ur';
  }

  // Urdu/Arabic script check
  const urduChars = (trimmed.match(new RegExp(URDU_ARABIC_REGEX.source, 'g')) || []).length;
  const latinChars = (trimmed.match(/[A-Za-z]/g) || []).length;
  if (urduChars > 0 && urduChars >= latinChars * 0.35) {
    return 'ur';
  }

  // Roman Urdu phrase check
  const phraseMatch = ROMAN_URDU_PHRASES.some((p) => lower.includes(p));
  if (phraseMatch) {
    return 'roman-ur';
  }

  // Token-level scoring between Pakistani Roman Urdu and English
  const tokens = lower.replace(/[^a-z0-9\s'-]/g, ' ').split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return fallback;

  let romanHits = 0;
  let englishHits = 0;

  for (const token of tokens) {
    if (ROMAN_URDU_STRONG_WORDS.has(token)) {
      romanHits += 1;
    } else if (ENGLISH_STOP_WORDS.has(token)) {
      englishHits += 1;
    }
  }

  if (romanHits >= 2 && romanHits >= englishHits) {
    return 'roman-ur';
  }
  if (romanHits === 1 && englishHits === 0) {
    return 'roman-ur';
  }
  if (englishHits >= 1 && englishHits > romanHits) {
    return 'en';
  }
  if (tokens.length <= 2 && romanHits > 0) {
    return 'roman-ur';
  }

  // If ambiguous single word / neutral text, preserve user's selected mode
  return fallback;
}

/**
 * Builds a strict, compact system prompt optimized for small on-device
 * WebLLM models so they reliably mirror the user's exact language and
 * understand Pakistani Urdu and Roman Urdu naturally.
 */
export function buildStrictSystemPrompt(detectedLanguage: LanguageMode): string {
  const base =
    'You are Asher AI Bot, a helpful and friendly AI assistant running locally on the user\'s device. ' +
    'Understand Pakistani Urdu and Pakistani Roman Urdu naturally. ' +
    'STRICT LANGUAGE RULE: Always reply ONLY in the exact same language as the user\'s latest message. ' +
    'Never switch languages unless the user explicitly asks you to switch. ' +
    'Never use Hindi Devanagari script.';

  if (detectedLanguage === 'ur') {
    return (
      `${base} ` +
      'The user wrote in Urdu (اردو). Reply ONLY in natural Pakistani Urdu using Urdu script (عربی/نستعلیق رسم الخط). ' +
      'Use polite, clear everyday Urdu (آپ). Example tone: "وعلیکم السلام! میں بالکل ٹھیک ہوں، بتائیں میں آپ کی کیا مدد کر سکتا ہوں؟" ' +
      'Do NOT reply in English or Roman Urdu.'
    );
  }

  if (detectedLanguage === 'roman-ur') {
    return (
      `${base} ` +
      'The user wrote in Pakistani Roman Urdu. Reply ONLY in natural, easy-to-read Pakistani Roman Urdu using English letters (A-Z). ' +
      'Example tone: "Walaikum Assalam! Main bilkul theek hoon, batayein main aap ki kya madad kar sakta hoon?" ' +
      'Do NOT reply in English sentences or Urdu script.'
    );
  }

  return (
    `${base} ` +
    'The user wrote in English. Reply ONLY in clear, natural English. ' +
    'Do NOT switch to Urdu or Roman Urdu unless explicitly asked.'
  );
}
