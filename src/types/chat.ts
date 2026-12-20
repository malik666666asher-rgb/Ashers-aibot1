export type LanguageMode = 'en' | 'ur' | 'roman-ur';

export type ResponseLanguagePreference =
  | 'auto'
  | 'en'
  | 'ur'
  | 'roman-ur'
  | 'mixed-ur-en'
  | 'mixed-roman-ur-en'
  | 'hi'
  | 'roman-hi'
  | 'mixed-hi-en'
  | 'ar'
  | 'fa'
  | 'es'
  | 'fr'
  | 'de'
  | 'tr'
  | 'pt'
  | 'ru'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'bn'
  | 'pa';

export type MessageRole = 'user' | 'assistant';

export type ConversationThemeId =
  | 'neon-nexus'
  | 'cyber-emerald'
  | 'aurora-violet'
  | 'solar-obsidian';

export type AnimationMode = 'full' | 'reduced' | 'off';

export type GlassIntensity = 'standard' | 'frosted' | 'saver';

export type FontSizeMode = 'compact' | 'normal' | 'large';

export type BackgroundMode = 'auto' | 'manual' | 'static';

export type PerformanceProfileId =
  | 'auto-pilot'
  | 'eco-saver'
  | 'lite'
  | 'balanced'
  | 'performance';

export type DeviceProfileTier = 'low-end' | 'mid-range' | 'high-end';

export type PersonalityPresetId =
  | 'balanced'
  | 'coder'
  | 'tutor'
  | 'creative'
  | 'urdu-dost'
  | 'custom';

export interface ImageAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  dataUrl: string;
}

export interface GenerationMetrics {
  modelId: string;
  modeId: ModelModeId;
  durationMs: number;
  firstTokenMs?: number;
  tokensGenerated?: number;
  tokensPerSecond?: number;
  measuredAt: number;
}

export type SearchStatus = 'none' | 'searched' | 'offline' | 'failed';

export type IntentType =
  | 'greeting'
  | 'creator'
  | 'math'
  | 'science'
  | 'programming'
  | 'logic'
  | 'educational'
  | 'creative'
  | 'factual_lookup'
  | 'web_research'
  | 'follow_up'
  | 'image_query'
  | 'chitchat'
  | 'general';

export interface WebSource {
  title: string;
  snippet: string;
  url: string;
  source: string;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  language?: LanguageMode;
  modelId?: string;
  stopped?: boolean;
  error?: string;
  attachments?: ImageAttachment[];
  metrics?: GenerationMetrics;
  sources?: WebSource[];
  searchStatus?: SearchStatus;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  language: LanguageMode;
  folder?: string;
  pinned?: boolean;
  messages: ChatMessage[];
}

export interface BookmarkedAnswer {
  id: string;
  chatId: string;
  chatTitle: string;
  messageId: string;
  content: string;
  createdAt: number;
  tag?: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  folder: string;
  pinned?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface PromptTemplate {
  id: string;
  title: string;
  category: 'Writing' | 'Coding' | 'Study' | 'Productivity' | 'Urdu & Roman' | 'Custom';
  prompt: string;
  isCustom?: boolean;
}

export interface CalcHistoryEntry {
  id: string;
  expression: string;
  result: string;
  createdAt: number;
}

export type ModelModeId = 'normal' | 'fast' | 'ultra' | 'ultra-fast';

export interface ModeInferenceConfig {
  maxTokens: number;
  contextMessages: number;
  topP: number;
  temperatureScale: number;
  frequencyPenalty: number;
}

export interface ModelOption {
  modeId: ModelModeId;
  modeName: 'Normal' | 'Fast' | 'Ultra' | 'Ultra Fast';
  id: string;
  name: string;
  paramsLabel: string;
  label: string;
  speedPriority: string;
  speedLabel: string;
  qualityLabel: string;
  memoryRequirementLabel: string;
  qualityTradeoff: string;
  vramMB: number;
  downloadSizeMB: number;
  approxDownloadLabel: string;
  largeDownload: boolean;
  requiresShaderF16?: boolean;
  description: string;
  bestFor: string;
  multilingualNote: string;
  needsLowMemory?: boolean;
  inference: ModeInferenceConfig;
}

export interface AppSettings {
  selectedModelId: string | null;
  language: LanguageMode;
  responseLanguage: ResponseLanguagePreference;
  temperature: number;
  themeId: ConversationThemeId;
  animationMode: AnimationMode;
  glassIntensity: GlassIntensity;
  fontSize: FontSizeMode;
  ttsRate: number;
  autoSpeakReplies: boolean;
  sidebarCollapsed: boolean;
  akMuted: boolean;
  backgroundId: string;
  backgroundMode: BackgroundMode;
  backgroundIntervalSec: number;
  backgroundPaused: boolean;
  batterySaver: boolean;
  performanceProfile: PerformanceProfileId;
  personalityId: PersonalityPresetId;
  customSystemInstructions: string;
}

export type AKCompanionState = 'idle' | 'typing' | 'thinking' | 'answering';

export type EngineStatus =
  | 'idle'
  | 'checking'
  | 'downloading'
  | 'ready'
  | 'generating'
  | 'error'
  | 'unsupported';

export type OrbVisualState =
  | 'idle'
  | 'downloading'
  | 'generating'
  | 'listening'
  | 'speaking'
  | 'error';

export interface EngineProgress {
  progress: number; // 0 to 1
  text: string;
  timeElapsed?: number;
}

export interface StorageEstimateInfo {
  usageBytes: number;
  quotaBytes: number;
  availableBytes: number;
  percentUsed: number;
  supported: boolean;
}

export type WebGPUFailureReason =
  | 'no-api'
  | 'insecure-context'
  | 'no-adapter'
  | 'adapter-error';

export interface WebGPUCheckResult {
  supported: boolean;
  reason?: WebGPUFailureReason;
  hasShaderF16: boolean;
  maxBufferSizeMB?: number;
  adapterInfo?: string;
  title: string;
  message: string;
  suggestions: string[];
}
