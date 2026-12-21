/**
 * Asher AI Bot — 9-Step Local Reasoning & Response Accuracy Engine.
 *
 * Pipeline:
 * 1. Receive user message
 * 2. Understand language and intent (EN / UR / Roman Urdu / mixed)
 * 3. Analyze conversation history & resolve follow-up references
 * 4. Identify the actual task & extract verifiable math if present
 * 5. Select the appropriate response strategy & inference parameters
 * 6. Generate answer with the selected local WebLLM model
 * 7. Check whether the generated answer actually addresses the question
 * 8. Build a single targeted retry/correction hint if irrelevant or incomplete
 * 9. Return the final honest, verified answer
 */

import {
  analyzeMessageLanguage,
  buildMultilingualSystemPrompt,
  isCreatorQuestion,
  type LanguageAnalysis,
} from '../config/languages';
import { SUPPORTED_MODELS, getModelById } from '../config/models';
import type {
  ChatMessage,
  IntentType,
  LanguageMode,
  ModelOption,
  ResponseLanguagePreference,
  SearchStatus,
  WebGPUCheckResult,
} from '../types/chat';
import { evaluateExpression } from './calculator';
import { buildWebContextBlock, needsWebSearch, type WebSearchResult } from './webSearch';

export type ComplexityLevel = 'simple' | 'moderate' | 'complex';

export interface MathVerification {
  expression: string;
  ok: true;
  value: number;
  formatted: string;
}

export interface MathError {
  expression: string;
  ok: false;
  error: string;
}

export type MathCheck = MathVerification | MathError | null;

export interface StrategyConfig {
  temperatureMultiplier: number;
  maxTokensScale: number;
  contextMessagesBonus: number;
  instruction: string;
}

export interface ReasoningPlan {
  rawInput: string;
  normalizedInput: string;
  languageAnalysis: LanguageAnalysis;
  intent: IntentType;
  complexity: ComplexityLevel;
  taskSummary: string;
  isFollowUp: boolean;
  isAmbiguous: boolean;
  resolvedContextHint?: string;
  shouldSearchWeb: boolean;
  mathCheck: MathCheck;
  hasAttachments: boolean;
  strategy: StrategyConfig;
}

export interface QualityCheckResult {
  ok: boolean;
  score: number; // 0..100
  issues: string[];
  correctionHint?: string;
}

/* -------------------------------------------------------------------------- */
/* Step 2 & 3 — Follow-up Detection, Coreference & Intent Classification       */
/* -------------------------------------------------------------------------- */

const GREETING_RE =
  /^(?:(?:hi|hello|hey|yo|salam|salaam|assalam[\s-]*o[\s-]*alaikum|asalam[\s-]*o[\s-]*alaikum|assalamualaikum|aoa|good\s+(?:morning|afternoon|evening|night))[\s,!.]*)?(?:how\s+are\s+you|how\s+r\s+u|what'?s\s+up|kya\s+haal\s+hai|kaise\s+ho|kesay\s+ho|kese\s+ho|ap\s+kaise\s+hain|aap\s+kaise\s+hain|theek\s+ho)?[\s!.,?؟۔]*$/i;

const GREETING_SINGLE_RE =
  /^(hi|hello|hey|yo|salam|salaam|assalam[\s-]*o[\s-]*alaikum|asalam[\s-]*o[\s-]*alaikum|assalamualaikum|aoa|good\s+(morning|afternoon|evening|night)|how\s+are\s+you|how\s+r\s+u|what'?s\s+up|kya\s+haal\s+hai|kaise\s+ho|kesay\s+ho|kese\s+ho|ap\s+kaise\s+hain|aap\s+kaise\s+hain|theek\s+ho|thanks|thank\s+you|shukriya|meherbani|bye|goodbye|allah\s+hafiz|khuda\s+hafiz|ok|okay|hmm|nice|cool|great|awesome|shabash|ji|jee|haan|han)[\s!.,?؟۔]*$/i;

const GREETING_URDU_RE =
  /^(?:(?:ہیلو|سلام|السلام\s*علیکم|وعلیکم\s*السلام)[\s،,!.]*)?(?:آپ\s*کیسے\s*ہیں|کیسے\s*ہو|کیا\s*حال\s*ہے|شکریہ|مہربانی|الوداع|اللہ\s*حافظ|خدا\s*حافظ|ٹھیک\s*ہے|اچھا|جی|ہاں|بہت\s*اچھا)?[\s!.,?؟۔]*$/u;

const FOLLOW_UP_PATTERNS: RegExp[] = [
  /^(and|also|what\s+about|how\s+about|why\??|how\??|really\??|example\??|examples\??|more\??|continue|go\s+on|next|again|repeat)\b/i,
  /\b(explain\s+(more|that|it|this|again|simply|better|in\s+detail)|tell\s+me\s+more|give\s+(me\s+)?(an\s+|more\s+)?example|make\s+(it|that|this)\s+(shorter|longer|simpler|easier|clearer|formal|casual|brief|detailed)|summarize\s+(it|that|this)|translate\s+(it|that|this)|rewrite\s+(it|that|this)|fix\s+(it|that|this)|do\s+it\s+again|previous\s+(one|answer|message)|last\s+(one|answer|message)|above\s+(one|answer|text)|same\s+thing|in\s+urdu|in\s+english|in\s+roman\s+urdu|roman\s+urdu\s+mein|urdu\s+mein|english\s+mein)\b/i,
  /^(is\s*(ka|ke|ki)|us\s*(ka|ke|ki)|ye|yeh|woh|wo|dobara|mazeed|aur\s+batao|aur\s+samjhao|phir\s+se|mukhtasar|chota\s+karo|tafseel\s+se|urdu\s+mein\s+likho|isko|usko)\b/i,
  /(مزید|دوبارہ|اس\s*کا|اس\s*کی|اس\s*کے|وہ\s*کیا|مختصر|تفصیل\s*سے|آسان\s*الفاظ|مثال\s*دیں|اردو\s*میں\s*بتائیں|جاری\s*رکھیں)/u,
];

const PROGRAMMING_RE =
  /\b(code|coding|program|programming|script|function|class|method|variable|array|object|loop|for\s+loop|while\s+loop|if\s+else|regex|regular\s+expression|api|json|rest\s+api|http|fetch|async|await|promise|bug|debug|error|exception|compile|syntax|refactor|algorithm|data\s+structure|database|sql|query|select\s+from|html|css|tailwind|javascript|typescript|python|java|c\+\+|cpp|csharp|c#|rust|go|golang|php|ruby|swift|kotlin|react|vite|next\.?js|node\.?js|git|github|docker|linux|bash|shell|terminal|component|hook|useState|useEffect|binary\s+search|sorting|linked\s+list|recursion)\b/i;

const SCIENCE_RE =
  /\b(physics|chemistry|biology|science|atom|atoms|molecule|molecules|electron|proton|neutron|gravity|quantum|relativity|energy|force|velocity|acceleration|thermodynamics|photosynthesis|cell|cells|dna|rna|mitochondria|evolution|ecosystem|climate|planet|planets|solar\s+system|galaxy|black\s+hole|star|stars|moon|sun|earth|oxygen|carbon|water\s+cycle|acid|base|chemical|reaction|periodic\s+table|element|electricity|magnet|magnetic|wave|light|speed\s+of\s+light|brain|heart|human\s+body|virus|bacteria|vaccine|newton|einstein)\b/i;

const LOGIC_RE =
  /\b(riddle|puzzle|logic|logical|deduce|deduction|syllogism|paradox|if\s+all|therefore|always\s+true|must\s+be\s+true|which\s+comes\s+next|next\s+number|pattern|sequence|brain\s*teaser|who\s+is\s+taller|who\s+is\s+older|how\s+many\s+(ways|times|hands|legs|days|minutes)|true\s+or\s+false|odd\s+one\s+out|compare\s+and\s+contrast|pros\s+and\s+cons|difference\s+between|better\s+option|trade[\s-]*off|if\s+.+\s+then\s+|assume\s+|suppose\s+)\b/i;

const EDUCATIONAL_RE =
  /\b(explain|what\s+is|what\s+are|what\s+does|how\s+does|how\s+do|how\s+to|why\s+does|why\s+do|why\s+is|why\s+are|define|definition|meaning\s+of|concept\s+of|teach\s+me|learn|seekhna|seekhni|sikhna|sikhni|help\s+karo|madad\s+karo|tutorial|guide|step\s+by\s+step|study|exam|notes\s+on|summary\s+of|overview\s+of|kya\s+hota\s+hai|kya\s+hoti\s+hai|kya\s+matlab|samjhao|samjha\s*do|batao|bataen|tariqa|tarika)\b/i;

const EDUCATIONAL_URDU_RE =
  /(وضاحت|سمجھائیں|سمجھا\s*دو|کیا\s*ہوتا\s*ہے|کیا\s*ہوتی\s*ہے|کیا\s*مطلب|تعریف|کیسے\s*کام\s*کرتا|کیوں\s*ہوتا|سبق|مثال|طریقہ|بتائیں|سیکھنا|سیکھنی)/u;

const CREATIVE_RE =
  /\b(write\s+(a|me\s+a|an)|compose|draft|create\s+a|poem|poetry|shayari|ghazal|nazm|story|short\s+story|essay|paragraph|speech|letter|email|caption|slogan|tagline|bio|headline|dialogue|script|joke|funny|roast|song|lyrics|rap|haiku|motivational|quote|birthday\s+wish|congratulations|likho|likh\s*do|sunao|kahani|sher)\b/i;

const CREATIVE_URDU_RE =
  /(لکھو|لکھ\s*دیں|نظم|غزل|شاعری|شعر|کہانی|مضمون|خط|ای\s*میل|لطیفہ|گانا|تقریر|سناؤ)/u;

const IMAGE_QUERY_RE =
  /\b(this\s+image|this\s+photo|this\s+picture|this\s+screenshot|the\s+image|the\s+photo|the\s+picture|attached\s+image|attached\s+photo|uploaded\s+image|in\s+this\s+(photo|image|pic|picture|screenshot)|what\s+is\s+in\s+this|describe\s+this\s+(image|photo|pic|picture|screenshot)|read\s+this\s+(image|photo|screenshot|text\s+in\s+image)|analyze\s+this\s+(image|photo|pic|picture)|ye\s+(tasveer|photo|image|pic)|is\s+(tasveer|photo|image|pic)\s+mein|tasveer\s+dekh)\b/i;

const IMAGE_QUERY_URDU_RE = /(تصویر|فوٹو|اسکرین\s*شاٹ|اس\s*تصویر\s*میں|تصویر\s*دیکھو|تصویر\s*پڑھو)/u;

const FACTUAL_URDU_SCIENCE_MATH_RE =
  /(سائنس|طبیعیات|کیمیا|حیاتیات|زمین|سورج|چاند|آکسیجن|پانی|کشش\s*ثقل|ریاضی|حساب|جمع|تفریق|ضرب|تقسیم|فیصد|پروگرامنگ|کوڈ)/u;

const WEB_EXPLICIT_RE =
  /\b(search\s+(the\s+)?(web|internet|online|google)|look\s*up|web\s+search|online\s+search|latest\s+(world\s+)?news|world\s+news|what\s+happened\s+(in|today|recently)|current\s+(price|news|weather|president|prime\s+minister|ceo|champion|version|date)|today'?s?\s+(news|weather|date|price)|breaking\s+news|aaj\s+ki\s+khabar|taaza\s+khabar|online\s+search)\b|(تازہ\s*خبریں|آج\s*کا\s*موسم|آج\s*کی\s*خبر|آن\s*لائن\s*تلاش|انٹرنیٹ\s*پر\s*تلاش)/iu;

const FACTUAL_LOOKUP_RE =
  /\b(capital\s+of|population\s+of|president\s+of|prime\s+minister\s+of|ceo\s+of|who\s+is|who\s+was|who\s+invented|who\s+discovered|when\s+was|when\s+did|where\s+is|founded\s+in|history\s+of|biography\s+of|born\s+in|darul\s*hukumat|rajdhani|kon\s+hai|kaun\s+hai|kahan\s+hai|kab\s+hua)\b|(دارالحکومت|وزیراعظم|صدر|آبادی|کون\s*ہے|کہاں\s*ہے|کب\s*ہوا)/iu;

const AMBIGUOUS_STANDALONE_RE =
  /^(?:help|help\s+me|do\s+it|fix\s+it|fix|explain|tell\s+me|more|this|that|it|why|how|what|huh|kuch\s+batao|batao|madad|samjhao|مدد|بتائیں|سمجھائیں|\?+|۔+|\.+)+$/iu;

export function isAmbiguousPrompt(rawText: string, priorHistory: ChatMessage[] = []): boolean {
  const trimmed = rawText.trim();
  if (!trimmed) return false;
  if (priorHistory.length > 0) return false;
  if (AMBIGUOUS_STANDALONE_RE.test(trimmed)) return true;
  if (trimmed.length <= 2 && !/[0-9]/.test(trimmed)) return true;
  return false;
}

/* -------------------------------------------------------------------------- */
/* Step 4 — Safe Natural-Language Math Extractor & Calculator Verification     */
/* -------------------------------------------------------------------------- */

function looksLikeArithmeticString(s: string): boolean {
  return /[0-9]/.test(s) && /[\+\-\*\/\%\^×÷−]|\b(sqrt|sin|cos|tan|log|ln|abs)\s*\(/i.test(s);
}

/**
 * Safely extract & evaluate mathematical expressions from English, Urdu, or Roman
 * Urdu prompts using our recursive-descent parser (zero eval / Function).
 */
export function tryExtractAndSolveMath(rawText: string): MathCheck {
  const text = rawText.trim();
  if (!text) return null;

  // Ignore pure dates like 2026-12-20 or 12/20/2026
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(text) || /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(text)) {
    return null;
  }

  // 1) Percentage pattern: "15% of 200" or "20 percent of 500"
  const pctMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:%|percent|feesad|فیصد)\s*(?:of|ka|ki|کے|کا)\s*(\d+(?:\.\d+)?)/iu);
  if (pctMatch) {
    const expr = `(${pctMatch[1]} / 100) * ${pctMatch[2]}`;
    const res = evaluateExpression(expr);
    if (res.ok) {
      return { expression: `${pctMatch[1]}% of ${pctMatch[2]}`, ok: true, value: res.value, formatted: res.formatted };
    }
    return { expression: expr, ok: false, error: res.error };
  }

  // 2) Square root natural phrase: "square root of 144" / "sqrt of 81"
  const sqrtMatch = text.match(/\b(?:square\s+root|sqrt)\s+(?:of\s+)?(-?\d+(?:\.\d+)?)/i);
  if (sqrtMatch) {
    const expr = `sqrt(${sqrtMatch[1]})`;
    const res = evaluateExpression(expr);
    if (res.ok) {
      return { expression: expr, ok: true, value: res.value, formatted: res.formatted };
    }
    return { expression: expr, ok: false, error: res.error };
  }

  // 3) Power natural phrase: "2 to the power of 10" / "5 squared" / "3 cubed"
  const powMatch = text.match(/(-?\d+(?:\.\d+)?)\s*(?:to\s+the\s+power\s+(?:of\s+)?|raised\s+to\s+)(-?\d+(?:\.\d+)?)/i);
  if (powMatch) {
    const expr = `${powMatch[1]}^${powMatch[2]}`;
    const res = evaluateExpression(expr);
    if (res.ok) {
      return { expression: expr, ok: true, value: res.value, formatted: res.formatted };
    }
    return { expression: expr, ok: false, error: res.error };
  }
  const sqMatch = text.match(/(-?\d+(?:\.\d+)?)\s*squared\b/i);
  if (sqMatch) {
    const expr = `${sqMatch[1]}^2`;
    const res = evaluateExpression(expr);
    if (res.ok) return { expression: expr, ok: true, value: res.value, formatted: res.formatted };
  }
  const cubeMatch = text.match(/(-?\d+(?:\.\d+)?)\s*cubed\b/i);
  if (cubeMatch) {
    const expr = `${cubeMatch[1]}^3`;
    const res = evaluateExpression(expr);
    if (res.ok) return { expression: expr, ok: true, value: res.value, formatted: res.formatted };
  }

  // 4) Natural-language word operators (English + Roman Urdu + Urdu)
  const normalizedWords = text
    .replace(/^(?:what\s+is|what'?s|calculate|compute|solve|evaluate|find|tell\s+me|how\s+much\s+is|kitna\s+hota\s+hai|hisab\s+karo|jawab\s+batao)\s+/i, '')
    .replace(/(?:\s*(?:=+\s*\??|\?|؟|۔)|\s+(?:equals?|equal\s+to|kitna\s+hai|kitne\s+hain|kya\s+hoga|batao|bataen|please|plz))+$/gi, '')
    .replace(/\bmultiplied\s+by\b|\btimes\b|\bzarb\b/gi, '*')
    .replace(/\bdivided\s+by\b|\bover\b|\btaqseem\b/gi, '/')
    .replace(/\bplus\b|\bjama\b/gi, '+')
    .replace(/\bminus\b|\btafreek\b/gi, '-')
    .replace(/ضرب/gu, '*')
    .replace(/تقسیم/gu, '/')
    .replace(/جمع/gu, '+')
    .replace(/تفریق/gu, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/,/g, '')
    .trim();

  // Check if whole cleaned string is a pure arithmetic expression
  if (/^[0-9a-zA-Z\s+\-*/%^().]+$/.test(normalizedWords) && looksLikeArithmeticString(normalizedWords)) {
    // Reject words that aren't valid math tokens (avoid mis-triggering on sentences)
    const idents = normalizedWords.match(/[a-zA-Z]+/g) ?? [];
    const allowedIdents = new Set(['sqrt', 'sin', 'cos', 'tan', 'log', 'ln', 'abs', 'pi', 'e']);
    if (idents.every((id) => allowedIdents.has(id.toLowerCase()))) {
      // Avoid classifying something like "24-7" or "3-5 words" as math when it lacks spaces/intent
      const isShortDateLike = /^\d{1,4}[-/]\d{1,2}$/.test(normalizedWords.trim());
      if (!isShortDateLike) {
        const res = evaluateExpression(normalizedWords);
        if (res.ok) {
          return { expression: normalizedWords, ok: true, value: res.value, formatted: res.formatted };
        }
        // Only return explicit math error when user clearly attempted math (e.g. divide by zero)
        if (/divide by zero|negative number|logarithm/i.test(res.error)) {
          return { expression: normalizedWords, ok: false, error: res.error };
        }
      }
    }
  }

  // 5) Embedded expression inside a short question, e.g. "solve (12 + 8) * 3 please"
  const embedded = normalizedWords.match(
    /((?:sqrt|sin|cos|tan|log|ln|abs)\s*\([^()]{1,40}\)|\(?\s*-?\d+(?:\.\d+)?(?:\s*[+\-*/%^]\s*\(?\s*-?\d+(?:\.\d+)?\s*\)?)+)/i
  );
  if (embedded && embedded[1]) {
    const candidate = embedded[1].trim();
    // Skip hyphenated years/ranges like "2020-2025" in factual queries
    if (/^\d{4}\s*-\s*\d{4}$/.test(candidate)) return null;
    if (/\d/.test(candidate) && candidate.length >= 3) {
      const res = evaluateExpression(candidate);
      if (res.ok) {
        return { expression: candidate, ok: true, value: res.value, formatted: res.formatted };
      }
      if (/divide by zero|negative number|logarithm/i.test(res.error)) {
        return { expression: candidate, ok: false, error: res.error };
      }
    }
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/* Complexity & History Helpers                                               */
/* -------------------------------------------------------------------------- */

function assessComplexity(text: string, intent: IntentType): ComplexityLevel {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (
    intent === 'greeting' ||
    intent === 'creator' ||
    intent === 'chitchat' ||
    (intent === 'math' && words <= 10)
  ) {
    return 'simple';
  }
  if (
    words >= 22 ||
    /\b(detail|detailed|step\s+by\s+step|in\s+depth|comprehensive|architecture|compare|explain\s+why|complete\s+guide|pros\s+and\s+cons|tafseel|تفصیل)\b/i.test(text) ||
    (intent === 'programming' && words >= 12) ||
    (intent === 'logic' && words >= 14)
  ) {
    return 'complex';
  }
  if (words <= 7 && (intent === 'general' || intent === 'factual_lookup' || intent === 'follow_up')) {
    return 'simple';
  }
  return 'moderate';
}

function summarizeRecentContext(history: ChatMessage[]): string | undefined {
  const prior = history.filter((m) => Boolean(m.content?.trim()));
  if (prior.length === 0) return undefined;
  const lastUser = [...prior].reverse().find((m) => m.role === 'user');
  const lastAssistant = [...prior].reverse().find((m) => m.role === 'assistant');
  const parts: string[] = [];
  if (lastUser) {
    parts.push(`Previous user topic: "${lastUser.content.trim().slice(0, 140)}"`);
  }
  if (lastAssistant) {
    parts.push(`Previous assistant reply summary: "${lastAssistant.content.trim().slice(0, 160)}"`);
  }
  return parts.length > 0 ? parts.join(' | ') : undefined;
}

function hasFollowUpSignal(text: string, priorMessages: ChatMessage[]): boolean {
  if (priorMessages.length === 0) return false;
  if (FOLLOW_UP_PATTERNS.some((re) => re.test(text))) return true;
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 5 && /\b(it|that|this|they|them|those|he|she|ye|yeh|woh|wo|us|is)\b/i.test(text)) {
    return true;
  }
  return false;
}

export function classifyIntent(
  text: string,
  priorHistory: ChatMessage[] = [],
  hasAttachments = false
): { intent: IntentType; isFollowUp: boolean; mathCheck: MathCheck } {
  const trimmed = text.trim();

  if (!trimmed && hasAttachments) {
    return { intent: 'image_query', isFollowUp: false, mathCheck: null };
  }

  if (isCreatorQuestion(trimmed)) {
    return { intent: 'creator', isFollowUp: false, mathCheck: null };
  }

  if (hasAttachments && (IMAGE_QUERY_RE.test(trimmed) || IMAGE_QUERY_URDU_RE.test(trimmed) || trimmed.length < 30)) {
    return { intent: 'image_query', isFollowUp: false, mathCheck: null };
  }
  if (IMAGE_QUERY_RE.test(trimmed) || IMAGE_QUERY_URDU_RE.test(trimmed)) {
    return { intent: 'image_query', isFollowUp: false, mathCheck: null };
  }

  const isPureGreeting =
    trimmed.length > 0 &&
    /[a-zA-Z\u0600-\u06FF]/.test(trimmed) &&
    (GREETING_SINGLE_RE.test(trimmed) || GREETING_RE.test(trimmed) || GREETING_URDU_RE.test(trimmed));
  if (isPureGreeting) {
    return { intent: 'greeting', isFollowUp: false, mathCheck: null };
  }

  // Exact math check before broad educational/factual checks
  const mathCheck = tryExtractAndSolveMath(trimmed);
  if (mathCheck) {
    return { intent: 'math', isFollowUp: false, mathCheck };
  }

  const isFollowUp = hasFollowUpSignal(trimmed, priorHistory);

  // Explicit web/live research intent takes priority over generic educational wording
  if (WEB_EXPLICIT_RE.test(trimmed)) {
    return { intent: 'web_research', isFollowUp, mathCheck: null };
  }

  if (PROGRAMMING_RE.test(trimmed)) {
    return { intent: 'programming', isFollowUp, mathCheck: null };
  }

  if (CREATIVE_RE.test(trimmed) || CREATIVE_URDU_RE.test(trimmed)) {
    return { intent: 'creative', isFollowUp, mathCheck: null };
  }

  if (LOGIC_RE.test(trimmed)) {
    return { intent: 'logic', isFollowUp, mathCheck: null };
  }

  if (FACTUAL_LOOKUP_RE.test(trimmed)) {
    return { intent: 'factual_lookup', isFollowUp, mathCheck: null };
  }

  if (SCIENCE_RE.test(trimmed)) {
    return { intent: 'science', isFollowUp, mathCheck: null };
  }

  if (isFollowUp) {
    return { intent: 'follow_up', isFollowUp: true, mathCheck: null };
  }

  if (EDUCATIONAL_RE.test(trimmed) || EDUCATIONAL_URDU_RE.test(trimmed) || FACTUAL_URDU_SCIENCE_MATH_RE.test(trimmed)) {
    return { intent: 'educational', isFollowUp: false, mathCheck: null };
  }

  return { intent: 'general', isFollowUp: false, mathCheck: null };
}

/* -------------------------------------------------------------------------- */
/* Step 5 — Strategy & Inference Parameter Selection                          */
/* -------------------------------------------------------------------------- */

export function selectStrategy(
  intent: IntentType,
  complexity: ComplexityLevel,
  hasAttachments: boolean,
  isFollowUp: boolean
): StrategyConfig {
  if (hasAttachments && intent === 'image_query') {
    return {
      temperatureMultiplier: 0.4,
      maxTokensScale: 0.5,
      contextMessagesBonus: 0,
      instruction:
        'HONESTY RULE: You are a text-only on-device WebLLM model and CANNOT see, inspect, or read pixels of attached images. Clearly and politely tell the user that you cannot analyze the image directly, and ask them to describe it in text.',
    };
  }

  switch (intent) {
    case 'greeting':
      return {
        temperatureMultiplier: 0.8,
        maxTokensScale: 0.4,
        contextMessagesBonus: 0,
        instruction:
          'Give a warm, natural, brief greeting (1–2 sentences) in the same language and ask how you can help.',
      };
    case 'creator':
      return {
        temperatureMultiplier: 0.2,
        maxTokensScale: 0.35,
        contextMessagesBonus: 0,
        instruction:
          'Always state clearly that you were created by Asher abbas. Do not mention any company, lab, or other model creator.',
      };
    case 'math':
      return {
        temperatureMultiplier: 0.15,
        maxTokensScale: 0.7,
        contextMessagesBonus: 0,
        instruction:
          'Show the exact verified calculation clearly and briefly. Never contradict the verified calculator result provided below. State the final answer prominently.',
      };
    case 'programming':
      return {
        temperatureMultiplier: 0.35,
        maxTokensScale: 1.0,
        contextMessagesBonus: 2,
        instruction:
          'Provide clean, practical, working code inside fenced Markdown code blocks with brief, clear explanation of how it works. Do not invent non-existent APIs.',
      };
    case 'science':
      return {
        temperatureMultiplier: 0.45,
        maxTokensScale: complexity === 'complex' ? 1.0 : 0.8,
        contextMessagesBonus: 2,
        instruction:
          'Explain accurately using plain science concepts. Give a simple direct answer first, then brief clear details or an example if helpful. Admit uncertainty rather than guessing.',
      };
    case 'logic':
      return {
        temperatureMultiplier: 0.3,
        maxTokensScale: 0.9,
        contextMessagesBonus: 2,
        instruction:
          'Think step-by-step carefully before stating the final conclusion. Double-check constraints so the answer actually matches every condition in the question.',
      };
    case 'creative':
      return {
        temperatureMultiplier: 1.0,
        maxTokensScale: 1.0,
        contextMessagesBonus: 2,
        instruction:
          'Follow the exact style, tone, format, and language requested by the user. Stay original and avoid cliché filler.',
      };
    case 'web_research':
    case 'factual_lookup':
      return {
        temperatureMultiplier: 0.35,
        maxTokensScale: complexity === 'complex' ? 1.0 : 0.85,
        contextMessagesBonus: 2,
        instruction:
          'Answer the exact factual question directly. Rely strictly on any retrieved web snippets provided below; if none are available or online lookup failed, clearly state uncertainty instead of inventing dates, prices, or live facts.',
      };
    case 'follow_up':
      return {
        temperatureMultiplier: 0.65,
        maxTokensScale: complexity === 'complex' ? 1.0 : 0.8,
        contextMessagesBonus: 4,
        instruction:
          'This is a follow-up to the previous turn. Resolve words like "it", "that", "more", "again", "ye", "woh", or "dobara" using the recent conversation history. Continue seamlessly without restarting.',
      };
    case 'educational':
      return {
        temperatureMultiplier: 0.55,
        maxTokensScale: complexity === 'simple' ? 0.6 : 0.95,
        contextMessagesBonus: 2,
        instruction:
          complexity === 'simple'
            ? 'Give a clear, simple, accurate answer in 2–4 concise sentences.'
            : 'Explain step-by-step with clear headings or bullet points and a concrete example so it is easy to understand.',
      };
    default:
      return {
        temperatureMultiplier: isFollowUp ? 0.65 : 0.7,
        maxTokensScale: complexity === 'simple' ? 0.55 : complexity === 'complex' ? 1.0 : 0.8,
        contextMessagesBonus: isFollowUp ? 4 : 0,
        instruction:
          complexity === 'simple'
            ? 'Answer the user’s exact question directly and concisely. No unnecessary filler.'
            : 'Address every part of the user’s question accurately, clearly, and honestly.',
      };
  }
}

function buildTaskSummary(intent: IntentType, text: string, mathCheck: MathCheck, isFollowUp: boolean): string {
  const short = text.trim().slice(0, 90);
  if (intent === 'math' && mathCheck?.ok) {
    return `Compute verified arithmetic expression "${mathCheck.expression}" = ${mathCheck.formatted}`;
  }
  if (intent === 'math' && mathCheck && !mathCheck.ok) {
    return `Explain math error honestly (${mathCheck.error})`;
  }
  if (intent === 'image_query') {
    return 'Honestly inform user that local text model cannot inspect image pixels';
  }
  if (intent === 'creator') {
    return 'Identify creator as Asher abbas';
  }
  if (intent === 'web_research') {
    return `Research and answer current/online query honestly: "${short}"`;
  }
  if (intent === 'factual_lookup') {
    return `Answer factual lookup accurately with grounding: "${short}"`;
  }
  if (isFollowUp) {
    return `Continue previous topic using conversation context: "${short}"`;
  }
  return `Fulfill ${intent} request accurately: "${short}"`;
}

/**
 * Execute Steps 1–5 of the reasoning pipeline.
 */
export function buildReasoningPlan(
  messages: ChatMessage[],
  uiLanguage: LanguageMode,
  hasAttachments = false
): ReasoningPlan {
  const lastUserIndex = [...messages].reverse().findIndex((m) => m.role === 'user');
  const latestMsg = lastUserIndex >= 0 ? messages[messages.length - 1 - lastUserIndex] : null;
  const rawInput = latestMsg?.content?.trim() ?? '';
  const priorHistory =
    lastUserIndex >= 0 ? messages.slice(0, messages.length - 1 - lastUserIndex) : [];

  const languageAnalysis = analyzeMessageLanguage(rawInput, uiLanguage);
  const { intent, isFollowUp, mathCheck } = classifyIntent(
    rawInput,
    priorHistory,
    hasAttachments || Boolean(latestMsg?.attachments?.length)
  );
  const complexity = assessComplexity(rawInput, intent);
  const effectiveHasAttachments = hasAttachments || Boolean(latestMsg?.attachments?.length);
  const isAmbiguous = !effectiveHasAttachments && isAmbiguousPrompt(rawInput, priorHistory);
  const strategy = selectStrategy(intent, complexity, effectiveHasAttachments, isFollowUp);
  const resolvedContextHint = isFollowUp ? summarizeRecentContext(priorHistory) : undefined;
  const shouldSearchWeb = isAmbiguous ? false : needsWebSearch(rawInput, intent);
  const taskSummary = isAmbiguous
    ? 'Ask one brief, polite clarifying question because the request lacks specific context'
    : buildTaskSummary(intent, rawInput, mathCheck, isFollowUp);

  return {
    rawInput,
    normalizedInput: rawInput.toLowerCase(),
    languageAnalysis,
    intent,
    complexity,
    taskSummary,
    isFollowUp,
    isAmbiguous,
    resolvedContextHint,
    shouldSearchWeb,
    mathCheck,
    hasAttachments: effectiveHasAttachments,
    strategy,
  };
}

/* -------------------------------------------------------------------------- */
/* Step 5b — Build Compact Grounded System Prompt for Small Local Models      */
/* -------------------------------------------------------------------------- */

export function buildReasoningSystemPrompt(
  plan: ReasoningPlan,
  preferredLanguage: ResponseLanguagePreference,
  customInstructions?: string,
  webResult?: WebSearchResult
): string {
  const langPrompt = buildMultilingualSystemPrompt(plan.languageAnalysis, preferredLanguage);

  const sections: string[] = [
    langPrompt,
    [
      'ACCURACY & LANGUAGE RULES:',
      '- Understand the exact question (including mixed-language sentences) and answer THAT question directly.',
      '- Stay in the user’s preferred language and script; never randomly switch languages.',
      '- Never invent facts, numbers, URLs, citations, or fake search results.',
      '- Clearly separate verified facts from uncertainty or assumptions.',
      '- If the question is genuinely unclear, ask one short clarifying question instead of guessing.',
    ].join('\n'),
    `TASK: ${plan.taskSummary}\nSTRATEGY: ${
      plan.isAmbiguous
        ? 'Politely ask the user to clarify what specific topic, problem, or task they need help with in 1–2 short sentences.'
        : plan.strategy.instruction
    }`,
  ];

  if (plan.resolvedContextHint) {
    sections.push(`RECENT CONVERSATION MEMORY: ${plan.resolvedContextHint}`);
  }

  if (plan.mathCheck?.ok) {
    sections.push(
      `VERIFIED CALCULATOR RESULT (exact, computed safely): ${plan.mathCheck.expression} = ${plan.mathCheck.formatted}\nUse this exact numeric result in your explanation.`
    );
  } else if (plan.mathCheck && !plan.mathCheck.ok) {
    sections.push(
      `VERIFIED CALCULATOR ERROR: ${plan.mathCheck.expression} cannot be evaluated (${plan.mathCheck.error}). Explain this error clearly.`
    );
  }

  if (webResult && webResult.status !== 'none') {
    const webBlock = buildWebContextBlock(webResult);
    if (webBlock) sections.push(webBlock);
  }

  const extra = customInstructions?.trim();
  if (extra) {
    sections.push(`Additional user preference: ${extra.slice(0, 600)}`);
  }

  return sections.join('\n\n');
}

/* -------------------------------------------------------------------------- */
/* Step 7 & 8 — Answer Quality Verification & Retry Hint Builder              */
/* -------------------------------------------------------------------------- */

const GENERIC_NON_ANSWER_RE =
  /^(i'?m\s+sorry,?\s+i\s+don'?t\s+understand|as\s+an\s+ai,?\s+i\s+cannot\s+help|i\s+cannot\s+answer\s+that|sure!\s*here\s+is\s+(an?\s+)?answer[:.]?\s*$|that\s+is\s+a\s+great\s+question[.!]*\s*$)/i;

const FAKE_SEARCH_CLAIM_RE =
  /\b(i\s+(just\s+)?searched\s+(the\s+)?(web|google|internet)|according\s+to\s+my\s+live\s+search|i\s+found\s+online\s+just\s+now|live\s+results\s+from\s+google)\b/i;

function hasObviousRepetitionLoop(text: string): boolean {
  const sentences = text
    .split(/[.!?؟۔\n]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 18);
  if (sentences.length < 3) return false;
  const counts = new Map<string, number>();
  for (const s of sentences) {
    const next = (counts.get(s) ?? 0) + 1;
    counts.set(s, next);
    if (next >= 3) return true;
  }
  return false;
}

function hasUnexpectedDevanagari(text: string, plan: ReasoningPlan): boolean {
  const wantsHindi =
    plan.languageAnalysis.detected === 'hi' ||
    plan.languageAnalysis.detected === 'mixed-hi-en';
  if (wantsHindi) return false;
  return /[\u0900-\u097F]{3,}/.test(text);
}

/**
 * Check whether the generated answer genuinely addresses the user's question,
 * respects language & honesty rules, and avoids loops, cutoffs, or math errors.
 */
export function evaluateAnswerQuality(
  answer: string,
  plan: ReasoningPlan,
  searchStatus: SearchStatus = 'none'
): QualityCheckResult {
  const trimmed = answer.trim();
  const issues: string[] = [];
  let score = 100;

  if (!trimmed) {
    return {
      ok: false,
      score: 0,
      issues: ['Empty response generated.'],
      correctionHint: `You returned an empty reply. Directly answer this user request: "${plan.rawInput.slice(0, 180)}"`,
    };
  }

  // Too short for non-greeting / non-math questions
  if (
    trimmed.length < 8 &&
    plan.intent !== 'greeting' &&
    plan.intent !== 'math' &&
    plan.intent !== 'creator'
  ) {
    issues.push('Response is too short to answer the question.');
    score -= 45;
  }

  // Generic filler / deflection
  if (GENERIC_NON_ANSWER_RE.test(trimmed)) {
    issues.push('Response is a generic non-answer.');
    score -= 55;
  }

  // Repetition loop
  if (hasObviousRepetitionLoop(trimmed)) {
    issues.push('Response repeats the same sentence multiple times.');
    score -= 45;
  }

  // Creator attribution enforcement
  if (plan.intent === 'creator' && !/asher\s+abbas/i.test(trimmed)) {
    issues.push('Creator attribution missing Asher abbas.');
    score -= 60;
  }

  // Exact math verification
  if (plan.intent === 'math' && plan.mathCheck?.ok) {
    const expected = plan.mathCheck.formatted;
    const normalizedAns = trimmed.replace(/,/g, '');
    const numericTarget = expected.replace(/,/g, '');
    if (!normalizedAns.includes(numericTarget)) {
      issues.push(`Calculated answer missing verified value ${expected}.`);
      score -= 50;
    }
  }

  // Prevent fake web-search claims when no search actually succeeded
  if (searchStatus !== 'searched' && FAKE_SEARCH_CLAIM_RE.test(trimmed)) {
    issues.push('Answer falsely claims a live web search succeeded.');
    score -= 50;
  }

  // Image honesty guard
  if (
    plan.intent === 'image_query' &&
    plan.hasAttachments &&
    !/cannot\s+(see|view|analyze|read|inspect)|can'?t\s+(see|view|analyze|read|inspect)|text[- ]only|نہیں\s*دیکھ|dekh\s+nahi/iu.test(trimmed)
  ) {
    issues.push('Answer failed to honestly state text-only model cannot inspect images.');
    score -= 50;
  }

  // Language mismatch guard: Urdu script prompt shouldn't get Devanagari or pure long English
  if (hasUnexpectedDevanagari(trimmed, plan)) {
    issues.push('Answer used Devanagari script instead of requested language.');
    score -= 45;
  }
  if (
    plan.languageAnalysis.detected === 'ur' &&
    plan.intent !== 'programming' &&
    plan.intent !== 'math' &&
    trimmed.length > 40
  ) {
    const urduChars = (trimmed.match(/[\u0600-\u06FF]/g) ?? []).length;
    if (urduChars === 0) {
      issues.push('Urdu script prompt received English-only reply.');
      score -= 40;
    }
  }

  // Severe mid-sentence cutoff check (only for clearly incomplete output)
  if (
    trimmed.length > 80 &&
    /[,:;\-(]$/.test(trimmed) &&
    !trimmed.includes('```')
  ) {
    issues.push('Response ended abruptly mid-sentence.');
    score -= 30;
  }

  const finalScore = Math.max(0, score);
  const ok = finalScore >= 65;

  const correctionHint = ok
    ? undefined
    : [
        `Your previous draft had these issues: ${issues.join(' ')}`,
        `Write a corrected, direct, complete answer to: "${plan.rawInput.slice(0, 220)}"`,
        plan.mathCheck?.ok ? `The exact verified math result is ${plan.mathCheck.formatted}.` : '',
        searchStatus !== 'searched'
          ? 'Do NOT claim you searched the internet.'
          : 'Ground factual claims in the provided Wikipedia snippets.',
        plan.languageAnalysis.detected === 'ur'
          ? 'Reply strictly in Urdu script (اردو).'
          : '',
      ]
        .filter(Boolean)
        .join(' ');

  return { ok, score: finalScore, issues, correctionHint };
}

/* -------------------------------------------------------------------------- */
/* Honest Deterministic Helpers (Zero Fake Intelligence)                      */
/* -------------------------------------------------------------------------- */

export function buildHonestImageOnlyReply(language: LanguageMode): string {
  if (language === 'ur') {
    return 'آپ کی تصویر اس چیٹ میں محفوظ ہو گئی ہے، لیکن فی الحال لوڈ ہونے والا لوکل WebLLM ٹیکسٹ ماڈل تصاویر کے پکسلز نہیں دیکھ سکتا۔ برائے مہربانی تصویر کے بارے میں متن میں لکھ کر پوچھیں تاکہ میں درست مدد کر سکوں۔';
  }
  if (language === 'roman-ur') {
    return 'Aapki image is chat mein local preview ke tor par save ho gayi hai, lekin abhi ka local WebLLM text model image ke pixels dekh ya analyze nahi kar sakta. Meharbani karke text mein describe karein ke kya poochna hai.';
  }
  return 'Your image preview is saved locally in this chat, but the on-device WebLLM text model cannot see or analyze image pixels yet. Please describe what you need help with in text so I can answer honestly.';
}

export function buildVerifiedMathReply(
  mathCheck: MathCheck,
  language: LanguageMode
): string | null {
  if (!mathCheck) return null;
  if (!mathCheck.ok) {
    if (language === 'ur') {
      return `یہ حساب حل نہیں ہو سکتا: **${mathCheck.error}** (\`${mathCheck.expression}\`)۔`;
    }
    if (language === 'roman-ur') {
      return `Ye calculation evaluate nahi ho sakti: **${mathCheck.error}** (\`${mathCheck.expression}\`).`;
    }
    return `That calculation cannot be evaluated: **${mathCheck.error}** (\`${mathCheck.expression}\`).`;
  }
  if (language === 'ur') {
    return `درست حسابی نتیجہ:\n\n\`${mathCheck.expression}\` = **${mathCheck.formatted}**`;
  }
  if (language === 'roman-ur') {
    return `Exact verified jawab:\n\n\`${mathCheck.expression}\` = **${mathCheck.formatted}**`;
  }
  return `Exact verified result:\n\n\`${mathCheck.expression}\` = **${mathCheck.formatted}**`;
}

/* -------------------------------------------------------------------------- */
/* Compatible Model Auto-Selection & Fallback                                 */
/* -------------------------------------------------------------------------- */

export function isModelCompatible(
  model: ModelOption,
  webgpu: WebGPUCheckResult | null
): boolean {
  if (!webgpu?.supported) return false;
  if (model.requiresShaderF16 && !webgpu.hasShaderF16) return false;
  return true;
}

/**
 * Select the best genuinely compatible local WebLLM model.
 * Priority:
 *  1. Currently loaded compatible model
 *  2. User's selected compatible model (if cached or online)
 *  3. Any cached compatible model (preferring Normal > Fast > Ultra > Ultra Fast)
 *  4. First compatible uncached model when online (preferring Normal > Fast)
 */
export function selectBestCompatibleModel(
  selectedModelId: string | null,
  loadedModelId: string | null,
  cachedModels: Record<string, boolean>,
  webgpu: WebGPUCheckResult | null,
  isOnline: boolean
): ModelOption | null {
  if (!webgpu?.supported) return null;

  const compatible = SUPPORTED_MODELS.filter((m) => isModelCompatible(m, webgpu));
  if (compatible.length === 0) return null;

  const selected = getModelById(selectedModelId);
  if (selected && isModelCompatible(selected, webgpu)) {
    if (loadedModelId === selected.id || cachedModels[selected.id] || isOnline) {
      return selected;
    }
  }

  if (loadedModelId) {
    const loaded = getModelById(loadedModelId);
    if (loaded && isModelCompatible(loaded, webgpu)) return loaded;
  }

  const cachedCompatible = compatible.find((m) => Boolean(cachedModels[m.id]));
  if (cachedCompatible) return cachedCompatible;

  if (isOnline) {
    return compatible[0];
  }

  return null;
}

export function suggestFallbackModel(
  failedModelId: string,
  cachedModels: Record<string, boolean>,
  webgpu: WebGPUCheckResult | null,
  isOnline: boolean
): ModelOption | null {
  if (!webgpu?.supported) return null;
  const candidates = SUPPORTED_MODELS.filter(
    (m) => m.id !== failedModelId && isModelCompatible(m, webgpu)
  );
  const cached = candidates.find((m) => Boolean(cachedModels[m.id]));
  if (cached) return cached;
  if (isOnline) {
    return candidates[0] ?? null;
  }
  return null;
}
