export type LanguageMode = 'en' | 'ur' | 'roman-ur';

export type MessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  language?: LanguageMode;
  modelId?: string;
  stopped?: boolean;
  error?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  language: LanguageMode;
  messages: ChatMessage[];
}

export interface ModelOption {
  id: string;
  name: string;
  label: string;
  vramMB: number;
  approxDownloadLabel: string;
  description: string;
  bestFor: string;
  recommended?: boolean;
  needsLowMemory?: boolean;
}

export interface AppSettings {
  selectedModelId: string;
  language: LanguageMode;
  temperature: number;
}

export type EngineStatus =
  | 'idle'
  | 'checking'
  | 'downloading'
  | 'ready'
  | 'generating'
  | 'error'
  | 'unsupported';

export interface EngineProgress {
  progress: number; // 0 to 1
  text: string;
  timeElapsed?: number;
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
