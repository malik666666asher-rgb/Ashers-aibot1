/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Loader2,
  Menu,
  SlidersHorizontal,
  SquarePen,
  WifiOff,
  AlertCircle,
} from 'lucide-react';
import type {
  AppSettings,
  ChatMessage,
  ChatSession,
  EngineProgress,
  EngineStatus,
  LanguageMode,
  WebGPUCheckResult,
} from './types/chat';
import { SUPPORTED_MODELS, getModelById } from './config/models';
import { LANGUAGE_PACKS } from './config/languages';
import {
  clearAllStoredChats,
  createId,
  createNewChat,
  deriveChatTitle,
  loadActiveChatId,
  loadChats,
  loadSettings,
  saveActiveChatId,
  saveChats,
  saveSettings,
} from './services/storage';
import { checkWebGPUCompatibility } from './services/webgpu';
import {
  getCachedModelsMap,
  getLoadedModelId,
  loadLocalModel,
  removeModelFromCache,
  stopLocalGeneration,
  streamLocalReply,
} from './services/webllm';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { Logo } from './components/Logo';
import { Sidebar } from './components/Sidebar';
import { MessageBubble } from './components/MessageBubble';
import { Composer } from './components/Composer';
import { ModelSheet } from './components/ModelSheet';
import { WebGPUNotice } from './components/WebGPUNotice';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SplashScreen } from './components/SplashScreen';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [chats, setChats] = useState<ChatSession[]>(() => {
    const stored = loadChats();
    return stored.length > 0 ? stored : [];
  });
  const [activeChatId, setActiveChatId] = useState<string | null>(() => {
    const stored = loadChats();
    const savedId = loadActiveChatId();
    if (savedId && stored.some((c) => c.id === savedId)) return savedId;
    return stored[0]?.id ?? null;
  });

  const [input, setInput] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modelSheetOpen, setModelSheetOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const [webgpu, setWebgpu] = useState<WebGPUCheckResult | null>(null);
  const [checkingWebGPU, setCheckingWebGPU] = useState(true);
  const [engineStatus, setEngineStatus] = useState<EngineStatus>('checking');
  const [loadedModelId, setLoadedModelId] = useState<string | null>(() =>
    getLoadedModelId()
  );
  const [cachedModels, setCachedModels] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState<EngineProgress>({
    progress: 0,
    text: '',
  });
  const [engineError, setEngineError] = useState<string | null>(null);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(
    null
  );

  const abortRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const isOnline = useOnlineStatus();

  const pack = LANGUAGE_PACKS[settings.language];
  const selectedModel = useMemo(
    () => getModelById(settings.selectedModelId),
    [settings.selectedModelId]
  );

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) ?? null,
    [chats, activeChatId]
  );

  const isSelectedModelLoaded = loadedModelId === settings.selectedModelId;
  const isSelectedModelCached = Boolean(cachedModels[settings.selectedModelId]);

  // Persist chats & settings to localStorage
  useEffect(() => {
    saveChats(chats);
  }, [chats]);

  useEffect(() => {
    saveActiveChatId(activeChatId);
  }, [activeChatId]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Auto-scroll smoothly as tokens stream
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
  }, [activeChat?.messages.length, streamingMessageId, activeChat?.messages[activeChat.messages.length - 1]?.content]);

  const refreshCachedModels = useCallback(async () => {
    const map = await getCachedModelsMap(SUPPORTED_MODELS.map((m) => m.id));
    setCachedModels(map);
  }, []);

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

  const handleLoadModel = useCallback(
    async (modelId: string): Promise<boolean> => {
      if (!webgpu?.supported) {
        setEngineError(
          webgpu?.message || 'WebGPU is required to run local models.'
        );
        return false;
      }

      setEngineError(null);
      setEngineStatus('downloading');
      setProgress({ progress: 0.02, text: 'Preparing WebLLM runtime...' });

      try {
        await loadLocalModel(modelId, (p) => {
          setProgress(p);
        });
        setLoadedModelId(modelId);
        setEngineStatus('ready');
        setProgress({ progress: 1, text: 'Ready on device.' });
        void refreshCachedModels();
        return true;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Failed to load the local AI model.';
        setEngineError(msg);
        setEngineStatus('error');
        return false;
      }
    },
    [webgpu, refreshCachedModels]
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

  const handleUpdateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleNewChat = useCallback(() => {
    const fresh = createNewChat(settings.language);
    setChats((prev) => [fresh, ...prev.filter((c) => c.messages.length > 0)]);
    setActiveChatId(fresh.id);
    setInput('');
  }, [settings.language]);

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

  const handleConfirmClearAll = useCallback(() => {
    clearAllStoredChats();
    setChats([]);
    setActiveChatId(null);
    setShowClearConfirm(false);
  }, []);

  const handleStopGeneration = useCallback(() => {
    abortRef.current = true;
    void stopLocalGeneration();
  }, []);

  const sendPrompt = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || engineStatus === 'generating' || engineStatus === 'downloading') {
        return;
      }

      if (!webgpu?.supported) {
        setEngineError(
          webgpu?.message || 'WebGPU is not supported in this browser.'
        );
        return;
      }

      setEngineError(null);
      setInput('');

      // Ensure an active chat session exists
      let targetChatId = activeChatId;
      let baseHistory: ChatMessage[] = [];

      if (!targetChatId || !chats.some((c) => c.id === targetChatId)) {
        const fresh = createNewChat(settings.language);
        fresh.title = deriveChatTitle(trimmed);
        targetChatId = fresh.id;
        setChats((prev) => [fresh, ...prev]);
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
      };

      const assistantMsgId = createId('msg');
      const assistantPlaceholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        language: settings.language,
        modelId: settings.selectedModelId,
      };

      const updatedHistory = [...baseHistory, userMessage];

      setChats((prev) =>
        prev
          .map((chat) => {
            if (chat.id !== targetChatId) return chat;
            const isFirst = chat.messages.length === 0;
            return {
              ...chat,
              title: isFirst ? deriveChatTitle(trimmed) : chat.title,
              language: settings.language,
              updatedAt: Date.now(),
              messages: [...chat.messages, userMessage, assistantPlaceholder],
            };
          })
          .sort((a, b) => b.updatedAt - a.updatedAt)
      );

      // Load the selected local model first if it isn't ready yet
      if (loadedModelId !== settings.selectedModelId) {
        const ok = await handleLoadModel(settings.selectedModelId);
        if (!ok) {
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
                              'Could not load the local AI model. Check the error banner above or pick a smaller model in Models.',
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

      try {
        const { text, stopped } = await streamLocalReply({
          messages: updatedHistory,
          language: settings.language,
          temperature: settings.temperature,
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

        setChats((prev) =>
          prev.map((chat) =>
            chat.id !== targetChatId
              ? chat
              : {
                  ...chat,
                  updatedAt: Date.now(),
                  messages: chat.messages.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content: text, stopped }
                      : m
                  ),
                }
          )
        );
        setEngineStatus('ready');
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Generation failed.';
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
      activeChatId,
      chats,
      engineStatus,
      handleLoadModel,
      loadedModelId,
      settings.language,
      settings.selectedModelId,
      settings.temperature,
      webgpu,
    ]
  );

  const handleLanguageChange = useCallback((lang: LanguageMode) => {
    setSettings((prev) => ({ ...prev, language: lang }));
  }, []);

  const hasMessages = Boolean(activeChat && activeChat.messages.length > 0);
  const progressPercent = Math.round(progress.progress * 100);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#0B0D10] text-[#F3F4F6]">
      <SplashScreen />
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        chats={chats}
        activeChatId={activeChatId}
        language={settings.language}
        selectedModelId={settings.selectedModelId}
        isModelLoaded={isSelectedModelLoaded}
        onNewChat={handleNewChat}
        onSelectChat={setActiveChatId}
        onDeleteChat={handleDeleteChat}
        onClearAllChats={() => setShowClearConfirm(true)}
        onLanguageChange={handleLanguageChange}
        onOpenModels={() => setModelSheetOpen(true)}
      />

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Compact mobile-first top bar */}
        <header className="h-14 pt-safe px-2 sm:px-4 shrink-0 flex items-center justify-between gap-2 border-b border-white/[0.06] bg-[#0B0D10]/90 backdrop-blur-md">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open chat history"
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.06]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setModelSheetOpen(true)}
              className="min-h-[40px] px-2.5 flex items-center gap-2 rounded-xl hover:bg-white/[0.06] transition-colors min-w-0"
            >
              <Logo size={24} className="lg:hidden" />
              <span
                className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Asher AI Bot
              </span>
              <span className="hidden sm:inline text-xs text-zinc-400 truncate max-w-[170px]">
                · {selectedModel.name}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact showFallback={false} />
            </div>
            <button
              type="button"
              onClick={() => setModelSheetOpen(true)}
              aria-label="Models and settings"
              title="Models and settings"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              <SlidersHorizontal className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNewChat}
              aria-label={pack.newChat}
              title={pack.newChat}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              <SquarePen className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Subtle offline banner */}
        {!isOnline && (
          <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-center gap-2 text-xs text-amber-200">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>
              Offline mode — cached chats and downloaded models still work locally.
            </span>
          </div>
        )}

        {/* Inline model download bar when loading during active chat */}
        {engineStatus === 'downloading' && hasMessages && (
          <div className="px-4 py-2.5 bg-[#10141A] border-b border-white/[0.06]">
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-zinc-200 font-medium flex items-center gap-2 truncate pr-3">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10A37F] shrink-0" />
                  <span className="truncate">{progress.text || 'Loading local model...'}</span>
                </span>
                <span className="font-mono tabular-nums text-[#34D399] shrink-0">
                  {progressPercent}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full bg-[#10A37F] origin-left transition-transform duration-200"
                  style={{ transform: `scaleX(${Math.max(0.03, progress.progress)})` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Engine error bar */}
        {engineError && hasMessages && (
          <div className="px-4 py-2.5 bg-red-500/10 border-b border-red-500/20">
            <div className="max-w-3xl mx-auto flex items-start gap-2.5 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <span className="flex-1 leading-relaxed">{engineError}</span>
              <button
                type="button"
                onClick={() => setModelSheetOpen(true)}
                className="underline font-medium text-white whitespace-nowrap shrink-0"
              >
                Switch model
              </button>
            </div>
          </div>
        )}

        {/* Scrollable chat feed / welcome screen */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6">
          {!hasMessages ? (
            <div className="min-h-full max-w-2xl mx-auto flex flex-col items-center justify-center py-8 sm:py-12">
              {checkingWebGPU ? (
                <div className="flex flex-col items-center gap-3 text-center">
                  <Logo size={48} />
                  <p className="text-sm text-zinc-400 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#10A37F]" />
                    Checking WebGPU on your device...
                  </p>
                </div>
              ) : webgpu && !webgpu.supported ? (
                <WebGPUNotice
                  check={webgpu}
                  onRetry={() => void runWebGPUCheck()}
                  retrying={checkingWebGPU}
                />
              ) : (
                <div className="w-full space-y-7">
                  {/* Brand welcome anchor */}
                  <div className="text-center space-y-3">
                    <div className="flex justify-center">
                      <Logo size={52} />
                    </div>
                    <p
                      className="text-sm font-semibold text-[#34D399] tracking-tight"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Asher AI Bot
                    </p>
                    <h1
                      dir={pack.dir}
                      className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]"
                      style={{ fontFamily: pack.dir === 'rtl' ? 'var(--font-urdu)' : 'var(--font-display)' }}
                    >
                      {pack.welcomeTitle}
                    </h1>
                    <p
                      dir={pack.dir}
                      className="text-sm sm:text-[15px] text-zinc-400 max-w-md mx-auto leading-relaxed"
                    >
                      {pack.welcomeSubtitle}
                    </p>
                  </div>

                  {/* Local model readiness / download card */}
                  <div className="rounded-2xl bg-[#13161B] border border-white/[0.08] p-4 sm:p-5">
                    {engineStatus === 'downloading' ? (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-medium text-white flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-[#10A37F] shrink-0" />
                            Loading {selectedModel.name}
                          </span>
                          <span className="text-sm font-mono tabular-nums font-medium text-[#34D399]">
                            {progressPercent}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                          <div
                            className="h-full bg-[#10A37F] origin-left transition-transform duration-200"
                            style={{ transform: `scaleX(${Math.max(0.03, progress.progress)})` }}
                          />
                        </div>
                        <p className="text-xs text-zinc-400 leading-relaxed break-words">
                          {progress.text || 'Downloading model weights directly to browser cache...'}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-sm font-semibold text-white">
                              {selectedModel.name}
                            </span>
                            <span className="text-xs text-zinc-400">
                              · {isSelectedModelLoaded ? 'Ready on device' : isSelectedModelCached ? 'Saved offline' : selectedModel.approxDownloadLabel}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                            {isSelectedModelLoaded
                              ? 'Inference runs locally on your GPU with zero API keys.'
                              : 'First load downloads once and caches in your browser for offline use.'}
                          </p>
                          {engineError && (
                            <p className="mt-2 text-xs text-red-300 leading-relaxed">
                              {engineError}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setModelSheetOpen(true)}
                            className="min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-xs font-medium text-zinc-200 transition-colors whitespace-nowrap"
                          >
                            Models
                          </button>
                          {!isSelectedModelLoaded && (
                            <button
                              type="button"
                              onClick={() => void handleLoadModel(settings.selectedModelId)}
                              className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl bg-[#10A37F] hover:bg-[#14B88F] text-[#051410] text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              <Download className="w-4 h-4" />
                              <span>{isSelectedModelCached ? 'Load Model' : 'Download & Load'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Starter prompt cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {pack.suggestions.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        dir={pack.dir}
                        onClick={() => void sendPrompt(item.prompt)}
                        className={`min-h-[68px] p-4 rounded-2xl bg-[#12151B] hover:bg-[#181C24] border border-white/[0.07] hover:border-white/[0.14] transition-colors flex flex-col justify-center ${
                          pack.dir === 'rtl' ? 'text-right' : 'text-left'
                        }`}
                      >
                        <span className="text-sm font-medium text-zinc-100">
                          {item.title}
                        </span>
                        <span className="mt-1 text-xs text-zinc-400 line-clamp-1">
                          {item.prompt}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Mobile / Android home screen install action */}
                  <div className="flex justify-center pt-1 sm:hidden">
                    <div className="w-full max-w-xs">
                      <PWAInstallButton />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-3xl mx-auto py-6 space-y-6">
              {activeChat?.messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  language={settings.language}
                  isStreaming={msg.id === streamingMessageId}
                />
              ))}
              <div ref={messagesEndRef} className="h-2" />
            </div>
          )}
        </main>

        {/* Bottom thumb-zone composer */}
        <Composer
          value={input}
          onChange={setInput}
          onSend={() => void sendPrompt(input)}
          onStop={handleStopGeneration}
          isGenerating={engineStatus === 'generating'}
          isDownloading={engineStatus === 'downloading'}
          disabled={checkingWebGPU || Boolean(webgpu && !webgpu.supported)}
          language={settings.language}
        />
      </div>

      {/* Model & Settings bottom sheet / modal */}
      <ModelSheet
        open={modelSheetOpen}
        onClose={() => setModelSheetOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        loadedModelId={loadedModelId}
        cachedModels={cachedModels}
        engineStatus={engineStatus}
        progress={progress}
        webgpu={webgpu}
        onLoadModel={(id) => void handleLoadModel(id)}
        onDeleteModelCache={(id) => void handleDeleteModelCache(id)}
      />

      {/* Clear chat history confirmation dialog (no window.confirm) */}
      {showClearConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowClearConfirm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#13161B] border border-white/[0.1] p-5 shadow-2xl"
          >
            <h3 className="text-base font-semibold text-white">
              Clear all local chats?
            </h3>
            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
              This removes all saved conversations from this browser. Downloaded AI models stay cached.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="min-h-[42px] px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-sm font-medium text-zinc-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="min-h-[42px] px-4 rounded-xl bg-red-500/90 hover:bg-red-500 text-sm font-semibold text-white transition-colors"
              >
                Clear history
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
