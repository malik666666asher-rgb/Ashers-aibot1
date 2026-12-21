/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Download,
  HardDrive,
  Keyboard,
  Layers,
  Loader2,
  Menu,
  MessageSquare,
  Palette,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  SquarePen,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  AKCompanionState,
  AppSettings,
  BookmarkedAnswer,
  CalcHistoryEntry,
  ChatMessage,
  ChatSession,
  EngineProgress,
  EngineStatus,
  GenerationMetrics,
  ImageAttachment,
  LanguageMode,
  ModelOption,
  NoteItem,
  OrbVisualState,
  PromptTemplate,
  StorageEstimateInfo,
  WebGPUCheckResult,
} from './types/chat';
import {
  getBackgroundById,
  getNextBackground,
  getPrevBackground,
  getRandomBackground,
} from './config/backgrounds';
import { SUPPORTED_MODELS, getModelById } from './config/models';
import {
  analyzeMessageLanguage,
  buildCreatorReply,
  isCreatorQuestion,
  LANGUAGE_PACKS,
} from './config/languages';
import { DEFAULT_PROMPT_TEMPLATES, getPersonalityInstruction } from './config/prompts';
import { getThemePalette } from './config/themes';
import {
  loadSavedAuthSession,
  saveAuthSession,
  signOutGoogleClient,
  type AuthSession,
} from './services/auth';
import { idbGet, idbSet } from './services/idb';
import {
  clearAllStoredChats,
  createId,
  createNewChat,
  deriveChatTitle,
  estimateBrowserStorage,
  formatBytes,
  isStoragePersisted,
  loadActiveChatId,
  loadChats,
  loadModelMetrics,
  loadSettings,
  requestPersistentStorage,
  saveActiveChatId,
  saveChats,
  saveModelMetrics,
  saveSettings,
  sortChats,
} from './services/storage';
import { checkWebGPUCompatibility } from './services/webgpu';
import {
  getCachedModelsMap,
  getEngineState,
  getLoadedModelId,
  loadLocalModel,
  removeModelFromCache,
  stopLocalGeneration,
  streamLocalReply,
} from './services/webllm';
import {
  buildHonestImageOnlyReply,
  buildReasoningPlan,
  buildVerifiedMathReply,
  isModelCompatible,
  selectBestCompatibleModel,
  suggestFallbackModel,
} from './services/reasoning';
import {
  searchPublicWeb,
  tryBuildInstantUtilityReply,
  type WebSearchResult,
} from './services/webSearch';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useVoiceInput } from './hooks/useVoiceInput';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { FuturisticBackground } from './components/FuturisticBackground';
import { AIOrb } from './components/AIOrb';
import { Sidebar } from './components/Sidebar';
import { MessageBubble } from './components/MessageBubble';
import { Composer } from './components/Composer';
import { ModeIcon, SettingsModal, type SettingsTab } from './components/SettingsModal';
import { WorkspaceModal, type WorkspaceTab } from './components/WorkspaceModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { WebGPUNotice } from './components/WebGPUNotice';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SplashScreen } from './components/SplashScreen';
import { AKCompanion } from './components/AKCompanion';
import { AuthScreen } from './components/AuthScreen';
import {
  detectDeviceCapabilities,
  resolvePerformanceConfig,
  sampleLiveFps,
} from './services/deviceProfile';
import {
  InstallFirstPrompt,
  isInstallPromptDismissed,
} from './components/InstallFirstPrompt';

export default function App() {
  const { isInstalled } = usePWAInstall();
  const [measuredFps, setMeasuredFps] = useState<number | null>(null);
  const [installPromptDismissed, setInstallPromptDismissed] = useState<boolean>(() =>
    isInstallPromptDismissed()
  );
  const [authSession, setAuthSession] = useState<AuthSession | null>(() =>
    loadSavedAuthSession()
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [chats, setChats] = useState<ChatSession[]>(() => loadChats());
  const [activeChatId, setActiveChatId] = useState<string | null>(() => {
    const stored = loadChats();
    const savedId = loadActiveChatId();
    if (savedId && stored.some((c) => c.id === savedId)) return savedId;
    return stored[0]?.id ?? null;
  });

  // IndexedDB-backed offline workspace data
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [noteFolders, setNoteFolders] = useState<string[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkedAnswer[]>([]);
  const [customTemplates, setCustomTemplates] = useState<PromptTemplate[]>([]);
  const [calcHistory, setCalcHistory] = useState<CalcHistoryEntry[]>([]);

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<ImageAttachment[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('models');
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('notes');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [voiceChatActive, setVoiceChatActive] = useState(false);

  const [webgpu, setWebgpu] = useState<WebGPUCheckResult | null>(null);
  const [checkingWebGPU, setCheckingWebGPU] = useState(true);
  const [engineStatus, setEngineStatus] = useState<EngineStatus>('checking');
  const [loadedModelId, setLoadedModelId] = useState<string | null>(() =>
    getLoadedModelId()
  );
  const [cachedModels, setCachedModels] = useState<Record<string, boolean>>({});
  const [modelMetrics, setModelMetrics] = useState<Record<string, GenerationMetrics>>(() =>
    loadModelMetrics()
  );
  const [storagePersisted, setStoragePersisted] = useState(false);
  const [pendingLargeDownload, setPendingLargeDownload] = useState<ModelOption | null>(null);
  const [storageInfo, setStorageInfo] = useState<StorageEstimateInfo>({
    usageBytes: 0,
    quotaBytes: 0,
    availableBytes: 0,
    percentUsed: 0,
    supported: false,
  });
  const [progress, setProgress] = useState<EngineProgress>({
    progress: 0,
    text: '',
  });
  const [engineError, setEngineError] = useState<string | null>(null);
  const [downloadingModelId, setDownloadingModelId] = useState<string | null>(null);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [isUserTyping, setIsUserTyping] = useState(false);

  const abortRef = useRef(false);
  const isSendingRef = useRef(false);
  const searchAbortRef = useRef<AbortController | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const voiceChatActiveRef = useRef(false);
  const sendPromptRef = useRef<(text: string) => Promise<void>>(async () => undefined);
  const isOnline = useOnlineStatus();

  voiceChatActiveRef.current = voiceChatActive;

  const theme = useMemo(() => getThemePalette(settings.themeId), [settings.themeId]);
  const deviceCaps = useMemo(
    () => detectDeviceCapabilities(webgpu, measuredFps),
    [webgpu, measuredFps]
  );
  const perfConfig = useMemo(
    () => resolvePerformanceConfig(settings.performanceProfile, deviceCaps),
    [settings.performanceProfile, deviceCaps]
  );
  const activeBg = useMemo(() => getBackgroundById(settings.backgroundId), [settings.backgroundId]);
  const pack = LANGUAGE_PACKS[settings.language];
  const selectedModel = useMemo(
    () => getModelById(settings.selectedModelId),
    [settings.selectedModelId]
  );
  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) ?? null,
    [chats, activeChatId]
  );
  const allTemplates = useMemo(
    () => [...customTemplates, ...DEFAULT_PROMPT_TEMPLATES],
    [customTemplates]
  );
  const bookmarkedMsgIds = useMemo(
    () => new Set(bookmarks.map((b) => b.messageId)),
    [bookmarks]
  );

  const isSelectedModelLoaded = Boolean(
    selectedModel &&
      loadedModelId === selectedModel.id &&
      getEngineState().isLoaded &&
      getEngineState().modelId === selectedModel.id
  );
  const cachedCount = useMemo(
    () => SUPPORTED_MODELS.filter((m) => cachedModels[m.id]).length,
    [cachedModels]
  );

  // Hydrate offline IndexedDB workspace once on boot
  useEffect(() => {
    let mounted = true;
    void Promise.all([
      idbGet<NoteItem[]>('notes', []),
      idbGet<string[]>('note_folders', []),
      idbGet<BookmarkedAnswer[]>('bookmarks', []),
      idbGet<PromptTemplate[]>('custom_templates', []),
      idbGet<CalcHistoryEntry[]>('calc_history', []),
    ]).then(([n, nf, bm, ct, ch]) => {
      if (!mounted) return;
      setNotes(Array.isArray(n) ? n : []);
      setNoteFolders(Array.isArray(nf) ? nf : []);
      setBookmarks(Array.isArray(bm) ? bm : []);
      setCustomTemplates(Array.isArray(ct) ? ct : []);
      setCalcHistory(Array.isArray(ch) ? ch : []);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSaveNotes = useCallback((next: NoteItem[]) => {
    setNotes(next);
    void idbSet('notes', next);
  }, []);

  const handleAddNoteFolder = useCallback((folder: string) => {
    setNoteFolders((prev) => {
      const next = Array.from(new Set([...prev, folder]));
      void idbSet('note_folders', next);
      return next;
    });
  }, []);

  const handleSaveCustomTemplates = useCallback((next: PromptTemplate[]) => {
    setCustomTemplates(next);
    void idbSet('custom_templates', next);
  }, []);

  const handleSaveCalcHistory = useCallback((next: CalcHistoryEntry[]) => {
    setCalcHistory(next);
    void idbSet('calc_history', next);
  }, []);

  const handleToggleBookmark = useCallback(
    (msg: ChatMessage) => {
      if (!activeChat || !msg.content) return;
      setBookmarks((prev) => {
        const exists = prev.some((b) => b.messageId === msg.id);
        const next = exists
          ? prev.filter((b) => b.messageId !== msg.id)
          : [
              {
                id: createId('bm'),
                chatId: activeChat.id,
                chatTitle: activeChat.title,
                messageId: msg.id,
                content: msg.content,
                createdAt: Date.now(),
              },
              ...prev,
            ];
        void idbSet('bookmarks', next);
        return next;
      });
    },
    [activeChat]
  );

  const handleRemoveBookmark = useCallback((id: string) => {
    setBookmarks((prev) => {
      const next = prev.filter((b) => b.id !== id);
      void idbSet('bookmarks', next);
      return next;
    });
  }, []);

  // Voice input & TTS hooks
  const handleFinalVoice = useCallback((spoken: string) => {
    if (voiceChatActiveRef.current) {
      // Hands-free AK voice conversation sends spoken prompt immediately
      void sendPromptRef.current(spoken);
    } else {
      setInput((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
    }
  }, []);

  const voice = useVoiceInput(settings.language, handleFinalVoice);
  const tts = useSpeechSynthesis(settings.ttsRate);

  const handleUpdateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleAuthenticated = useCallback((session: AuthSession) => {
    saveAuthSession(session);
    setAuthSession(session);
  }, []);

  const handleSignOut = useCallback(() => {
    if (authSession?.mode === 'google') {
      signOutGoogleClient(authSession.email);
    }
    saveAuthSession(null);
    setAuthSession(null);
    tts.stop();
  }, [authSession, tts]);

  const handleSwitchAccount = useCallback(() => {
    if (authSession?.mode === 'google') {
      signOutGoogleClient(authSession.email);
    }
    setAuthSession(null);
  }, [authSession]);

  const handlePrevBackground = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      backgroundId: getPrevBackground(prev.backgroundId).id,
    }));
  }, []);

  const handleNextBackground = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      backgroundId: getNextBackground(prev.backgroundId).id,
    }));
  }, []);

  const handleRandomBackground = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      backgroundId: getRandomBackground(prev.backgroundId).id,
    }));
  }, []);

  // Auto-cycle 3D glass backgrounds every N seconds (default 10s), pausing when hidden.
  // Completely independent of the WebLLM model so changing backgrounds NEVER reloads AI!
  useEffect(() => {
    if (
      settings.backgroundMode !== 'auto' ||
      settings.backgroundPaused ||
      !perfConfig.allowBgAutoCycle ||
      perfConfig.effectiveAnimationMode === 'off'
    ) {
      return;
    }

    const ms = Math.max(5000, Math.min(60000, settings.backgroundIntervalSec * 1000));
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setSettings((prev) => ({
          ...prev,
          backgroundId: getNextBackground(prev.backgroundId).id,
        }));
      }
    }, ms);

    return () => window.clearInterval(id);
  }, [
    settings.backgroundMode,
    settings.backgroundPaused,
    settings.backgroundIntervalSec,
    perfConfig.allowBgAutoCycle,
    perfConfig.effectiveAnimationMode,
  ]);

  // Track real user typing activity for AK companion
  const handleInputChange = useCallback((val: string) => {
    setInput(val);
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (val.trim().length > 0) {
      setIsUserTyping(true);
      typingTimerRef.current = window.setTimeout(() => {
        setIsUserTyping(false);
        typingTimerRef.current = null;
      }, 1600);
    } else {
      setIsUserTyping(false);
    }
  }, []);

  useEffect(() => {
    if (!input.trim()) {
      setIsUserTyping(false);
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    }
  }, [input]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  // Sample live FPS once after startup (non-blocking, auto-cleaned on unmount)
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void sampleLiveFps(1100).then((fps) => {
        if (active && fps !== null) setMeasuredFps(fps);
      });
    }, 1800);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  // Sync dynamic theme tokens, device tier, and 5-profile performance settings to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--theme-primary', theme.primary);
    root.style.setProperty('--theme-secondary', theme.secondary);
    root.style.setProperty('--theme-accent', theme.accent);
    root.style.setProperty('--theme-primary-rgb', theme.primaryRgb);
    root.style.setProperty('--theme-secondary-rgb', theme.secondaryRgb);
    root.style.setProperty('--theme-accent-rgb', theme.accentRgb);
    root.style.setProperty('--theme-bg-base', theme.bgBase);
    root.style.setProperty('--theme-bg-deep', theme.bgDeep);
    root.style.setProperty('--theme-user-bubble', theme.userBubbleBg);
    root.style.setProperty('--theme-user-border', theme.userBubbleBorder);
    const effectiveAnim =
      settings.performanceProfile === 'balanced' || settings.performanceProfile === 'performance'
        ? settings.animationMode === 'off'
          ? 'off'
          : perfConfig.effectiveAnimationMode
        : perfConfig.effectiveAnimationMode;
    const effectiveGlass =
      settings.performanceProfile === 'balanced' || settings.performanceProfile === 'performance'
        ? settings.glassIntensity
        : perfConfig.effectiveGlass;
    root.dataset.animations = effectiveAnim;
    root.dataset.glass = effectiveGlass;
    root.dataset.deviceProfile = deviceCaps.tier;
    root.dataset.perfProfile = settings.performanceProfile;
    root.dataset.fontSize = settings.fontSize;
  }, [
    theme,
    settings.animationMode,
    settings.glassIntensity,
    settings.fontSize,
    settings.performanceProfile,
    deviceCaps.tier,
    perfConfig.effectiveAnimationMode,
    perfConfig.effectiveGlass,
  ]);

  // Persist chats & settings locally
  useEffect(() => {
    saveChats(chats);
  }, [chats]);

  useEffect(() => {
    saveActiveChatId(activeChatId);
  }, [activeChatId]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Scroll to bottom on new messages / streaming chunks
  const lastMsgContent = activeChat?.messages[activeChat.messages.length - 1]?.content;
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
  }, [activeChat?.messages.length, streamingMessageId, lastMsgContent]);

  const refreshStorage = useCallback(async () => {
    const [info, persisted] = await Promise.all([
      estimateBrowserStorage(),
      isStoragePersisted(),
    ]);
    setStorageInfo(info);
    setStoragePersisted(persisted);
  }, []);

  const handleRequestPersistStorage = useCallback(async () => {
    const granted = await requestPersistentStorage();
    setStoragePersisted(granted);
    await refreshStorage();
  }, [refreshStorage]);

  const refreshCachedModels = useCallback(async () => {
    const map = await getCachedModelsMap(SUPPORTED_MODELS.map((m) => m.id));
    setCachedModels(map);
    await refreshStorage();
  }, [refreshStorage]);

  const runWebGPUCheck = useCallback(async () => {
    setCheckingWebGPU(true);
    setEngineError(null);
    const result = await checkWebGPUCompatibility();
    setWebgpu(result);
    setCheckingWebGPU(false);
    if (!result.supported) {
      setEngineStatus('unsupported');
    } else {
      setEngineStatus((prev) =>
        prev === 'ready' || prev === 'generating' || prev === 'downloading'
          ? prev
          : 'idle'
      );
      void refreshCachedModels();
    }
  }, [refreshCachedModels]);

  useEffect(() => {
    void runWebGPUCheck();
  }, [runWebGPUCheck]);

  // Auto-select a compatible cached/supported model if none is selected or the
  // saved selection requires unsupported shader-f16. Never downloads automatically.
  useEffect(() => {
    if (!webgpu?.supported) return;
    const current = getModelById(settings.selectedModelId);
    const currentIncompatible = Boolean(current && !isModelCompatible(current, webgpu));
    if (!current || currentIncompatible) {
      const best = selectBestCompatibleModel(
        settings.selectedModelId,
        loadedModelId,
        cachedModels,
        webgpu,
        isOnline
      );
      if (best && best.id !== settings.selectedModelId) {
        setSettings((prev) => ({ ...prev, selectedModelId: best.id }));
      }
    }
  }, [webgpu, settings.selectedModelId, loadedModelId, cachedModels, isOnline]);

  const handleLoadModel = useCallback(
    async (modelId: string): Promise<boolean> => {
      const modelMeta = getModelById(modelId);
      if (!webgpu?.supported) {
        setEngineError(
          webgpu?.message || 'WebGPU is required to run local AI models.'
        );
        return false;
      }

      if (modelMeta?.requiresShaderF16 && !webgpu.hasShaderF16) {
        setEngineError(
          `${modelMeta.modeName} mode (${modelMeta.name}) requires WebGPU shader-f16, which this GPU does not report. Try Normal or Fast mode instead.`
        );
        return false;
      }

      if (!isOnline && !cachedModels[modelId] && loadedModelId !== modelId) {
        setEngineError(
          'Connect to the internet once to download this mode. Already downloaded modes work offline.'
        );
        return false;
      }

      if (
        modelMeta &&
        !cachedModels[modelId] &&
        loadedModelId !== modelId &&
        storageInfo.supported &&
        storageInfo.availableBytes > 0 &&
        storageInfo.availableBytes < modelMeta.downloadSizeMB * 1024 * 1024 * 1.05
      ) {
        setEngineError(
          `Not enough free browser storage (${formatBytes(storageInfo.availableBytes)} free, need ~${modelMeta.downloadSizeMB} MB). Delete an unused model first.`
        );
        return false;
      }

      setEngineError(null);
      setDownloadingModelId(modelId);
      setEngineStatus('downloading');
      setProgress({ progress: 0.02, text: 'Preparing WebLLM runtime…' });

      try {
        await loadLocalModel(modelId, (p) => {
          setProgress(p);
        });
        setLoadedModelId(modelId);
        setSettings((prev) => ({ ...prev, selectedModelId: modelId }));
        setEngineStatus('ready');
        setProgress({ progress: 1, text: 'Ready on device.' });
        void refreshCachedModels();
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Failed to load the local AI mode.';
        const fallback = suggestFallbackModel(modelId, cachedModels, webgpu, isOnline);
        setEngineError(
          fallback
            ? `${msg} Suggested compatible mode: ${fallback.modeName} (${fallback.name}).`
            : msg
        );
        setEngineStatus('error');
        return false;
      } finally {
        setDownloadingModelId(null);
      }
    },
    [webgpu, isOnline, cachedModels, loadedModelId, storageInfo, refreshCachedModels]
  );

  const handleRequestLoadModel = useCallback(
    (model: ModelOption) => {
      if (!webgpu?.supported) {
        setEngineError(webgpu?.message || 'WebGPU is required to run local models.');
        return;
      }
      if (model.requiresShaderF16 && !webgpu.hasShaderF16) {
        setEngineError(
          `${model.modeName} mode (${model.name}) requires WebGPU shader-f16, which this GPU does not report. Try Normal or Fast mode instead.`
        );
        return;
      }
      const isCached = Boolean(cachedModels[model.id]);
      if (!isOnline && !isCached && loadedModelId !== model.id) {
        setEngineError(
          'Connect to the internet once to download this mode. Already downloaded modes work offline.'
        );
        return;
      }
      if (
        !isCached &&
        loadedModelId !== model.id &&
        storageInfo.supported &&
        storageInfo.availableBytes > 0 &&
        storageInfo.availableBytes < model.downloadSizeMB * 1024 * 1024 * 1.05
      ) {
        setEngineError(
          `Not enough free browser storage (${formatBytes(storageInfo.availableBytes)} free, need ~${model.downloadSizeMB} MB).`
        );
        return;
      }
      if (!isCached && loadedModelId !== model.id && model.largeDownload) {
        setPendingLargeDownload(model);
        return;
      }
      void handleLoadModel(model.id);
    },
    [webgpu, cachedModels, isOnline, loadedModelId, storageInfo, handleLoadModel]
  );

  const handleDeleteModelCache = useCallback(
    async (modelId: string) => {
      try {
        await removeModelFromCache(modelId);
        if (loadedModelId === modelId) {
          setLoadedModelId(null);
          setEngineStatus('idle');
        }
        await refreshCachedModels();
      } catch (err) {
        setEngineError(
          err instanceof Error ? err.message : 'Could not delete cached model.'
        );
      }
    },
    [loadedModelId, refreshCachedModels]
  );

  const openSettings = useCallback(
    (tab: SettingsTab = 'appearance') => {
      setSettingsTab(tab);
      setSettingsOpen(true);
      if (tab === 'models') {
        void refreshCachedModels();
      }
    },
    [refreshCachedModels]
  );

  const openWorkspace = useCallback((tab: WorkspaceTab = 'notes') => {
    setWorkspaceTab(tab);
    setWorkspaceOpen(true);
  }, []);

  const handleNewChat = useCallback(() => {
    tts.stop();
    const fresh = createNewChat(settings.language);
    setChats((prev) => sortChats([fresh, ...prev.filter((c) => c.messages.length > 0)]));
    setActiveChatId(fresh.id);
    setInput('');
    setAttachments([]);
  }, [settings.language, tts]);

  const handleDeleteChat = useCallback(
    (id: string) => {
      setChats((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (activeChatId === id) {
          setActiveChatId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeChatId]
  );

  const handleRenameChat = useCallback((id: string, title: string) => {
    setChats((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title, updatedAt: Date.now() } : c))
    );
  }, []);

  const handleSetChatFolder = useCallback((id: string, folder: string) => {
    setChats((prev) =>
      prev.map((c) => (c.id === id ? { ...c, folder, updatedAt: Date.now() } : c))
    );
  }, []);

  const handleTogglePinChat = useCallback((id: string) => {
    setChats((prev) =>
      sortChats(prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)))
    );
  }, []);

  const handleConfirmClearAll = useCallback(() => {
    tts.stop();
    clearAllStoredChats();
    setChats([]);
    setActiveChatId(null);
    setShowClearConfirm(false);
  }, [tts]);

  const handleStopGeneration = useCallback(() => {
    abortRef.current = true;
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
      searchAbortRef.current = null;
    }
    void stopLocalGeneration();
  }, []);

  const runAssistantGeneration = useCallback(
    async (
      targetChatId: string,
      historyForModel: ChatMessage[],
      assistantMsgId: string,
      explicitAttachments?: ImageAttachment[]
    ) => {
      // Steps 1–5: analyze language, intent, conversation memory, math & strategy
      const plan = buildReasoningPlan(
        historyForModel,
        settings.language,
        Boolean(explicitAttachments && explicitAttachments.length > 0)
      );

      // Resolve target model safely, auto-picking a compatible one if needed
      let targetModel = getModelById(settings.selectedModelId);
      if (!targetModel || !isModelCompatible(targetModel, webgpu)) {
        const autoModel = selectBestCompatibleModel(
          settings.selectedModelId,
          getLoadedModelId(),
          cachedModels,
          webgpu,
          isOnline
        );
        if (autoModel) {
          targetModel = autoModel;
          setSettings((prev) => ({ ...prev, selectedModelId: autoModel.id }));
        }
      }

      if (!targetModel) {
        const fallbackMsg =
          plan.intent === 'math' && plan.mathCheck
            ? buildVerifiedMathReply(plan.mathCheck, settings.language)
            : plan.intent === 'image_query' && plan.hasAttachments
              ? buildHonestImageOnlyReply(settings.language)
              : null;

        if (fallbackMsg) {
          setChats((prev) =>
            sortChats(
              prev.map((chat) =>
                chat.id !== targetChatId
                  ? chat
                  : {
                      ...chat,
                      updatedAt: Date.now(),
                      messages: chat.messages.map((m) =>
                        m.id === assistantMsgId ? { ...m, content: fallbackMsg, error: undefined } : m
                      ),
                    }
              )
            )
          );
          return;
        }

        setEngineError(
          'Please select a compatible local WebLLM mode (Normal, Fast, Ultra, or Ultra Fast) first — zero API keys needed.'
        );
        openSettings('models');
        return;
      }

      const targetModelId = targetModel.id;
      const liveEngine = getEngineState();

      if (!liveEngine.isLoaded || liveEngine.modelId !== targetModelId) {
        const ok = await handleLoadModel(targetModelId);
        if (!ok) {
          const fallback = suggestFallbackModel(targetModelId, cachedModels, webgpu, isOnline);
          setChats((prev) =>
            prev.map((chat) =>
              chat.id !== targetChatId
                ? chat
                : {
                    ...chat,
                    messages: chat.messages.map((m) =>
                      m.id === assistantMsgId
                        ? {
                            ...m,
                            error:
                              !isOnline && !cachedModels[targetModelId]
                                ? 'Offline — connect to the internet once to download this local mode, or switch to a cached mode in Models.'
                                : fallback
                                  ? `Could not load ${targetModel?.modeName ?? 'this'} mode. Try ${fallback.modeName} (${fallback.name}) in Models.`
                                  : 'Could not load the selected mode. Open Models to retry or switch modes.',
                          }
                        : m
                    ),
                  }
            )
          );
          return;
        }
      }

      abortRef.current = false;
      setEngineStatus('generating');
      setStreamingMessageId(assistantMsgId);

      // Optional zero-API-key live public web lookup (Wikipedia / Open-Meteo / Dictionary / Wikinews)
      let webResult: WebSearchResult | undefined;
      if (plan.shouldSearchWeb) {
        const controller = new AbortController();
        searchAbortRef.current = controller;
        try {
          webResult = await searchPublicWeb(plan.rawInput, {
            isOnline,
            externalSignal: controller.signal,
            timeoutMs: 6500,
          });
        } finally {
          if (searchAbortRef.current === controller) {
            searchAbortRef.current = null;
          }
        }
      }

      const customInstructions = getPersonalityInstruction(
        settings.personalityId,
        settings.customSystemInstructions
      );

      const isLowEndRuntime =
        deviceCaps.tier === 'low-end' ||
        settings.performanceProfile === 'lite' ||
        settings.performanceProfile === 'eco-saver';

      try {
        // Steps 6–8: generate, verify quality against the question, retry once if needed
        const { text, stopped, metrics } = await streamLocalReply({
          messages: historyForModel,
          language: settings.language,
          responseLanguage: settings.responseLanguage,
          temperature: settings.temperature,
          customInstructions,
          model: targetModel,
          reasoningPlan: plan,
          webResult,
          lowEndDevice: isLowEndRuntime,
          shouldAbort: () => abortRef.current,
          onToken: (fullText) => {
            setChats((prev) =>
              prev.map((chat) =>
                chat.id !== targetChatId
                  ? chat
                  : {
                      ...chat,
                      messages: chat.messages.map((m) =>
                        m.id === assistantMsgId ? { ...m, content: fullText } : m
                      ),
                    }
              )
            );
          },
        });

        setModelMetrics((prev) => {
          const next = { ...prev, [targetModel.id]: metrics };
          saveModelMetrics(next);
          return next;
        });

        // Step 9: display final verified answer + actual sources used (if any)
        const verifiedSources =
          webResult?.status === 'searched' && webResult.sources.length > 0
            ? webResult.sources
            : undefined;
        const searchStatus = webResult?.status ?? 'none';

        setChats((prev) =>
          sortChats(
            prev.map((chat) =>
              chat.id !== targetChatId
                ? chat
                : {
                    ...chat,
                    updatedAt: Date.now(),
                    messages: chat.messages.map((m) =>
                      m.id === assistantMsgId
                        ? {
                            ...m,
                            content: text,
                            stopped,
                            error: undefined,
                            metrics,
                            sources: verifiedSources,
                            searchStatus,
                          }
                        : m
                    ),
                  }
            )
          )
        );
        setEngineStatus('ready');

        // Auto-speak reply if enabled or hands-free AK voice conversation is active
        if (!stopped && text && (settings.autoSpeakReplies || voiceChatActiveRef.current) && tts.supported) {
          tts.speak(assistantMsgId, text, settings.language);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Generation failed.';
        setChats((prev) =>
          prev.map((chat) =>
            chat.id !== targetChatId
              ? chat
              : {
                  ...chat,
                  messages: chat.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, error: message } : m
                  ),
                }
          )
        );
        setEngineStatus('ready');
      } finally {
        setStreamingMessageId(null);
        abortRef.current = false;
      }
    },
    [
      cachedModels,
      handleLoadModel,
      isOnline,
      openSettings,
      settings.autoSpeakReplies,
      settings.customSystemInstructions,
      settings.language,
      settings.personalityId,
      settings.responseLanguage,
      settings.selectedModelId,
      settings.temperature,
      settings.performanceProfile,
      deviceCaps.tier,
      tts,
      webgpu,
    ]
  );

  const sendPrompt = useCallback(
    async (rawText: string, explicitAttachments?: ImageAttachment[]) => {
      const imgs = explicitAttachments ?? attachments;
      const trimmed = rawText.trim();
      if (
        (!trimmed && imgs.length === 0) ||
        isSendingRef.current ||
        engineStatus === 'generating' ||
        engineStatus === 'downloading'
      ) {
        return;
      }

      // Instant, consistent creator attribution ("Asher abbas") in the user's
      // detected or preferred language — works even before downloading a model.
      if (trimmed && isCreatorQuestion(trimmed)) {
        if (voice.isListening) {
          voice.stopListening();
        }
        tts.stop();
        setEngineError(null);
        setIsUserTyping(false);
        setInput('');
        setAttachments([]);

        const analysis = analyzeMessageLanguage(trimmed, settings.language);
        const replyTarget =
          analysis.explicitSwitch || settings.responseLanguage === 'auto'
            ? analysis.detected
            : settings.responseLanguage;
        const replyText = buildCreatorReply(replyTarget);

        let creatorChatId = activeChatId;
        if (!creatorChatId || !chats.some((c) => c.id === creatorChatId)) {
          const fresh = createNewChat(settings.language);
          fresh.title = deriveChatTitle(trimmed);
          creatorChatId = fresh.id;
          setChats((prev) => sortChats([fresh, ...prev]));
          setActiveChatId(fresh.id);
        }

        const userMsg: ChatMessage = {
          id: createId('msg'),
          role: 'user',
          content: trimmed,
          createdAt: Date.now(),
          language: settings.language,
          attachments: imgs.length > 0 ? imgs : undefined,
        };
        const botMsg: ChatMessage = {
          id: createId('msg'),
          role: 'assistant',
          content: replyText,
          createdAt: Date.now(),
          language: settings.language,
        };

        setChats((prev) =>
          sortChats(
            prev.map((chat) => {
              if (chat.id !== creatorChatId) return chat;
              return {
                ...chat,
                title: chat.messages.length === 0 ? deriveChatTitle(trimmed) : chat.title,
                updatedAt: Date.now(),
                messages: [...chat.messages, userMsg, botMsg],
              };
            })
          )
        );
        if ((settings.autoSpeakReplies || voiceChatActiveRef.current) && tts.supported) {
          tts.speak(botMsg.id, replyText, settings.language);
        }
        return;
      }

      // Exact math & image-preview honesty work even before a model is downloaded
      const prePlan = buildReasoningPlan(
        [
          {
            id: 'pre-user',
            role: 'user',
            content: trimmed,
            createdAt: Date.now(),
            attachments: imgs.length > 0 ? imgs : undefined,
          },
        ],
        settings.language,
        imgs.length > 0
      );

      if (prePlan.intent === 'math' && prePlan.mathCheck && (!webgpu?.supported || !getEngineState().isLoaded)) {
        const mathReply = buildVerifiedMathReply(prePlan.mathCheck, settings.language);
        if (mathReply) {
          if (voice.isListening) voice.stopListening();
          tts.stop();
          setEngineError(null);
          setIsUserTyping(false);
          setInput('');
          setAttachments([]);

          let mathChatId = activeChatId;
          if (!mathChatId || !chats.some((c) => c.id === mathChatId)) {
            const fresh = createNewChat(settings.language);
            fresh.title = deriveChatTitle(trimmed);
            mathChatId = fresh.id;
            setChats((prev) => sortChats([fresh, ...prev]));
            setActiveChatId(fresh.id);
          }

          const userMsg: ChatMessage = {
            id: createId('msg'),
            role: 'user',
            content: trimmed,
            createdAt: Date.now(),
            language: settings.language,
          };
          const botMsg: ChatMessage = {
            id: createId('msg'),
            role: 'assistant',
            content: mathReply,
            createdAt: Date.now(),
            language: settings.language,
          };

          setChats((prev) =>
            sortChats(
              prev.map((chat) =>
                chat.id !== mathChatId
                  ? chat
                  : {
                      ...chat,
                      title: chat.messages.length === 0 ? deriveChatTitle(trimmed) : chat.title,
                      updatedAt: Date.now(),
                      messages: [...chat.messages, userMsg, botMsg],
                    }
              )
            )
          );
          if ((settings.autoSpeakReplies || voiceChatActiveRef.current) && tts.supported) {
            tts.speak(botMsg.id, mathReply, settings.language);
          }
          return;
        }
      }

      const liveEngineNow = getEngineState();
      const hasLoadedLocalModel = Boolean(liveEngineNow.isLoaded && liveEngineNow.modelId);
      const hasAnyCachedModel = SUPPORTED_MODELS.some((m) => Boolean(cachedModels[m.id]));

      // Instant built-in replies (greetings, thanks, bye, date/time) work online &
      // offline on ANY phone — even with zero models downloaded or no WebGPU!
      if (trimmed && !hasLoadedLocalModel) {
        const instantReply = tryBuildInstantUtilityReply(trimmed, settings.language);
        if (instantReply) {
          if (voice.isListening) voice.stopListening();
          tts.stop();
          setEngineError(null);
          setIsUserTyping(false);
          setInput('');
          setAttachments([]);

          let instantChatId = activeChatId;
          if (!instantChatId || !chats.some((c) => c.id === instantChatId)) {
            const fresh = createNewChat(settings.language);
            fresh.title = deriveChatTitle(trimmed);
            instantChatId = fresh.id;
            setChats((prev) => sortChats([fresh, ...prev]));
            setActiveChatId(fresh.id);
          }

          const userMsg: ChatMessage = {
            id: createId('msg'),
            role: 'user',
            content: trimmed,
            createdAt: Date.now(),
            language: settings.language,
          };
          const botMsg: ChatMessage = {
            id: createId('msg'),
            role: 'assistant',
            content: instantReply,
            createdAt: Date.now(),
            language: settings.language,
          };

          setChats((prev) =>
            sortChats(
              prev.map((chat) =>
                chat.id !== instantChatId
                  ? chat
                  : {
                      ...chat,
                      title: chat.messages.length === 0 ? deriveChatTitle(trimmed) : chat.title,
                      updatedAt: Date.now(),
                      messages: [...chat.messages, userMsg, botMsg],
                    }
              )
            )
          );
          if ((settings.autoSpeakReplies || voiceChatActiveRef.current) && tts.supported) {
            tts.speak(botMsg.id, instantReply, settings.language);
          }
          return;
        }
      }

      // Free Instant Internet Mode: when ONLINE and no local WebLLM model is loaded
      // yet (or WebGPU isn't supported on a low-end phone), answer directly from
      // live free public web sources (Open-Meteo Weather, Free Dictionary,
      // Wikipedia EN/UR summaries, DuckDuckGo) with ZERO API keys or downloads!
      const selectedMeta = getModelById(settings.selectedModelId);
      const selectedIsCached = Boolean(selectedMeta && cachedModels[selectedMeta.id]);
      const shouldUseFreeInternet =
        Boolean(trimmed) &&
        isOnline &&
        !hasLoadedLocalModel &&
        (!webgpu?.supported || !selectedIsCached);

      if (shouldUseFreeInternet) {
        isSendingRef.current = true;
        abortRef.current = false;
        const controller = new AbortController();
        searchAbortRef.current = controller;

        if (voice.isListening) voice.stopListening();
        tts.stop();
        setEngineError(null);
        setIsUserTyping(false);
        setInput('');
        setAttachments([]);

        let webChatId = activeChatId;
        if (!webChatId || !chats.some((c) => c.id === webChatId)) {
          const fresh = createNewChat(settings.language);
          fresh.title = deriveChatTitle(trimmed);
          webChatId = fresh.id;
          setChats((prev) => sortChats([fresh, ...prev]));
          setActiveChatId(fresh.id);
        }

        const userMsg: ChatMessage = {
          id: createId('msg'),
          role: 'user',
          content: trimmed,
          createdAt: Date.now(),
          language: settings.language,
          attachments: imgs.length > 0 ? imgs : undefined,
        };
        const assistantMsgId = createId('msg');
        const placeholder: ChatMessage = {
          id: assistantMsgId,
          role: 'assistant',
          content: '',
          createdAt: Date.now(),
          language: settings.language,
        };

        setChats((prev) =>
          sortChats(
            prev.map((chat) =>
              chat.id !== webChatId
                ? chat
                : {
                    ...chat,
                    title: chat.messages.length === 0 ? deriveChatTitle(trimmed) : chat.title,
                    updatedAt: Date.now(),
                    messages: [...chat.messages, userMsg, placeholder],
                  }
            )
          )
        );
        setStreamingMessageId(assistantMsgId);

        try {
          const result = await searchPublicWeb(trimmed, {
            isOnline: true,
            externalSignal: controller.signal,
            timeoutMs: 7000,
          });

          const stopped = abortRef.current || controller.signal.aborted;
          const canOfferOfflineMode = Boolean(webgpu?.supported);
          const finalText = stopped
            ? 'Stopped search before it finished.'
            : result.directAnswer
              ? result.directAnswer
              : result.ok && result.sources[0]
                ? `**${result.sources[0].title}**\n\n${result.sources[0].snippet}`
                : canOfferOfflineMode
                  ? `I couldn’t find a direct match in free public internet sources (Wikipedia, Open-Meteo, Dictionary, Wikinews, DuckDuckGo) for **"${trimmed}"**.\n\nFor open-ended writing, coding, and private chat anytime — even **offline** — open **Models** and download **Ultra Fast (~240 MB, lowest RAM)** or **Fast (Gemma 3 · 1B)** once.`
                  : `I couldn’t find a direct match in free public internet sources (Wikipedia, Open-Meteo, Dictionary, Wikinews, DuckDuckGo) for **"${trimmed}"**. Try asking a factual topic, word definition, math calculation, or city weather (e.g., "weather in Lahore").`;

          setChats((prev) =>
            sortChats(
              prev.map((chat) =>
                chat.id !== webChatId
                  ? chat
                  : {
                      ...chat,
                      updatedAt: Date.now(),
                      messages: chat.messages.map((m) =>
                        m.id === assistantMsgId
                          ? {
                              ...m,
                              content: finalText,
                              stopped,
                              error: undefined,
                              sources:
                                !stopped && result.ok && result.sources.length > 0
                                  ? result.sources
                                  : undefined,
                              searchStatus: stopped ? 'none' : result.status,
                            }
                          : m
                      ),
                    }
              )
            )
          );

          if (!stopped && (settings.autoSpeakReplies || voiceChatActiveRef.current) && tts.supported) {
            tts.speak(assistantMsgId, finalText, settings.language);
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Online lookup failed.';
          setChats((prev) =>
            prev.map((chat) =>
              chat.id !== webChatId
                ? chat
                : {
                    ...chat,
                    messages: chat.messages.map((m) =>
                      m.id === assistantMsgId ? { ...m, error: message } : m
                    ),
                  }
            )
          );
        } finally {
          if (searchAbortRef.current === controller) {
            searchAbortRef.current = null;
          }
          setStreamingMessageId(null);
          abortRef.current = false;
          isSendingRef.current = false;
        }
        return;
      }

      if (!webgpu?.supported) {
        setEngineError(
          'Offline mode without WebGPU only supports Calculator, Date/Time, Notes & Bookmarks. Connect to the internet to get free live web answers!'
        );
        return;
      }

      let activeModel = getModelById(settings.selectedModelId);
      if (!activeModel || !isModelCompatible(activeModel, webgpu)) {
        const auto = selectBestCompatibleModel(
          settings.selectedModelId,
          getLoadedModelId(),
          cachedModels,
          webgpu,
          isOnline
        );
        if (auto) {
          activeModel = auto;
          setSettings((prev) => ({ ...prev, selectedModelId: auto.id }));
        }
      }
      if (!activeModel) {
        setEngineError(
          hasAnyCachedModel
            ? 'Switch to one of your downloaded offline modes in Models.'
            : 'Offline and no local mode downloaded yet. Connect briefly to answer online for free or download Ultra Fast (~240 MB) once.'
        );
        openSettings('models');
        return;
      }

      if (trimmed && loadedModelId !== activeModel.id && !cachedModels[activeModel.id]) {
        if (activeModel.requiresShaderF16 && !webgpu.hasShaderF16) {
          setEngineError(
            `${activeModel.modeName} mode requires WebGPU shader-f16, which this GPU does not report. Switch to Normal or Fast mode.`
          );
          openSettings('models');
          return;
        }
        if (!isOnline) {
          setEngineError(
            `${activeModel.modeName} mode is not downloaded yet. Connect to the internet once to download it, or switch to an offline-ready mode.`
          );
          openSettings('models');
          return;
        }
        if (activeModel.largeDownload) {
          setPendingLargeDownload(activeModel);
          return;
        }
      }

      if (voice.isListening) {
        voice.stopListening();
      }
      tts.stop();
      setEngineError(null);
      setIsUserTyping(false);
      setInput('');
      setAttachments([]);

      const displayPrompt =
        trimmed || `Attached ${imgs.length} image${imgs.length === 1 ? '' : 's'} for local preview.`;

      let targetChatId = activeChatId;
      let baseHistory: ChatMessage[] = [];

      if (!targetChatId || !chats.some((c) => c.id === targetChatId)) {
        const fresh = createNewChat(settings.language);
        fresh.title = deriveChatTitle(displayPrompt);
        targetChatId = fresh.id;
        setChats((prev) => sortChats([fresh, ...prev]));
        setActiveChatId(fresh.id);
      } else {
        const existing = chats.find((c) => c.id === targetChatId);
        baseHistory = existing?.messages ?? [];
      }

      const userMessage: ChatMessage = {
        id: createId('msg'),
        role: 'user',
        content: trimmed,
        createdAt: Date.now(),
        language: settings.language,
        attachments: imgs.length > 0 ? imgs : undefined,
      };

      const assistantMsgId = createId('msg');
      const assistantPlaceholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        language: settings.language,
        modelId: activeModel.id,
      };

      if (!trimmed && imgs.length > 0) {
        assistantPlaceholder.content = buildHonestImageOnlyReply(settings.language);
        setChats((prev) =>
          sortChats(
            prev.map((chat) => {
              if (chat.id !== targetChatId) return chat;
              return {
                ...chat,
                title: chat.messages.length === 0 ? deriveChatTitle(displayPrompt) : chat.title,
                updatedAt: Date.now(),
                messages: [...chat.messages, userMessage, assistantPlaceholder],
              };
            })
          )
        );
        return;
      }

      const updatedHistory = [...baseHistory, userMessage].filter((m) => Boolean(m.content));

      setChats((prev) =>
        sortChats(
          prev.map((chat) => {
            if (chat.id !== targetChatId) return chat;
            const isFirst = chat.messages.length === 0;
            return {
              ...chat,
              title: isFirst ? deriveChatTitle(displayPrompt) : chat.title,
              language: settings.language,
              updatedAt: Date.now(),
              messages: [...chat.messages, userMessage, assistantPlaceholder],
            };
          })
        )
      );

      isSendingRef.current = true;
      try {
        await runAssistantGeneration(targetChatId, updatedHistory, assistantMsgId, imgs);
      } finally {
        isSendingRef.current = false;
      }
    },
    [
      activeChatId,
      attachments,
      cachedModels,
      chats,
      engineStatus,
      isOnline,
      loadedModelId,
      openSettings,
      runAssistantGeneration,
      settings.autoSpeakReplies,
      settings.language,
      settings.responseLanguage,
      settings.selectedModelId,
      tts,
      voice,
      webgpu,
    ]
  );

  sendPromptRef.current = (text: string) => sendPrompt(text);

  const handleToggleVoiceChat = useCallback(() => {
    if (voiceChatActive) {
      setVoiceChatActive(false);
      voice.stopListening();
      tts.stop();
    } else {
      setVoiceChatActive(true);
      tts.stop();
      voice.startListening();
    }
  }, [voiceChatActive, voice, tts]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (e.key === 'Escape') {
        if (shortcutsOpen) setShortcutsOpen(false);
        else if (workspaceOpen) setWorkspaceOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else if (sidebarOpen) setSidebarOpen(false);
        else if (voiceChatActive) {
          setVoiceChatActive(false);
          voice.stopListening();
          tts.stop();
        }
        return;
      }
      if (!mod) return;

      const k = e.key.toLowerCase();
      if (k === 'k') {
        e.preventDefault();
        handleNewChat();
      } else if (k === '/') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (e.shiftKey && k === 'n') {
        e.preventDefault();
        openWorkspace('notes');
      } else if (e.shiftKey && k === 'c') {
        e.preventDefault();
        openWorkspace('calculator');
      } else if (e.shiftKey && k === 'p') {
        e.preventDefault();
        openWorkspace('templates');
      } else if (e.shiftKey && k === 'b') {
        e.preventDefault();
        openSettings('appearance');
      } else if (e.shiftKey && e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextBackground();
      } else if (e.shiftKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevBackground();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    shortcutsOpen,
    workspaceOpen,
    settingsOpen,
    sidebarOpen,
    voiceChatActive,
    voice,
    tts,
    handleNewChat,
    openWorkspace,
    openSettings,
    handleNextBackground,
    handlePrevBackground,
  ]);

  const handleRegenerate = useCallback(
    (assistantMsgId: string) => {
      if (
        !activeChat ||
        isSendingRef.current ||
        engineStatus === 'generating' ||
        engineStatus === 'downloading'
      ) {
        return;
      }
      const idx = activeChat.messages.findIndex((m) => m.id === assistantMsgId);
      if (idx === -1) return;

      const historyBefore = activeChat.messages
        .slice(0, idx)
        .filter((m) => Boolean(m.content));
      const lastUser = [...historyBefore].reverse().find((m) => m.role === 'user');
      if (!lastUser) return;

      tts.stop();
      setChats((prev) =>
        prev.map((chat) =>
          chat.id !== activeChat.id
            ? chat
            : {
                ...chat,
                messages: chat.messages.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, content: '', error: undefined, stopped: false, createdAt: Date.now() }
                    : m
                ),
              }
        )
      );

      // Retry cleanly via Free Internet Mode if no local model is loaded/cached
      const liveEngine = getEngineState();
      const selectedMeta = getModelById(settings.selectedModelId);
      const selectedIsCached = Boolean(selectedMeta && cachedModels[selectedMeta.id]);
      if (isOnline && !liveEngine.isLoaded && (!webgpu?.supported || !selectedIsCached)) {
        const targetChatId = activeChat.id;
        isSendingRef.current = true;
        abortRef.current = false;
        const controller = new AbortController();
        searchAbortRef.current = controller;
        setStreamingMessageId(assistantMsgId);
        void (async () => {
          try {
            const result = await searchPublicWeb(lastUser.content, {
              isOnline: true,
              externalSignal: controller.signal,
              timeoutMs: 7000,
            });
            const stopped = abortRef.current || controller.signal.aborted;
            const finalText = stopped
              ? 'Stopped search before it finished.'
              : result.directAnswer
                ? result.directAnswer
                : result.ok && result.sources[0]
                  ? `**${result.sources[0].title}**\n\n${result.sources[0].snippet}`
                  : `Could not find a direct answer online for **"${lastUser.content}"**. Try rephrasing or downloading a local mode in **Models**.`;
            setChats((prev) =>
              prev.map((chat) =>
                chat.id !== targetChatId
                  ? chat
                  : {
                      ...chat,
                      updatedAt: Date.now(),
                      messages: chat.messages.map((m) =>
                        m.id === assistantMsgId
                          ? {
                              ...m,
                              content: finalText,
                              stopped,
                              error: undefined,
                              sources:
                                !stopped && result.ok && result.sources.length > 0
                                  ? result.sources
                                  : undefined,
                              searchStatus: stopped ? 'none' : result.status,
                            }
                          : m
                      ),
                    }
              )
            );
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Retry failed.';
            setChats((prev) =>
              prev.map((chat) =>
                chat.id !== targetChatId
                  ? chat
                  : {
                      ...chat,
                      messages: chat.messages.map((m) =>
                        m.id === assistantMsgId ? { ...m, error: msg } : m
                      ),
                    }
              )
            );
          } finally {
            if (searchAbortRef.current === controller) {
              searchAbortRef.current = null;
            }
            setStreamingMessageId(null);
            abortRef.current = false;
            isSendingRef.current = false;
          }
        })();
        return;
      }

      if (!settings.selectedModelId) {
        setEngineError('Please select a local mode before regenerating.');
        openSettings('models');
        return;
      }

      isSendingRef.current = true;
      void runAssistantGeneration(activeChat.id, historyBefore, assistantMsgId).finally(() => {
        isSendingRef.current = false;
      });
    },
    [
      activeChat,
      cachedModels,
      engineStatus,
      isOnline,
      openSettings,
      runAssistantGeneration,
      settings.selectedModelId,
      tts,
      webgpu?.supported,
    ]
  );

  const handleSpeak = useCallback(
    (msgId: string, content: string) => {
      tts.speak(msgId, content, settings.language);
    },
    [settings.language, tts]
  );

  const orbState: OrbVisualState =
    engineStatus === 'error' || engineStatus === 'unsupported'
      ? 'error'
      : engineStatus === 'downloading'
        ? 'downloading'
        : engineStatus === 'generating'
          ? 'generating'
          : voice.isListening
            ? 'listening'
            : tts.isSpeaking
              ? 'speaking'
              : 'idle';

  const streamingMsg = streamingMessageId
    ? activeChat?.messages.find((m) => m.id === streamingMessageId)
    : undefined;
  const isActivelyAnswering =
    engineStatus === 'generating' && Boolean(streamingMsg?.content);
  const isActivelyThinking =
    (engineStatus === 'generating' && !isActivelyAnswering) ||
    engineStatus === 'downloading';

  const akState: AKCompanionState = isActivelyAnswering
    ? 'answering'
    : isActivelyThinking
      ? 'thinking'
      : isUserTyping || voice.isListening
        ? 'typing'
        : 'idle';

  const hasMessages = Boolean(activeChat && activeChat.messages.length > 0);
  const progressPercent = Math.round(progress.progress * 100);

  return (
    <>
      <div className="no-print relative flex h-dvh w-full overflow-hidden text-[#F4F7FF]">
        <SplashScreen />

        {/* 16-world dual-canvas animated 3D glass background with 1.5s crossfade */}
        <FuturisticBackground
          scene={activeBg}
          animationMode={
            settings.performanceProfile === 'balanced' || settings.performanceProfile === 'performance'
              ? settings.animationMode
              : perfConfig.effectiveAnimationMode
          }
          batterySaver={perfConfig.batterySaverActive}
          particleScale={perfConfig.particleScale}
          maxDpr={perfConfig.maxDpr}
          targetFps={perfConfig.targetFps}
        />

        {/* First step on open: Home Screen Install prompt (before AuthScreen & chat) */}
        {!isInstalled && !installPromptDismissed && (
          <InstallFirstPrompt onContinue={() => setInstallPromptDismissed(true)} />
        )}

        {/* Premium glassmorphism Guest + Google authentication screen */}
        {(isInstalled || installPromptDismissed) && !authSession && (
          <AuthScreen
            isOnline={isOnline}
            onAuthenticated={handleAuthenticated}
            existingGuestAvailable={chats.length > 0}
          />
        )}

        {/* Modern collapsible glass sidebar */}
        <Sidebar
          open={sidebarOpen}
          collapsed={settings.sidebarCollapsed}
          onClose={() => setSidebarOpen(false)}
          onToggleCollapse={() =>
            handleUpdateSettings({ sidebarCollapsed: !settings.sidebarCollapsed })
          }
          chats={chats}
          activeChatId={activeChatId}
          language={settings.language}
          selectedModelId={settings.selectedModelId}
          isModelLoaded={isSelectedModelLoaded}
          isOnline={isOnline}
          cachedCount={cachedCount}
          bookmarkCount={bookmarks.length}
          noteCount={notes.length}
          onNewChat={handleNewChat}
          onSelectChat={(id) => {
            tts.stop();
            setActiveChatId(id);
          }}
          onDeleteChat={handleDeleteChat}
          onRenameChat={handleRenameChat}
          onSetChatFolder={handleSetChatFolder}
          onTogglePinChat={handleTogglePinChat}
          onClearAllChats={() => setShowClearConfirm(true)}
          onLanguageChange={(lang: LanguageMode) => handleUpdateSettings({ language: lang })}
          onOpenSettings={openSettings}
          onOpenWorkspace={openWorkspace}
          authSession={authSession}
          onSwitchAccount={handleSwitchAccount}
          onSignOut={handleSignOut}
        />

        {/* Main stage */}
        <div className="relative z-10 flex-1 flex flex-col min-w-0 h-full">
          {/* Clean single-row glass top header */}
          <header className="h-14 pt-safe px-2.5 sm:px-4 shrink-0 flex items-center justify-between gap-2 glass-panel border-t-0 border-x-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-200 hover:bg-white/[0.08]"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => openSettings('models')}
                className="min-h-[42px] px-2 flex items-center gap-2 rounded-2xl hover:bg-white/[0.07] transition-colors min-w-0"
              >
                <AIOrb size="xs" state={orbState} className="lg:hidden" />
                <span
                  className="text-[15px] font-bold tracking-tight gradient-text whitespace-nowrap"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Asher AI Bot
                </span>
                <span className="hidden sm:inline text-xs text-slate-400 truncate max-w-[160px]">
                  · {selectedModel ? `${selectedModel.modeName} Mode` : 'Local WebLLM'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
              <div className="hidden xl:flex items-center gap-0.5 mr-1 px-1.5 py-1 rounded-xl bg-black/25 border border-white/[0.08]">
                <button
                  type="button"
                  onClick={handlePrevBackground}
                  title="Previous background"
                  aria-label="Previous background"
                  className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.1]"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateSettings({ backgroundPaused: !settings.backgroundPaused })}
                  title={settings.backgroundPaused ? 'Resume backgrounds' : 'Pause backgrounds'}
                  aria-label={settings.backgroundPaused ? 'Resume backgrounds' : 'Pause backgrounds'}
                  className="h-7 w-7 flex items-center justify-center rounded-lg text-cyan-200 hover:bg-white/[0.1]"
                >
                  {settings.backgroundPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleNextBackground}
                  title="Next background"
                  aria-label="Next background"
                  className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.1]"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRandomBackground}
                  title="Random background"
                  aria-label="Random background"
                  className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.1]"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="hidden sm:block">
                <PWAInstallButton compact label="Install App" showFallback />
              </div>
              <div className="sm:hidden">
                <PWAInstallButton iconOnly showFallback />
              </div>

              <button
                type="button"
                onClick={() => openWorkspace('notes')}
                aria-label="Offline workspace"
                title="Offline Workspace (Notes, Calc, Prompts, Export)"
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-200 hover:text-[var(--theme-accent)] hover:bg-white/[0.08] transition-colors"
              >
                <Layers className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                aria-label="Keyboard shortcuts"
                title="Keyboard Shortcuts (Ctrl+/)"
                className="hidden md:flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl text-slate-200 hover:text-white hover:bg-white/[0.08] transition-colors"
              >
                <Keyboard className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => openSettings('appearance')}
                aria-label="Studio and settings"
                title="Studio & Settings"
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-200 hover:text-white hover:bg-white/[0.08] transition-colors"
              >
                <SlidersHorizontal className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleNewChat}
                aria-label={pack.newChat}
                title={pack.newChat}
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-200 hover:text-white hover:bg-white/[0.08] transition-colors"
              >
                <SquarePen className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Offline notice */}
          {!isOnline && (
            <div className="px-4 py-1.5 bg-amber-500/15 border-b border-amber-400/25 backdrop-blur-md flex items-center justify-center gap-2 text-xs text-amber-100">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>Offline — cached local models, notes, bookmarks &amp; calculator remain ready.</span>
            </div>
          )}

          {/* Active download bar */}
          {engineStatus === 'downloading' && hasMessages && (
            <div className="px-4 py-2.5 glass-panel border-x-0 border-t-0">
              <div className="max-w-3xl mx-auto">
                <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                  <span className="text-slate-100 font-medium flex items-center gap-2 truncate">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--theme-accent)] shrink-0" />
                    <span className="truncate">{progress.text || 'Loading local model…'}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[var(--theme-accent)] font-semibold shrink-0">
                    {progressPercent}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden shimmer-bar">
                  <div
                    className="h-full rounded-full origin-left transition-transform duration-200"
                    style={{
                      transform: `scaleX(${Math.max(0.04, progress.progress)})`,
                      background: 'linear-gradient(90deg, var(--theme-accent), var(--theme-secondary))',
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Inline engine notice */}
          {engineError && hasMessages && (
            <div className="px-4 py-2.5 bg-rose-500/15 border-b border-rose-400/25 backdrop-blur-md">
              <div className="max-w-3xl mx-auto flex items-start gap-2.5 text-xs text-rose-100">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-300 mt-0.5" />
                <span className="flex-1 leading-relaxed">{engineError}</span>
                <button
                  type="button"
                  onClick={() => openSettings('models')}
                  className="underline font-semibold text-white whitespace-nowrap shrink-0"
                >
                  Open Modes
                </button>
              </div>
            </div>
          )}

          {/* Main scrollable viewport */}
          <main className="flex-1 overflow-y-auto px-4 sm:px-6">
            {!hasMessages ? (
              <div className="min-h-full max-w-4xl mx-auto flex flex-col items-center justify-center py-6 sm:py-9 pb-28 md:pb-10">
                {checkingWebGPU ? (
                  <div className="flex flex-col items-center gap-6 text-center">
                    <AIOrb size="lg" state="downloading" />
                    <div className="space-y-1.5">
                      <div
                        className="text-xl font-bold gradient-text"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Asher AI Bot
                      </div>
                      <p className="text-sm text-slate-300 flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-[var(--theme-accent)]" />
                        Scanning WebGPU hardware…
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="w-full space-y-6">
                    {/* Hero Orb & Branding */}
                    <div className="text-center flex flex-col items-center gap-3.5">
                      <AIOrb size="xl" state={orbState} />
                      <div className="space-y-2 max-w-xl">
                        <div className="text-xs font-medium text-[var(--theme-accent)] tracking-wide">
                          Zero API Keys · Zero Cloud · 100% Browser Local
                        </div>
                        <h1
                          dir={pack.dir}
                          className="text-3xl sm:text-4xl font-bold tracking-tight gradient-text [text-wrap:balance] leading-tight"
                          style={{
                            fontFamily:
                              pack.dir === 'rtl' ? 'var(--font-urdu)' : 'var(--font-display)',
                          }}
                        >
                          {pack.welcomeTitle}
                        </h1>
                        <p
                          dir={pack.dir}
                          className="text-sm sm:text-[15px] text-slate-300/90 max-w-md mx-auto leading-relaxed"
                        >
                          {pack.welcomeSubtitle}
                        </p>
                      </div>

                      {/* Sleek compact 3D Background Universe control strip */}
                      <div className="inline-flex flex-wrap items-center justify-center gap-1 px-2 py-1.5 rounded-2xl glass-card text-[11px] text-slate-200">
                        <span className="px-2 font-medium text-slate-300 truncate max-w-[140px]">
                          {activeBg.name}
                        </span>
                        <span className="text-slate-600">·</span>
                        <button
                          type="button"
                          onClick={handlePrevBackground}
                          aria-label="Previous background"
                          className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-white/[0.1]"
                        >
                          <SkipBack className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateSettings({ backgroundPaused: !settings.backgroundPaused })
                          }
                          aria-label={settings.backgroundPaused ? 'Play rotation' : 'Pause rotation'}
                          className="h-7 w-7 flex items-center justify-center rounded-lg text-[var(--theme-accent)] hover:bg-white/[0.1]"
                        >
                          {settings.backgroundPaused ? (
                            <Play className="w-3.5 h-3.5" />
                          ) : (
                            <Pause className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleNextBackground}
                          aria-label="Next background"
                          className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-white/[0.1]"
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleRandomBackground}
                          aria-label="Random background"
                          className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-white/[0.1]"
                        >
                          <Shuffle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openSettings('appearance')}
                          className="h-7 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-[var(--theme-accent)] font-medium whitespace-nowrap"
                        >
                          16 Worlds
                        </button>
                      </div>
                    </div>

                    {/* Offline WebGPU notice if unsupported (still allows Notes, Calc, Prompts, Bookmarks!) */}
                    {webgpu && !webgpu.supported && (
                      <WebGPUNotice
                        check={webgpu}
                        onRetry={() => void runWebGPUCheck()}
                        retrying={checkingWebGPU}
                      />
                    )}

                    {/* Four Verified Local WebLLM Modes */}
                    {webgpu?.supported && (
                      <div className="glass-card rounded-3xl p-4 sm:p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2
                                className="text-sm font-bold text-white"
                                style={{ fontFamily: 'var(--font-display)' }}
                              >
                                Local WebLLM Modes (No API Key)
                              </h2>
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                  isOnline ? 'text-emerald-300' : 'text-amber-300'
                                }`}
                              >
                                {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                                <span>{isOnline ? 'Online' : 'Offline'}</span>
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Download any mode once with internet · runs free &amp; offline afterward · {cachedCount}/4 ready.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openSettings('models')}
                            className="min-h-[38px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-[11px] font-medium text-slate-200 whitespace-nowrap shrink-0"
                          >
                            Manage Storage
                          </button>
                        </div>

                        {engineError && (
                          <div className="flex items-start gap-2 rounded-2xl bg-rose-500/12 border border-rose-400/25 px-3.5 py-2.5 text-xs text-rose-100">
                            <AlertCircle className="w-4 h-4 shrink-0 text-rose-300 mt-0.5" />
                            <span className="leading-relaxed">{engineError}</span>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {SUPPORTED_MODELS.map((mode) => {
                            const isSelected = settings.selectedModelId === mode.id;
                            const isLoaded = loadedModelId === mode.id;
                            const isCached = Boolean(cachedModels[mode.id]);
                            const isThisDownloading =
                              engineStatus === 'downloading' && downloadingModelId === mode.id;
                            const missingF16 = Boolean(
                              mode.requiresShaderF16 && webgpu.supported && !webgpu.hasShaderF16
                            );
                            const blockedOffline = !isOnline && !isCached && !isLoaded;
                            const isBusy =
                              engineStatus === 'downloading' || engineStatus === 'generating';
                            const measured = modelMetrics[mode.id];

                            return (
                              <div
                                key={mode.id}
                                onClick={() => handleUpdateSettings({ selectedModelId: mode.id })}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleUpdateSettings({ selectedModelId: mode.id });
                                  }
                                }}
                                className={`rounded-2xl p-4 border transition-all cursor-pointer flex flex-col gap-3 ${
                                  isSelected
                                    ? 'bg-[rgba(var(--theme-primary-rgb),0.14)] border-[rgba(var(--theme-accent-rgb),0.5)]'
                                    : 'bg-white/[0.03] border-white/[0.08] hover:border-white/[0.18]'
                                }`}
                              >
                                <div className="flex items-start gap-3 min-w-0">
                                  <div className="p-2 rounded-xl bg-[rgba(var(--theme-primary-rgb),0.16)] border border-[rgba(var(--theme-accent-rgb),0.26)] text-[var(--theme-accent)] shrink-0 mt-0.5">
                                    <ModeIcon modeId={mode.modeId} className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                      <span className="text-sm font-bold text-white">{mode.modeName}</span>
                                      <span className="text-[11px] text-slate-300">· {mode.name}</span>
                                    </div>
                                    <div className="text-[11px] text-[var(--theme-accent)]/90 font-medium mt-0.5">
                                      {mode.speedPriority}
                                    </div>
                                  </div>
                                </div>

                                <div className="space-y-1 text-[11px] text-slate-400 leading-relaxed">
                                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono tabular-nums text-slate-300">
                                    <span>{mode.approxDownloadLabel}</span>
                                    <span>·</span>
                                    <span>~{mode.vramMB} MB VRAM</span>
                                    {measured?.tokensPerSecond && (
                                      <>
                                        <span>·</span>
                                        <span className="text-emerald-300">{measured.tokensPerSecond} tok/s</span>
                                      </>
                                    )}
                                  </div>
                                  <p className="line-clamp-2">{mode.qualityTradeoff}</p>
                                </div>

                                {isThisDownloading ? (
                                  <div className="space-y-1.5 mt-auto">
                                    <div className="flex items-center justify-between text-[11px] gap-2">
                                      <span className="text-slate-200 flex items-center gap-1.5 truncate">
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--theme-accent)] shrink-0" />
                                        <span className="truncate">{progress.text || 'Downloading…'}</span>
                                      </span>
                                      <span className="font-mono tabular-nums text-[var(--theme-accent)] font-semibold shrink-0">
                                        {progressPercent}%
                                      </span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden shimmer-bar">
                                      <div
                                        className="h-full rounded-full origin-left transition-transform duration-200"
                                        style={{
                                          transform: `scaleX(${Math.max(0.04, progress.progress)})`,
                                          background: 'linear-gradient(90deg, var(--theme-accent), var(--theme-secondary))',
                                        }}
                                      />
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-between gap-2 pt-1 mt-auto border-t border-white/[0.06]">
                                    <span
                                      className={`text-[11px] font-medium truncate ${
                                        isLoaded
                                          ? 'text-emerald-300'
                                          : isCached
                                            ? 'text-[var(--theme-accent)]'
                                            : missingF16
                                              ? 'text-rose-300'
                                              : blockedOffline
                                                ? 'text-amber-300'
                                                : 'text-slate-400'
                                      }`}
                                    >
                                      {isLoaded
                                        ? 'Active on GPU'
                                        : isCached
                                          ? 'Ready offline'
                                          : missingF16
                                            ? 'Needs shader-f16'
                                            : blockedOffline
                                              ? 'Needs internet'
                                              : isSelected
                                                ? 'Selected · Not cached'
                                                : 'Not downloaded'}
                                    </span>

                                    <button
                                      type="button"
                                      disabled={isBusy || blockedOffline || missingF16 || isLoaded}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleUpdateSettings({ selectedModelId: mode.id });
                                        handleRequestLoadModel(mode);
                                      }}
                                      className={`min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap disabled:opacity-45 transition-all shrink-0 ${
                                        isLoaded
                                          ? 'bg-emerald-400/18 text-emerald-200 border border-emerald-400/35'
                                          : 'btn-neon'
                                      }`}
                                    >
                                      {isLoaded ? (
                                        <>
                                          <Check className="w-3.5 h-3.5" />
                                          <span>Active</span>
                                        </>
                                      ) : missingF16 ? (
                                        <span>Unsupported</span>
                                      ) : blockedOffline ? (
                                        <>
                                          <WifiOff className="w-3.5 h-3.5" />
                                          <span>Offline</span>
                                        </>
                                      ) : (
                                        <>
                                          <Download className="w-3.5 h-3.5" />
                                          <span>{isCached ? 'Load' : 'Download'}</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Offline Tools Quick Launch Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {(
                        [
                          { tab: 'notes' as WorkspaceTab, label: 'Notes & Folders', meta: `${notes.length} saved` },
                          { tab: 'bookmarks' as WorkspaceTab, label: 'Bookmarks', meta: `${bookmarks.length} saved` },
                          { tab: 'templates' as WorkspaceTab, label: 'Prompt Library', meta: `${allTemplates.length} templates` },
                          { tab: 'calculator' as WorkspaceTab, label: 'Calculator', meta: 'Works offline' },
                        ]
                      ).map((tool) => (
                        <button
                          key={tool.tab}
                          type="button"
                          onClick={() => openWorkspace(tool.tab)}
                          className="glass-card glass-card-interactive p-3.5 rounded-2xl text-left"
                        >
                          <div className="text-xs font-semibold text-white truncate">{tool.label}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">{tool.meta}</div>
                        </button>
                      ))}
                    </div>

                    {/* Quick-start prompt cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {pack.suggestions.map((item) => (
                        <button
                          key={item.title}
                          type="button"
                          dir={pack.dir}
                          onClick={() => void sendPrompt(item.prompt)}
                          className={`glass-card glass-card-interactive min-h-[72px] p-4 rounded-2xl flex flex-col justify-center ${
                            pack.dir === 'rtl' ? 'text-right' : 'text-left'
                          }`}
                        >
                          <span className="text-sm font-semibold text-white">{item.title}</span>
                          <span className="mt-1 text-xs text-slate-400 line-clamp-1">{item.prompt}</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex justify-center pt-1 sm:hidden">
                      <div className="w-full max-w-xs">
                        <PWAInstallButton />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="max-w-3xl mx-auto py-6 pb-36 md:pb-12 space-y-6">
                {activeChat?.messages.map((msg) => (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    language={settings.language}
                    isStreaming={msg.id === streamingMessageId}
                    isSpeaking={tts.speakingMessageId === msg.id}
                    isBookmarked={bookmarkedMsgIds.has(msg.id)}
                    ttsSupported={tts.supported}
                    canRegenerate={
                      msg.role === 'assistant' &&
                      engineStatus !== 'generating' &&
                      engineStatus !== 'downloading'
                    }
                    onSpeak={handleSpeak}
                    onRegenerate={handleRegenerate}
                    onToggleBookmark={handleToggleBookmark}
                  />
                ))}
                <div ref={messagesEndRef} className="h-3" />
              </div>
            )}
          </main>

          {/* Permanent interactive 3D glass robot companion "AK" with Voice Conversation */}
          <AKCompanion
            state={akState}
            muted={settings.akMuted}
            ttsRate={settings.ttsRate}
            voiceChatActive={voiceChatActive}
            voiceSupported={voice.supported}
            onToggleMute={() => handleUpdateSettings({ akMuted: !settings.akMuted })}
            onToggleVoiceChat={handleToggleVoiceChat}
          />

          {/* Floating frosted-glass composer */}
          <Composer
            value={input}
            onChange={handleInputChange}
            onSend={() => void sendPrompt(input)}
            onStop={handleStopGeneration}
            isGenerating={engineStatus === 'generating'}
            isDownloading={engineStatus === 'downloading'}
            disabled={false}
            language={settings.language}
            attachments={attachments}
            onAddAttachments={(files) =>
              setAttachments((prev) => [...prev, ...files].slice(0, 4))
            }
            onRemoveAttachment={(id) =>
              setAttachments((prev) => prev.filter((a) => a.id !== id))
            }
            voiceSupported={voice.supported}
            isListening={voice.isListening}
            interimText={voice.interimText}
            voiceError={voice.error}
            onToggleVoice={voice.toggleListening}
            onClearVoiceError={voice.clearError}
          />

          {/* Thumb-friendly Mobile Bottom Navigation Bar */}
          <nav
            aria-label="Mobile navigation"
            className="md:hidden shrink-0 grid grid-cols-4 h-14 pb-safe glass-panel-strong border-b-0 border-x-0"
          >
            <button
              type="button"
              onClick={() => {
                setWorkspaceOpen(false);
                setSettingsOpen(false);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                !workspaceOpen && !settingsOpen ? 'text-[var(--theme-accent)]' : 'text-slate-400'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Chat</span>
            </button>
            <button
              type="button"
              onClick={() => openWorkspace('notes')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                workspaceOpen ? 'text-[var(--theme-accent)]' : 'text-slate-400'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Workspace</span>
            </button>
            <button
              type="button"
              onClick={() => openSettings('appearance')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                settingsOpen && settingsTab === 'appearance' ? 'text-[var(--theme-accent)]' : 'text-slate-400'
              }`}
            >
              <Palette className="w-4 h-4" />
              <span>Studio</span>
            </button>
            <button
              type="button"
              onClick={() => openSettings('models')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                settingsOpen && settingsTab === 'models' ? 'text-[var(--theme-accent)]' : 'text-slate-400'
              }`}
            >
              <HardDrive className="w-4 h-4" />
              <span>Models</span>
            </button>
          </nav>
        </div>

        {/* Control Center & Studio */}
        <SettingsModal
          open={settingsOpen}
          activeTab={settingsTab}
          onTabChange={setSettingsTab}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onPrevBackground={handlePrevBackground}
          onNextBackground={handleNextBackground}
          onRandomBackground={handleRandomBackground}
          loadedModelId={loadedModelId}
          downloadingModelId={downloadingModelId}
          cachedModels={cachedModels}
          modelMetrics={modelMetrics}
          engineStatus={engineStatus}
          progress={progress}
          webgpu={webgpu}
          isOnline={isOnline}
          storageInfo={storageInfo}
          storagePersisted={storagePersisted}
          onRequestPersistStorage={() => void handleRequestPersistStorage()}
          onRefreshStorage={() => void refreshStorage()}
          onRequestLoadModel={handleRequestLoadModel}
          onDeleteModelCache={(id) => void handleDeleteModelCache(id)}
          onClearAllChats={() => setShowClearConfirm(true)}
          voiceSupported={voice.supported}
          ttsSupported={tts.supported}
          authSession={authSession}
          onSwitchAccount={handleSwitchAccount}
          onSignOut={handleSignOut}
          deviceCaps={deviceCaps}
          perfConfig={perfConfig}
        />

        {/* Offline Workspace Modal */}
        <WorkspaceModal
          open={workspaceOpen}
          activeTab={workspaceTab}
          onTabChange={setWorkspaceTab}
          onClose={() => setWorkspaceOpen(false)}
          notes={notes}
          noteFolders={noteFolders}
          onSaveNotes={handleSaveNotes}
          onAddNoteFolder={handleAddNoteFolder}
          bookmarks={bookmarks}
          onRemoveBookmark={handleRemoveBookmark}
          onJumpToChat={(chatId) => setActiveChatId(chatId)}
          templates={allTemplates}
          onSaveCustomTemplates={handleSaveCustomTemplates}
          onUsePrompt={(promptText) => setInput(promptText)}
          calcHistory={calcHistory}
          onSaveCalcHistory={handleSaveCalcHistory}
          activeChat={activeChat}
        />

        {/* Keyboard shortcuts guide */}
        <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

        {/* Large model download confirmation */}
        {pendingLargeDownload && (
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/78 backdrop-blur-md p-4"
            onClick={() => setPendingLargeDownload(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl glass-panel-strong p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-2xl bg-[rgba(var(--theme-primary-rgb),0.16)] border border-[rgba(var(--theme-accent-rgb),0.3)] text-[var(--theme-accent)] shrink-0">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    className="text-base font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Download {pendingLargeDownload.modeName} Mode?
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {pendingLargeDownload.name} · {pendingLargeDownload.paramsLabel}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-3.5 space-y-1.5 text-xs text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Approx. download</span>
                  <span className="font-mono tabular-nums text-white font-semibold">
                    {pendingLargeDownload.approxDownloadLabel}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">GPU memory (VRAM)</span>
                  <span className="font-mono tabular-nums text-white">
                    ~{pendingLargeDownload.vramMB} MB
                  </span>
                </div>
                {storageInfo.supported && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Free browser storage</span>
                    <span className="font-mono tabular-nums text-white">
                      {formatBytes(storageInfo.availableBytes)}
                    </span>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                One-time download over internet — zero API keys. Once cached, it runs offline. For a smaller download, try <strong className="text-white">Ultra</strong> (~230 MB).
              </p>

              {storageInfo.supported &&
                storageInfo.availableBytes > 0 &&
                storageInfo.availableBytes <
                  pendingLargeDownload.downloadSizeMB * 1024 * 1024 * 1.4 && (
                  <div className="flex items-start gap-2 rounded-xl bg-amber-500/12 border border-amber-400/25 px-3 py-2 text-[11px] text-amber-100">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-300 mt-0.5" />
                    <span>Available browser storage is getting tight.</span>
                  </div>
                )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingLargeDownload(null)}
                  className="min-h-[42px] px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-sm font-medium text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = pendingLargeDownload;
                    setPendingLargeDownload(null);
                    handleUpdateSettings({ selectedModelId: target.id });
                    void handleLoadModel(target.id);
                  }}
                  className="min-h-[42px] px-4 rounded-xl btn-neon text-sm font-semibold"
                >
                  Download {pendingLargeDownload.approxDownloadLabel}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Clear chat history confirmation */}
        {showClearConfirm && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/72 backdrop-blur-md p-4"
            onClick={() => setShowClearConfirm(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl glass-panel-strong p-6"
            >
              <h3 className="text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                Clear all local chats?
              </h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Removes saved conversations from this browser. Downloaded models, notes, and bookmarks stay safe.
              </p>
              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="min-h-[42px] px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-sm font-medium text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClearAll}
                  className="min-h-[42px] px-4 rounded-xl bg-rose-500 hover:bg-rose-400 text-sm font-semibold text-white"
                >
                  Clear history
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Native Print / Save-as-PDF layout (no window.open needed, full Urdu RTL support) */}
      {activeChat && (
        <div className="print-only">
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>{activeChat.title}</h1>
          <div style={{ fontSize: 12, color: '#475569', marginBottom: 20, borderBottom: '1px solid #cbd5e1', paddingBottom: 10 }}>
            Exported from Asher AI Bot · {new Date().toLocaleString()} · Folder: {activeChat.folder || 'General'}
          </div>
          {activeChat.messages.map((m) => (
            <div
              key={m.id}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '12px 14px',
                marginBottom: 12,
                background: m.role === 'user' ? '#eff6ff' : '#f8fafc',
                pageBreakInside: 'avoid',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                {m.role === 'user' ? 'You' : 'Asher AI Bot'} · {new Date(m.createdAt).toLocaleString()}
              </div>
              <div style={{ fontSize: 14, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                {m.content || (m.error ? `Error: ${m.error}` : 'No response')}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
