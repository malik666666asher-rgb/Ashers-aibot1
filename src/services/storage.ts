import { DEFAULT_MODEL_ID } from '../config/models';
import type { AppSettings, ChatSession, LanguageMode } from '../types/chat';

const CHATS_STORAGE_KEY = 'asher_ai_bot_chats_v1';
const ACTIVE_CHAT_KEY = 'asher_ai_bot_active_chat_v1';
const SETTINGS_STORAGE_KEY = 'asher_ai_bot_settings_v1';

const LEGACY_CHATS_STORAGE_KEY = 'as_ai_chats_v1';
const LEGACY_ACTIVE_CHAT_KEY = 'as_ai_active_chat_v1';
const LEGACY_SETTINGS_STORAGE_KEY = 'as_ai_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  selectedModelId: DEFAULT_MODEL_ID,
  language: 'en',
  temperature: 0.7,
};

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function loadChats(): ChatSession[] {
  try {
    const raw =
      localStorage.getItem(CHATS_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_CHATS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c): c is ChatSession => Boolean(c && typeof c.id === 'string' && Array.isArray(c.messages)))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveChats(chats: ChatSession[]): void {
  try {
    localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chats));
  } catch {
    // Handle quota errors gracefully by trimming oldest sessions if needed
    try {
      const trimmed = chats.slice(0, Math.max(1, Math.floor(chats.length * 0.7)));
      localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Storage unavailable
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

export function loadSettings(): AppSettings {
  try {
    const raw =
      localStorage.getItem(SETTINGS_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const validLang: LanguageMode =
      parsed.language === 'ur' || parsed.language === 'roman-ur' || parsed.language === 'en'
        ? parsed.language
        : DEFAULT_SETTINGS.language;
    return {
      selectedModelId:
        typeof parsed.selectedModelId === 'string' && parsed.selectedModelId.length > 0
          ? parsed.selectedModelId
          : DEFAULT_SETTINGS.selectedModelId,
      language: validLang,
      temperature:
        typeof parsed.temperature === 'number' && parsed.temperature >= 0 && parsed.temperature <= 1.5
          ? parsed.temperature
          : DEFAULT_SETTINGS.temperature,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function createNewChat(language: LanguageMode): ChatSession {
  const now = Date.now();
  return {
    id: createId('chat'),
    title: language === 'ur' ? 'نئی گفتگو' : language === 'roman-ur' ? 'Nayi Chat' : 'New Chat',
    createdAt: now,
    updatedAt: now,
    language,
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
  } catch {
    // Ignore storage errors
  }
}
