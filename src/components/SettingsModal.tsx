import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Check,
  Cpu,
  Download,
  Gauge,
  Globe,
  HardDrive,
  Loader2,
  LogOut,
  Palette,
  Pause,
  Play,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  UserRound,
  Volume2,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import type {
  AnimationMode,
  AppSettings,
  BackgroundMode,
  EngineProgress,
  EngineStatus,
  FontSizeMode,
  GenerationMetrics,
  GlassIntensity,
  LanguageMode,
  ModelModeId,
  ModelOption,
  PersonalityPresetId,
  ResponseLanguagePreference,
  StorageEstimateInfo,
  WebGPUCheckResult,
} from '../types/chat';
import { BACKGROUND_SCENES, getBackgroundById } from '../config/backgrounds';
import { SUPPORTED_MODELS } from '../config/models';
import { LANGUAGE_LIST, RESPONSE_LANGUAGE_OPTIONS } from '../config/languages';
import { PERSONALITY_PRESETS } from '../config/prompts';
import { THEME_LIST } from '../config/themes';
import type { AuthSession } from '../services/auth';
import {
  PERFORMANCE_PROFILES,
  type DetectedDeviceCapabilities,
  type ResolvedPerformanceConfig,
} from '../services/deviceProfile';
import { isIndexedDBSupported } from '../services/idb';
import { formatBytes } from '../services/storage';
import { PWAInstallButton } from './PWAInstallButton';

export type SettingsTab = 'appearance' | 'models' | 'voice' | 'about';

interface SettingsModalProps {
  open: boolean;
  activeTab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onPrevBackground: () => void;
  onNextBackground: () => void;
  onRandomBackground: () => void;
  loadedModelId: string | null;
  downloadingModelId: string | null;
  cachedModels: Record<string, boolean>;
  modelMetrics: Record<string, GenerationMetrics>;
  engineStatus: EngineStatus;
  progress: EngineProgress;
  webgpu: WebGPUCheckResult | null;
  isOnline: boolean;
  storageInfo: StorageEstimateInfo;
  storagePersisted: boolean;
  onRequestPersistStorage: () => void;
  onRefreshStorage: () => void;
  onRequestLoadModel: (model: ModelOption) => void;
  onDeleteModelCache: (modelId: string) => void;
  onClearAllChats: () => void;
  voiceSupported: boolean;
  ttsSupported: boolean;
  authSession: AuthSession | null;
  onSwitchAccount: () => void;
  onSignOut: () => void;
  deviceCaps: DetectedDeviceCapabilities;
  perfConfig: ResolvedPerformanceConfig;
  onReplayIntro: () => void;
}

const TABS: { id: SettingsTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'models', label: 'Models', icon: HardDrive },
  { id: 'appearance', label: 'Studio', icon: Palette },
  { id: 'voice', label: 'AI & Voice', icon: Volume2 },
  { id: 'about', label: 'Monitor', icon: Cpu },
];

export function ModeIcon({
  modeId,
  className = 'w-4 h-4',
}: {
  modeId: ModelModeId;
  className?: string;
}) {
  if (modeId === 'ultra-fast') return <Zap className={className} />;
  if (modeId === 'ultra') return <Rocket className={className} />;
  if (modeId === 'fast') return <Gauge className={className} />;
  return <Cpu className={className} />;
}

interface BatteryInfo {
  level: number;
  charging: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  activeTab,
  onTabChange,
  onClose,
  settings,
  onUpdateSettings,
  onPrevBackground,
  onNextBackground,
  onRandomBackground,
  loadedModelId,
  downloadingModelId,
  cachedModels,
  modelMetrics,
  engineStatus,
  progress,
  webgpu,
  isOnline,
  storageInfo,
  storagePersisted,
  onRequestPersistStorage,
  onRefreshStorage,
  onRequestLoadModel,
  onDeleteModelCache,
  onClearAllChats,
  voiceSupported,
  ttsSupported,
  authSession,
  onSwitchAccount,
  onSignOut,
  deviceCaps,
  perfConfig,
  onReplayIntro,
}) => {
  const [confirmDeleteModel, setConfirmDeleteModel] = useState<ModelOption | null>(null);
  const [battery, setBattery] = useState<BatteryInfo | null>(null);

  useEffect(() => {
    if (!open || activeTab !== 'about') return;
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
      }>;
    };
    if (typeof nav.getBattery !== 'function') return;
    let active = true;
    nav.getBattery()
      .then((b) => {
        if (active) setBattery({ level: Math.round(b.level * 100), charging: b.charging });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [open, activeTab]);

  if (!open) return null;

  const isBusy = engineStatus === 'downloading' || engineStatus === 'generating';
  const pct = Math.round(progress.progress * 100);
  const cachedCount = SUPPORTED_MODELS.filter((m) => cachedModels[m.id]).length;
  const activeBg = getBackgroundById(settings.backgroundId);
  const navMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const cpuCores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/72 backdrop-blur-md sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Asher AI Bot Control Center"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl glass-panel-strong overflow-hidden"
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-11 h-1.5 rounded-full bg-white/[0.18]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <div>
            <h2
              className="text-base sm:text-lg font-bold gradient-text"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Control Center &amp; Studio
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Zero API keys · Local WebLLM models, 16 glass worlds, personality &amp; monitor
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close control center"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-4 sm:px-5 pt-3.5 pb-2 border-b border-white/[0.07]">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-black/35 border border-white/[0.07]">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`min-h-[40px] px-2 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-white border border-[rgba(var(--theme-accent-rgb),0.38)]'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Signed-in Account / Guest Profile Bar (always accessible for logout & switching) */}
        {authSession && (
          <div className="mx-4 sm:mx-5 mt-3 rounded-2xl px-3.5 py-2.5 bg-white/[0.04] border border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {authSession.mode === 'google' && authSession.picture ? (
                <img
                  src={authSession.picture}
                  alt={authSession.name}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full border border-white/20 object-cover shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-[rgba(var(--theme-primary-rgb),0.18)] border border-[rgba(var(--theme-accent-rgb),0.3)] flex items-center justify-center text-[var(--theme-accent)] shrink-0">
                  <UserRound className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {authSession.mode === 'google' ? authSession.name : 'Guest Mode'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {authSession.mode === 'google'
                    ? `${authSession.email || 'Google profile'} · Local chats only`
                    : 'No account needed · Saved locally on device'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSwitchAccount();
                }}
                className="min-h-[32px] px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-[11px] font-medium text-slate-200 whitespace-nowrap"
              >
                {authSession.mode === 'google' ? 'Switch account' : 'Sign in'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSignOut();
                }}
                className="min-h-[32px] px-2.5 inline-flex items-center gap-1 rounded-lg bg-rose-500/12 hover:bg-rose-500/22 border border-rose-400/25 text-[11px] font-medium text-rose-200 whitespace-nowrap"
              >
                <LogOut className="w-3 h-3" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 pb-safe">
          {activeTab === 'models' && (
            <>
              <div
                className={`rounded-2xl p-3.5 border flex items-start gap-3 ${
                  isOnline
                    ? 'bg-emerald-500/[0.08] border-emerald-400/25'
                    : 'bg-amber-500/[0.1] border-amber-400/30'
                }`}
              >
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    isOnline
                      ? 'bg-emerald-400/15 text-emerald-300'
                      : 'bg-amber-400/15 text-amber-300'
                  }`}
                >
                  {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="text-xs font-semibold text-white">
                    {isOnline
                      ? 'Online — ready to download local WebLLM modes'
                      : 'Offline — cached models & workspace remain ready'}
                  </div>
                  <p className="text-[11px] text-slate-300/90 leading-relaxed">
                    Asher AI Bot uses <strong>zero API keys and zero cloud AI</strong>. Download any mode below once with internet; after that, AI chatting runs privately and offline directly on your GPU.
                  </p>
                </div>
              </div>

              {/* Storage card */}
              <div className="glass-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <HardDrive className="w-4 h-4 text-[var(--theme-accent)]" />
                    <span>Browser Model Storage</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {storageInfo.supported && (
                      <button
                        type="button"
                        disabled={storagePersisted}
                        onClick={onRequestPersistStorage}
                        className={`inline-flex items-center gap-1 px-2.5 min-h-[30px] rounded-lg text-[11px] font-medium transition-colors ${
                          storagePersisted
                            ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/25'
                            : 'bg-white/[0.06] hover:bg-white/[0.12] text-slate-200'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        <span>{storagePersisted ? 'Protected' : 'Keep offline'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onRefreshStorage}
                      aria-label="Refresh storage estimate"
                      className="inline-flex items-center gap-1 px-2.5 min-h-[30px] rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[11px] text-slate-200 transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {storageInfo.supported ? (
                  <>
                    <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-transform duration-300 origin-left"
                        style={{
                          transform: `scaleX(${Math.max(0.02, storageInfo.percentUsed / 100)})`,
                          background:
                            'linear-gradient(90deg, var(--theme-accent), var(--theme-secondary))',
                        }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 font-mono tabular-nums">
                      <span>Used: {formatBytes(storageInfo.usageBytes)}</span>
                      <span>Free: {formatBytes(storageInfo.availableBytes)}</span>
                      <span>{cachedCount} / 4 cached offline</span>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-400">
                    Storage estimate unavailable in this browser · {cachedCount} of 4 modes verified cached.
                  </p>
                )}
              </div>

              {/* Four real modes */}
              <div className="space-y-3">
                {SUPPORTED_MODELS.map((model) => {
                  const isSelected = settings.selectedModelId === model.id;
                  const isLoaded = loadedModelId === model.id;
                  const isCached = Boolean(cachedModels[model.id]);
                  const isThisDownloading =
                    engineStatus === 'downloading' && downloadingModelId === model.id;
                  const missingF16 = Boolean(
                    model.requiresShaderF16 && webgpu?.supported && !webgpu.hasShaderF16
                  );
                  const blockedOffline = !isOnline && !isCached && !isLoaded;
                  const lowStorageWarning =
                    !isCached &&
                    storageInfo.supported &&
                    storageInfo.availableBytes > 0 &&
                    storageInfo.availableBytes < model.downloadSizeMB * 1024 * 1024 * 1.1;
                  const measured = modelMetrics[model.id];

                  return (
                    <div
                      key={model.id}
                      className={`rounded-2xl p-4 border transition-all space-y-3 ${
                        isSelected
                          ? 'bg-[rgba(var(--theme-primary-rgb),0.12)] border-[rgba(var(--theme-accent-rgb),0.48)]'
                          : 'bg-white/[0.03] border-white/[0.08] hover:border-white/[0.16]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ selectedModelId: model.id })}
                          className="flex-1 text-left min-w-0 flex items-start gap-3"
                        >
                          <div className="p-2.5 rounded-xl bg-[rgba(var(--theme-primary-rgb),0.16)] border border-[rgba(var(--theme-accent-rgb),0.26)] text-[var(--theme-accent)] shrink-0 mt-0.5">
                            <ModeIcon modeId={model.modeId} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="text-sm font-bold text-white">
                                {model.modeName} Mode
                              </span>
                              <span className="text-xs text-slate-300">· {model.name}</span>
                              {isSelected && (
                                <span className="text-[11px] text-[var(--theme-accent)] font-semibold">
                                  · Selected
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                              {model.id}
                            </div>
                            <p className="mt-1.5 text-xs text-slate-300/90 leading-relaxed">
                              {model.qualityTradeoff}
                            </p>
                            <p className="mt-1 text-[11px] text-cyan-200/80 leading-relaxed">
                              Multilingual: {model.multilingualNote}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-2 shrink-0 pl-11 sm:pl-0">
                          {isCached && !isBusy && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteModel(model)}
                              aria-label={`Delete cached ${model.modeName} mode`}
                              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/[0.05] text-slate-400 hover:text-rose-300 hover:bg-rose-500/18 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={
                              isBusy ||
                              !webgpu?.supported ||
                              blockedOffline ||
                              missingF16 ||
                              isLoaded
                            }
                            onClick={() => {
                              onUpdateSettings({ selectedModelId: model.id });
                              onRequestLoadModel(model);
                            }}
                            className={`min-h-[40px] px-3.5 inline-flex items-center gap-1.5 rounded-xl text-xs font-semibold whitespace-nowrap disabled:opacity-45 transition-all ${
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
                            ) : isThisDownloading ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>{pct}%</span>
                              </>
                            ) : missingF16 ? (
                              <span>No f16 GPU</span>
                            ) : blockedOffline ? (
                              <>
                                <WifiOff className="w-3.5 h-3.5" />
                                <span>Offline</span>
                              </>
                            ) : (
                              <>
                                <Download className="w-3.5 h-3.5" />
                                <span>
                                  {isCached ? 'Switch & Load' : `Download ${model.approxDownloadLabel}`}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/[0.06] text-[11px]">
                        <div>
                          <div className="text-slate-500">Speed priority</div>
                          <div className="text-slate-200 font-medium">{model.speedLabel}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Memory / VRAM</div>
                          <div className="text-slate-200 font-mono tabular-nums">~{model.vramMB} MB</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Download size</div>
                          <div className="text-slate-200 font-mono tabular-nums">{model.approxDownloadLabel}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Inference tuning</div>
                          <div className="text-slate-200 font-mono tabular-nums">
                            {model.inference.maxTokens} tok · {model.inference.contextMessages} msg
                          </div>
                        </div>
                      </div>

                      {isThisDownloading && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-[11px] gap-2">
                            <span className="text-slate-200 flex items-center gap-1.5 truncate">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--theme-accent)] shrink-0" />
                              <span className="truncate">{progress.text || 'Downloading…'}</span>
                            </span>
                            <span className="font-mono tabular-nums text-[var(--theme-accent)] font-semibold shrink-0">
                              {pct}%
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden shimmer-bar">
                            <div
                              className="h-full origin-left transition-transform duration-200 rounded-full"
                              style={{
                                transform: `scaleX(${Math.max(0.04, progress.progress)})`,
                                background: 'linear-gradient(90deg, var(--theme-accent), var(--theme-secondary))',
                              }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className={isLoaded ? 'text-emerald-300 font-medium' : isCached ? 'text-[var(--theme-accent)] font-medium' : 'text-slate-400'}>
                            {isLoaded ? 'Loaded & ready on GPU' : isCached ? 'Verified cached · Ready offline' : 'Not downloaded yet'}
                          </span>
                          {lowStorageWarning && (
                            <span className="inline-flex items-center gap-1 text-amber-300">
                              <AlertTriangle className="w-3 h-3" />
                              Low free storage
                            </span>
                          )}
                        </div>
                        {measured && (
                          <span className="font-mono tabular-nums text-slate-300">
                            Measured: {measured.tokensPerSecond ? `${measured.tokensPerSecond} tok/s` : `${(measured.durationMs / 1000).toFixed(1)}s`}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'appearance' && (
            <>
              {/* Theme & Background Studio */}
              <section className="glass-card rounded-2xl p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      3D Glass Background Studio (16 Worlds)
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Now showing: <span className="text-slate-200 font-medium">{activeBg.name}</span> · Smooth 1.5s crossfade · Never reloads AI model
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={onPrevBackground}
                      title="Previous background"
                      aria-label="Previous background"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-slate-200"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ backgroundPaused: !settings.backgroundPaused })}
                      title={settings.backgroundPaused ? 'Resume auto-rotation' : 'Pause auto-rotation'}
                      aria-label={settings.backgroundPaused ? 'Resume background rotation' : 'Pause background rotation'}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-[rgba(var(--theme-primary-rgb),0.2)] hover:bg-[rgba(var(--theme-primary-rgb),0.3)] text-white"
                    >
                      {settings.backgroundPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={onNextBackground}
                      title="Next background"
                      aria-label="Next background"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-slate-200"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onRandomBackground}
                      title="Random background"
                      aria-label="Random background"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-slate-200"
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Mode switcher */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/35 border border-white/[0.07]">
                  {(
                    [
                      { id: 'auto', label: 'Auto (Cycle)' },
                      { id: 'manual', label: 'Manual' },
                      { id: 'static', label: 'Static (Off)' },
                    ] as { id: BackgroundMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          backgroundMode: m.id,
                          animationMode: m.id === 'static' ? 'off' : settings.animationMode === 'off' ? 'full' : settings.animationMode,
                        })
                      }
                      className={`min-h-[36px] px-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                        settings.backgroundMode === m.id
                          ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-white border border-[rgba(var(--theme-accent-rgb),0.38)]'
                          : 'text-slate-400 hover:text-white border border-transparent'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {settings.backgroundMode === 'auto' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="bg-interval" className="text-slate-300">
                        Rotation interval
                      </label>
                      <span className="font-mono tabular-nums text-[var(--theme-accent)]">
                        Every {settings.backgroundIntervalSec}s
                      </span>
                    </div>
                    <input
                      id="bg-interval"
                      type="range"
                      min="5"
                      max="60"
                      step="5"
                      value={settings.backgroundIntervalSec}
                      onChange={(e) =>
                        onUpdateSettings({ backgroundIntervalSec: Number(e.target.value) })
                      }
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                )}

                {/* 16 visual scene gallery */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-[250px] overflow-y-auto pr-0.5">
                  {BACKGROUND_SCENES.map((bg) => {
                    const active = settings.backgroundId === bg.id;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => onUpdateSettings({ backgroundId: bg.id })}
                        className={`group rounded-xl overflow-hidden border text-left transition-all ${
                          active
                            ? 'border-[var(--theme-accent)] ring-1 ring-[var(--theme-accent)]/50'
                            : 'border-white/[0.1] hover:border-white/[0.25]'
                        }`}
                      >
                        <div
                          className="h-12 w-full relative"
                          style={{ background: bg.previewGradient }}
                        >
                          {active && (
                            <span className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-black/70 text-cyan-200 flex items-center justify-center">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <div className="p-2 bg-black/45">
                          <div className="text-[11px] font-semibold text-white truncate">
                            {bg.name}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Conversation Accent Theme */}
              <section>
                <h3 className="text-xs font-semibold text-slate-300 mb-2">
                  Interface Accent Theme
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {THEME_LIST.map((t) => {
                    const active = settings.themeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onUpdateSettings({ themeId: t.id })}
                        className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                          active
                            ? 'bg-[rgba(var(--theme-primary-rgb),0.14)] border-[rgba(var(--theme-accent-rgb),0.55)]'
                            : 'bg-white/[0.03] border-white/[0.08] hover:border-white/[0.18]'
                        }`}
                      >
                        <span
                          className="h-9 w-9 rounded-xl shrink-0 border border-white/20"
                          style={{ background: t.swatchGradient }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                            <span className="truncate">{t.name}</span>
                            {active && <Check className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{t.description}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 5 Performance Profiles (independent of AI models) */}
              <section className="glass-card rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <BatteryCharging className="w-4 h-4 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-bold text-white">Performance Mode</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Controls visuals, animations &amp; resource usage. Works without downloading any AI model and never changes your models.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[rgba(var(--theme-primary-rgb),0.18)] border border-[rgba(var(--theme-accent-rgb),0.35)] text-cyan-100 whitespace-nowrap">
                    {perfConfig.effectiveLabel}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PERFORMANCE_PROFILES.map((profile) => {
                    const active = settings.performanceProfile === profile.id;
                    return (
                      <button
                        key={profile.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            performanceProfile: profile.id,
                            batterySaver: profile.id === 'eco-saver',
                          })
                        }
                        className={`p-3 rounded-xl border text-left transition-all ${
                          active
                            ? 'bg-[rgba(var(--theme-primary-rgb),0.18)] border-[rgba(var(--theme-accent-rgb),0.55)]'
                            : 'bg-white/[0.03] border-white/[0.08] hover:border-white/[0.18]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white tracking-wide">
                            {profile.name}
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />}
                        </div>
                        <p className="text-[10.5px] text-slate-400 leading-relaxed mt-1">
                          {profile.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Replay 10-second Cinematic Intro */}
              <section className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white">Cinematic Intro (10s)</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Replay the futuristic ASHER AI BOT opening showcase anytime.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplayIntro();
                  }}
                  className="min-h-[38px] px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-[rgba(var(--theme-primary-rgb),0.18)] hover:bg-[rgba(var(--theme-primary-rgb),0.3)] border border-[rgba(var(--theme-accent-rgb),0.4)] text-xs font-semibold text-cyan-50 whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Replay Intro</span>
                </button>
              </section>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <section>
                  <h3 className="text-xs font-semibold text-slate-300 mb-2">Animations</h3>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/35 border border-white/[0.07]">
                    {(['full', 'reduced', 'off'] as AnimationMode[]).map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onUpdateSettings({ animationMode: id })}
                        className={`min-h-[34px] rounded-lg text-[11px] font-medium capitalize ${
                          settings.animationMode === id
                            ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {id}
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-semibold text-slate-300 mb-2">Glass Style</h3>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/35 border border-white/[0.07]">
                    {(['frosted', 'standard', 'saver'] as GlassIntensity[]).map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onUpdateSettings({ glassIntensity: id })}
                        className={`min-h-[34px] rounded-lg text-[11px] font-medium capitalize ${
                          settings.glassIntensity === id
                            ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {id}
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-semibold text-slate-300 mb-2">Text Size</h3>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/35 border border-white/[0.07]">
                    {(['compact', 'normal', 'large'] as FontSizeMode[]).map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onUpdateSettings({ fontSize: id })}
                        className={`min-h-[34px] rounded-lg text-[11px] font-medium capitalize ${
                          settings.fontSize === id
                            ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {id}
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </>
          )}

          {activeTab === 'voice' && (
            <>
              {/* AI Personality & Custom System Instructions */}
              <section className="glass-card rounded-2xl p-4 space-y-3">
                <div>
                  <h3 className="text-xs font-bold text-white">AI Personality Preset</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Shapes how your local WebLLM assistant answers while preserving language matching.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PERSONALITY_PRESETS.map((p) => {
                    const active = settings.personalityId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onUpdateSettings({ personalityId: p.id as PersonalityPresetId })}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          active
                            ? 'bg-[rgba(var(--theme-primary-rgb),0.18)] border-[rgba(var(--theme-accent-rgb),0.5)]'
                            : 'bg-white/[0.03] border-white/[0.08] hover:border-white/[0.18]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-white truncate">{p.name}</div>
                        <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">
                          {p.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div>
                  <label htmlFor="custom-sys-inst" className="text-[11px] text-slate-300 font-medium block mb-1">
                    Custom System Instructions (Optional)
                  </label>
                  <textarea
                    id="custom-sys-inst"
                    rows={3}
                    value={settings.customSystemInstructions}
                    onChange={(e) =>
                      onUpdateSettings({ customSystemInstructions: e.target.value.slice(0, 600) })
                    }
                    placeholder="e.g. Always keep answers under 5 bullet points. Use friendly tone."
                    className="w-full p-3 rounded-xl bg-black/40 border border-white/[0.12] text-xs text-white placeholder:text-slate-500 resize-none focus:outline-none focus:border-[var(--theme-accent)]/60"
                  />
                </div>
              </section>

              <section className="glass-card rounded-2xl p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <Globe className="w-4 h-4 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold text-white">
                      Preferred Response Language (Multilingual)
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      Auto-match automatically mirrors your language, informal Roman Urdu, or mixed-language (code-switching) style. You can switch languages mid-chat anytime without restarting.
                    </p>
                  </div>
                </div>
                <select
                  aria-label="Preferred response language"
                  value={settings.responseLanguage}
                  onChange={(e) =>
                    onUpdateSettings({
                      responseLanguage: e.target.value as ResponseLanguagePreference,
                    })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-black/45 border border-white/[0.14] text-xs text-white focus:outline-none focus:border-[var(--theme-accent)]/60"
                >
                  {RESPONSE_LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-slate-900 text-white">
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-amber-200/85 leading-relaxed">
                  Note: Multilingual quality depends on your downloaded local WebLLM model. Normal (Llama 3.2 · 1B) and Fast (Gemma 3 · 1B) handle multilingual &amp; mixed chats best; Ultra / Ultra Fast are primarily suited for short English prompts. No external translation APIs are used.
                </p>
              </section>

              <section>
                <h3 className="text-xs font-semibold text-slate-300 mb-2">Interface Language</h3>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-black/35 border border-white/[0.07]">
                  {LANGUAGE_LIST.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => onUpdateSettings({ language: lang.code as LanguageMode })}
                      className={`min-h-[40px] px-2 rounded-xl text-xs font-medium whitespace-nowrap ${
                        settings.language === lang.code
                          ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-white border border-[rgba(var(--theme-accent-rgb),0.38)]'
                          : 'text-slate-400 hover:text-white border border-transparent'
                      }`}
                    >
                      {lang.nativeLabel}
                    </button>
                  ))}
                </div>
              </section>

              <section className="glass-card rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="temp-slider" className="text-xs font-semibold text-white">
                    Base Creativity (Temperature)
                  </label>
                  <span className="text-xs font-mono tabular-nums text-[var(--theme-accent)]">
                    {settings.temperature.toFixed(1)}
                  </span>
                </div>
                <input
                  id="temp-slider"
                  type="range"
                  min="0.1"
                  max="1.2"
                  step="0.1"
                  value={settings.temperature}
                  onChange={(e) => onUpdateSettings({ temperature: parseFloat(e.target.value) })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </section>

              <section className="glass-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label htmlFor="tts-slider" className="text-xs font-semibold text-white">
                    Text-to-Speech Speed
                  </label>
                  <span className="text-xs font-mono tabular-nums text-[var(--theme-accent)]">
                    {settings.ttsRate.toFixed(1)}×
                  </span>
                </div>
                <input
                  id="tts-slider"
                  type="range"
                  min="0.7"
                  max="1.5"
                  step="0.1"
                  value={settings.ttsRate}
                  onChange={(e) => onUpdateSettings({ ttsRate: parseFloat(e.target.value) })}
                  className="w-full accent-violet-400 cursor-pointer"
                />
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
                  <div>
                    <div className="text-xs font-semibold text-white">Auto-Speak AI Replies</div>
                    <div className="text-[11px] text-slate-400">Read finished answers aloud automatically</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.autoSpeakReplies}
                    disabled={!ttsSupported}
                    onClick={() => onUpdateSettings({ autoSpeakReplies: !settings.autoSpeakReplies })}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold border disabled:opacity-40 ${
                      settings.autoSpeakReplies
                        ? 'bg-emerald-500/20 border-emerald-400/35 text-emerald-200'
                        : 'bg-white/[0.06] border-white/[0.12] text-slate-300'
                    }`}
                  >
                    {settings.autoSpeakReplies ? 'On' : 'Off'}
                  </button>
                </div>
                <div className="pt-1 space-y-1 text-xs text-slate-400">
                  <div>
                    SpeechRecognition:{' '}
                    <span className={voiceSupported ? 'text-emerald-300' : 'text-amber-300'}>
                      {voiceSupported ? 'Supported in browser' : 'Unsupported in this browser'}
                    </span>
                  </div>
                  <div>
                    SpeechSynthesis:{' '}
                    <span className={ttsSupported ? 'text-emerald-300' : 'text-amber-300'}>
                      {ttsSupported ? 'Supported in browser' : 'Unsupported in this browser'}
                    </span>
                  </div>
                </div>
              </section>

              <section className="glass-card rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-white">AK Companion Voice</div>
                  <p className="text-[11px] text-slate-400">Speak greeting when you tap AK.</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!settings.akMuted}
                  onClick={() => onUpdateSettings({ akMuted: !settings.akMuted })}
                  className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold border whitespace-nowrap ${
                    !settings.akMuted
                      ? 'bg-emerald-500/18 border-emerald-400/35 text-emerald-200'
                      : 'bg-white/[0.06] border-white/[0.12] text-slate-300'
                  }`}
                >
                  {settings.akMuted ? 'Muted' : 'Sound On'}
                </button>
              </section>

              <section className="pt-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onClearAllChats();
                  }}
                  className="w-full min-h-[44px] px-4 flex items-center justify-center gap-2 rounded-xl bg-rose-500/12 hover:bg-rose-500/22 border border-rose-400/25 text-xs font-semibold text-rose-200 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear all local chat history</span>
                </button>
              </section>
            </>
          )}

          {activeTab === 'about' && (
            <div className="space-y-4">
              {/* Live Device Performance Monitor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="glass-card rounded-2xl p-4 space-y-1.5">
                  <div className="text-[11px] text-slate-400">WebGPU Status</div>
                  <div className={`text-sm font-bold ${webgpu?.supported ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {webgpu ? (webgpu.supported ? 'Ready & Compatible' : 'Unavailable') : 'Checking…'}
                  </div>
                  <div className="text-[11px] text-slate-400 break-words">
                    {webgpu?.adapterInfo || webgpu?.message || '—'}
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-4 space-y-1.5">
                  <div className="text-[11px] text-slate-400">Local Model Engine</div>
                  <div className="text-sm font-bold text-white truncate">
                    {loadedModelId
                      ? SUPPORTED_MODELS.find((m) => m.id === loadedModelId)?.modeName + ' Mode Loaded'
                      : 'No model loaded'}
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {cachedCount} / 4 models cached offline · Status: {engineStatus}
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-4 space-y-1.5">
                  <div className="text-[11px] text-slate-400">Browser Storage</div>
                  <div className="text-sm font-bold text-white font-mono tabular-nums">
                    {storageInfo.supported ? `${formatBytes(storageInfo.availableBytes)} free` : 'Unavailable'}
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {storageInfo.supported
                      ? `Used: ${formatBytes(storageInfo.usageBytes)} (${storageInfo.percentUsed}%)`
                      : 'Browser does not expose StorageManager.estimate()'}
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-4 space-y-1.5">
                  <div className="text-[11px] text-slate-400">Hardware &amp; Power</div>
                  <div className="text-sm font-bold text-white tabular-nums">
                    {cpuCores ? `${cpuCores} CPU threads` : 'CPU not exposed'}
                    {navMemory ? ` · ~${navMemory} GB RAM` : ' · RAM not exposed'}
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {battery ? `Battery: ${battery.level}%${battery.charging ? ' (Charging)' : ''}` : 'Battery API unsupported'}
                    {' · '}
                    {perfConfig.effectiveLabel}
                  </div>
                </div>
              </div>

              <div className="glass-card rounded-2xl p-4 space-y-2 text-xs text-slate-300">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <Cpu className="w-4 h-4 text-[var(--theme-accent)]" />
                    <span>Smart Device Adaptation</span>
                  </div>
                  <span className="text-[11px] font-semibold text-cyan-200">
                    {deviceCaps.tierLabel}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <div>shader-f16: <span className="text-white font-mono">{webgpu?.hasShaderF16 ? 'Yes' : 'No'}</span></div>
                  <div>Max buffer: <span className="text-white font-mono tabular-nums">{webgpu?.maxBufferSizeMB ? `${webgpu.maxBufferSizeMB} MB` : '—'}</span></div>
                  <div>Screen: <span className="text-white font-mono tabular-nums">{deviceCaps.screenWidth}×{deviceCaps.screenHeight} @{deviceCaps.pixelRatio.toFixed(1)}×</span></div>
                  <div>Sampled FPS: <span className="text-white font-mono tabular-nums">{deviceCaps.measuredFps ? `${deviceCaps.measuredFps} FPS` : 'Not sampled'}</span></div>
                  <div>IndexedDB: <span className="text-white font-mono">{isIndexedDBSupported() ? 'Supported' : 'Fallback'}</span></div>
                  <div>Network: <span className={isOnline ? 'text-emerald-300' : 'text-amber-300'}>{isOnline ? `Online${deviceCaps.effectiveConnection ? ` (${deviceCaps.effectiveConnection})` : ''}` : 'Offline'}</span></div>
                </div>
                <p className="text-[10.5px] text-slate-400 leading-relaxed pt-0.5">
                  Signals: {deviceCaps.reasons.join(' · ')}. Only browser-exposed specs are reported.
                </p>
              </div>

              <div className="glass-card rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-white">Install on Home Screen</div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Launch Asher AI Bot full-screen like a native app with offline shell support.
                    </p>
                  </div>
                  <div className="w-full sm:w-auto">
                    <PWAInstallButton compact label="Install App" showFallback showInstalledState />
                  </div>
                </div>
              </div>

              <div className="glass-card rounded-2xl p-4 space-y-2 text-xs text-slate-300 leading-relaxed">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ShieldCheck className="w-4 h-4 text-[var(--theme-accent)]" />
                  <span>Zero-Cost &amp; Zero-API-Key Architecture</span>
                </div>
                <p>
                  Asher AI Bot contains <strong>no API keys, no cloud AI endpoints, no subscriptions, and no tracking</strong>. AI inference runs locally via <strong>@mlc-ai/web-llm</strong> and WebGPU; notes, bookmarks, templates, and chat history stay in your browser&apos;s IndexedDB and localStorage.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete model confirmation */}
      {confirmDeleteModel && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
          onClick={(e) => {
            e.stopPropagation();
            setConfirmDeleteModel(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl glass-panel-strong p-6"
          >
            <h3 className="text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              Delete cached {confirmDeleteModel.modeName} mode?
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Removes <strong className="text-white">{confirmDeleteModel.name}</strong> ({confirmDeleteModel.approxDownloadLabel}) from browser cache. Chats &amp; notes stay safe.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteModel(null)}
                className="min-h-[42px] px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-sm font-medium text-slate-200"
              >
                Keep
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = confirmDeleteModel.id;
                  setConfirmDeleteModel(null);
                  onDeleteModelCache(id);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-rose-500 hover:bg-rose-400 text-sm font-semibold text-white"
              >
                Delete model
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
