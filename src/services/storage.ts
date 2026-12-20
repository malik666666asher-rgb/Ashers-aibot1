import { BACKGROUND_SCENES } from '../config/backgrounds';
import { RESPONSE_LANGUAGE_OPTIONS } from '../config/languages';
import { isSupportedModelId } from '../config/models';
import { VALID_PERFORMANCE_PROFILES } from '../services/deviceProfile';
import type {
  AnimationMode,
  AppSettings,
  BackgroundMode,
  ChatSession,
  ConversationThemeId,
  FontSizeMode,
  GlassIntensity,
  LanguageMode,
  PerformanceProfileId,
  PersonalityPresetId,
  ResponseLanguagePreference,
  StorageEstimateInfo,
} from '../types/chat';

const CHATS_STORAGE_KEY = 'asher_ai_bot_chats_v1';
const ACTIVE_CHAT_KEY = 'asher_ai_bot_active_chat_v1';
const SETTINGS_STORAGE_KEY = 'asher_ai_bot_settings_v1';

const LEGACY_CHATS_STORAGE_KEY = 'as_ai_chats_v1';
const LEGACY_ACTIVE_CHAT_KEY = 'as_ai_active_chat_v1';
const LEGACY_SETTINGS_STORAGE_KEY = 'as_ai_settings_v1';

function detectDefaultAnimationMode(): AnimationMode {
  if (typeof window === 'undefined') return 'full';
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'reduced';
    }
  } catch {
    // Ignore
  }
  return 'full';
}

const DEFAULT_SETTINGS: AppSettings = {
  selectedModelId: null,
  language: 'en',
  responseLanguage: 'auto',
  temperature: 0.7,
  themeId: 'neon-nexus',
  animationMode: 'full',
  glassIntensity: 'frosted',
  fontSize: 'normal',
  ttsRate: 1.0,
  autoSpeakReplies: false,
  sidebarCollapsed: false,
  akMuted: false,
  backgroundId: BACKGROUND_SCENES[0].id,
  backgroundMode: 'auto',
  backgroundIntervalSec: 10,
  backgroundPaused: false,
  batterySaver: false,
  performanceProfile: 'auto-pilot',
  personalityId: 'balanced',
  customSystemInstructions: '',
};

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function sortChats(chats: ChatSession[]): ChatSession[] {
  return [...chats].sort((a, b) => {
    const aPinned = a.pinned ? 1 : 0;
    const bPinned = b.pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return b.updatedAt - a.updatedAt;
  });
}

export function loadChats(): ChatSession[] {
  try {
    const raw =
      localStorage.getItem(CHATS_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_CHATS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortChats(
      parsed.filter(
        (c): c is ChatSession =>
          Boolean(c && typeof c.id === 'string' && Array.isArray(c.messages))
      )
    );
  } catch {
    return [];
  }
}

export function saveChats(chats: ChatSession[]): void {
  try {
    localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chats));
  } catch {
    try {
      const withoutImages = chats.map((chat) => ({
        ...chat,
        messages: chat.messages.map((m) => ({ ...m, attachments: undefined })),
      }));
      localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(withoutImages));
    } catch {
      try {
        const trimmed = chats.slice(0, Math.max(1, Math.floor(chats.length * 0.7)));
        localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        // Storage unavailable
      }
    }
  }
}

export function loadActiveChatId(): string | null {
  try {
    return (
      localStorage.getItem(ACTIVE_CHAT_KEY) ??
      localStorage.getItem(LEGACY_ACTIVE_CHAT_KEY)
    );
  } catch {
    return null;
  }
}

export function saveActiveChatId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_CHAT_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_CHAT_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

const VALID_THEMES: ConversationThemeId[] = [
  'neon-nexus',
  'cyber-emerald',
  'aurora-violet',
  'solar-obsidian',
];
const VALID_ANIM: AnimationMode[] = ['full', 'reduced', 'off'];
const VALID_GLASS: GlassIntensity[] = ['standard', 'frosted', 'saver'];
const VALID_FONT: FontSizeMode[] = ['compact', 'normal', 'large'];
const VALID_BG_MODES: BackgroundMode[] = ['auto', 'manual', 'static'];
const VALID_PERSONALITIES: PersonalityPresetId[] = [
  'balanced',
  'coder',
  'tutor',
  'creative',
  'urdu-dost',
  'custom',
];
const VALID_BG_IDS = new Set(BACKGROUND_SCENES.map((b) => b.id));
const VALID_RESPONSE_LANGS = new Set<ResponseLanguagePreference>(
  RESPONSE_LANGUAGE_OPTIONS.map((o) => o.id)
);

export function loadSettings(): AppSettings {
  const defaultAnim = detectDefaultAnimationMode();
  try {
    const raw =
      localStorage.getItem(SETTINGS_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, animationMode: defaultAnim };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const validLang: LanguageMode =
      parsed.language === 'ur' || parsed.language === 'roman-ur' || parsed.language === 'en'
        ? parsed.language
        : DEFAULT_SETTINGS.language;
    const validResponseLang: ResponseLanguagePreference =
      parsed.responseLanguage && VALID_RESPONSE_LANGS.has(parsed.responseLanguage)
        ? parsed.responseLanguage
        : 'auto';

    return {
      selectedModelId: isSupportedModelId(parsed.selectedModelId)
        ? parsed.selectedModelId
        : null,
      language: validLang,
      responseLanguage: validResponseLang,
      temperature:
        typeof parsed.temperature === 'number' && parsed.temperature >= 0 && parsed.temperature <= 1.5
          ? parsed.temperature
          : DEFAULT_SETTINGS.temperature,
      themeId:
        parsed.themeId && VALID_THEMES.includes(parsed.themeId)
          ? parsed.themeId
          : DEFAULT_SETTINGS.themeId,
      animationMode:
        parsed.animationMode && VALID_ANIM.includes(parsed.animationMode)
          ? parsed.animationMode
          : defaultAnim,
      glassIntensity:
        parsed.glassIntensity && VALID_GLASS.includes(parsed.glassIntensity)
          ? parsed.glassIntensity
          : DEFAULT_SETTINGS.glassIntensity,
      fontSize:
        parsed.fontSize && VALID_FONT.includes(parsed.fontSize)
          ? parsed.fontSize
          : DEFAULT_SETTINGS.fontSize,
      ttsRate:
        typeof parsed.ttsRate === 'number' && parsed.ttsRate >= 0.6 && parsed.ttsRate <= 1.6
          ? parsed.ttsRate
          : DEFAULT_SETTINGS.ttsRate,
      autoSpeakReplies: Boolean(parsed.autoSpeakReplies),
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      akMuted: Boolean(parsed.akMuted),
      backgroundId:
        parsed.backgroundId && VALID_BG_IDS.has(parsed.backgroundId)
          ? parsed.backgroundId
          : DEFAULT_SETTINGS.backgroundId,
      backgroundMode:
        parsed.backgroundMode && VALID_BG_MODES.includes(parsed.backgroundMode)
          ? parsed.backgroundMode
          : DEFAULT_SETTINGS.backgroundMode,
      backgroundIntervalSec:
        typeof parsed.backgroundIntervalSec === 'number' &&
        parsed.backgroundIntervalSec >= 5 &&
        parsed.backgroundIntervalSec <= 60
          ? parsed.backgroundIntervalSec
          : DEFAULT_SETTINGS.backgroundIntervalSec,
      backgroundPaused: Boolean(parsed.backgroundPaused),
      batterySaver: Boolean(parsed.batterySaver),
      performanceProfile:
        parsed.performanceProfile &&
        VALID_PERFORMANCE_PROFILES.includes(parsed.performanceProfile as PerformanceProfileId)
          ? (parsed.performanceProfile as PerformanceProfileId)
          : parsed.batterySaver
            ? 'eco-saver'
            : DEFAULT_SETTINGS.performanceProfile,
      personalityId:
        parsed.personalityId && VALID_PERSONALITIES.includes(parsed.personalityId)
          ? parsed.personalityId
          : DEFAULT_SETTINGS.personalityId,
      customSystemInstructions:
        typeof parsed.customSystemInstructions === 'string'
          ? parsed.customSystemInstructions.slice(0, 1200)
          : '',
    };
  } catch {
    return { ...DEFAULT_SETTINGS, animationMode: defaultAnim };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function createNewChat(language: LanguageMode, folder = 'General'): ChatSession {
  const now = Date.now();
  return {
    id: createId('chat'),
    title: language === 'ur' ? 'نئی گفتگو' : language === 'roman-ur' ? 'Nayi Chat' : 'New Chat',
    createdAt: now,
    updatedAt: now,
    language,
    folder,
    pinned: false,
    messages: [],
  };
}

export function deriveChatTitle(firstUserMessage: string): string {
  const clean = firstUserMessage.replace(/\s+/g, ' ').trim();
  if (!clean) return 'New Chat';
  return clean.length > 46 ? `${clean.slice(0, 46).trim()}…` : clean;
}

export function clearAllStoredChats(): void {
  try {
    localStorage.removeItem(CHATS_STORAGE_KEY);
    localStorage.removeItem(ACTIVE_CHAT_KEY);
    localStorage.removeItem(LEGACY_CHATS_STORAGE_KEY);
    localStorage.removeItem(LEGACY_ACTIVE_CHAT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let val = bytes;
  let unit = 0;
  while (val >= 1024 && unit < units.length - 1) {
    val /= 1024;
    unit += 1;
  }
  return `${val >= 100 || unit === 0 ? Math.round(val) : val.toFixed(1)} ${units[unit]}`;
}

export async function estimateBrowserStorage(): Promise<StorageEstimateInfo> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.estimate !== 'function'
  ) {
    return {
      usageBytes: 0,
      quotaBytes: 0,
      availableBytes: 0,
      percentUsed: 0,
      supported: false,
    };
  }
  try {
    const est = await navigator.storage.estimate();
    const usage = est.usage ?? 0;
    const quota = est.quota ?? 0;
    const available = Math.max(0, quota - usage);
    const percentUsed = quota > 0 ? Math.min(100, Math.round((usage / quota) * 100)) : 0;
    return {
      usageBytes: usage,
      quotaBytes: quota,
      availableBytes: available,
      percentUsed,
      supported: true,
    };
  } catch {
    return {
      usageBytes: 0,
      quotaBytes: 0,
      availableBytes: 0,
      percentUsed: 0,
      supported: false,
    };
  }
}

export function exportChatAsMarkdown(chat: ChatSession): string {
  const lines: string[] = [
    `# ${chat.title}`,
    `Exported from Asher AI Bot · ${new Date().toLocaleString()} · Folder: ${chat.folder || 'General'}`,
    '',
    '---',
    '',
  ];
  for (const m of chat.messages) {
    const speaker = m.role === 'user' ? 'You' : 'Asher AI Bot';
    lines.push(`### ${speaker}`);
    if (m.attachments && m.attachments.length > 0) {
      lines.push(`_Attached images: ${m.attachments.map((a) => a.name).join(', ')}_`);
      lines.push('');
    }
    lines.push(m.content || (m.error ? `Error: ${m.error}` : '_No response_'));
    lines.push('');
  }
  return lines.join('\n');
}

export async function isStoragePersisted(): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.persisted !== 'function'
  ) {
    return false;
  }
  try {
    return await navigator.storage.persisted();
  } catch {
    return false;
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.persist !== 'function'
  ) {
    return false;
  }
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

const METRICS_STORAGE_KEY = 'asher_ai_bot_metrics_v1';

export function loadModelMetrics(): Record<string, import('../types/chat').GenerationMetrics> {
  try {
    const raw = localStorage.getItem(METRICS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, import('../types/chat').GenerationMetrics>;
  } catch {
    return {};
  }
}

export function saveModelMetrics(
  metrics: Record<string, import('../types/chat').GenerationMetrics>
): void {
  try {
    localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(metrics));
  } catch {
    // Ignore storage errors
  }
}
