import React from 'react';
import {
  Check,
  Cpu,
  Download,
  HardDrive,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  EngineProgress,
  EngineStatus,
  LanguageMode,
  WebGPUCheckResult,
} from '../types/chat';
import { SUPPORTED_MODELS } from '../config/models';
import { LANGUAGE_LIST } from '../config/languages';

interface ModelSheetProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  loadedModelId: string | null;
  cachedModels: Record<string, boolean>;
  engineStatus: EngineStatus;
  progress: EngineProgress;
  webgpu: WebGPUCheckResult | null;
  onLoadModel: (modelId: string) => void;
  onDeleteModelCache: (modelId: string) => void;
}

export const ModelSheet: React.FC<ModelSheetProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  loadedModelId,
  cachedModels,
  engineStatus,
  progress,
  webgpu,
  onLoadModel,
  onDeleteModelCache,
}) => {
  if (!open) return null;

  const isBusy = engineStatus === 'downloading' || engineStatus === 'generating';
  const pct = Math.round(progress.progress * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Models and Settings"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#13161B] border border-white/[0.1] shadow-2xl overflow-hidden"
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-white/[0.15]" />
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <div>
            <h2 className="text-base font-semibold text-white">
              Local AI & Settings
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              On-device models via WebLLM · Zero cloud fees
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6 pb-safe">
          {/* Language selector */}
          <section>
            <h3 className="text-xs font-semibold text-zinc-400 mb-2.5">
              Language
            </h3>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0B0D10] border border-white/[0.06]">
              {LANGUAGE_LIST.map((lang) => {
                const active = settings.language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ language: lang.code as LanguageMode })
                    }
                    className={`min-h-[40px] px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#1A1E25] text-white shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {lang.nativeLabel}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Local model list */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold text-zinc-400">
                Choose WebLLM Model
              </h3>
              <span className="text-[11px] text-zinc-500">
                Cached offline after first load
              </span>
            </div>

            {engineStatus === 'downloading' && (
              <div className="mb-3 rounded-xl bg-[#0B0D10] border border-[#10A37F]/30 p-3.5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-zinc-200 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10A37F]" />
                    Downloading / Loading
                  </span>
                  <span className="font-mono tabular-nums text-[#34D399]">
                    {pct}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full bg-[#10A37F] origin-left transition-transform duration-200"
                    style={{ transform: `scaleX(${Math.max(0.03, progress.progress)})` }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-zinc-400 truncate">
                  {progress.text}
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              {SUPPORTED_MODELS.map((model) => {
                const isSelected = settings.selectedModelId === model.id;
                const isLoaded = loadedModelId === model.id;
                const isCached = Boolean(cachedModels[model.id]);

                return (
                  <div
                    key={model.id}
                    className={`rounded-xl p-3.5 border transition-colors ${
                      isSelected
                        ? 'bg-[#1A1E25] border-[#10A37F]/50'
                        : 'bg-[#0F1217] border-white/[0.07] hover:border-white/[0.15]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ selectedModelId: model.id })
                        }
                        className="flex-1 text-left min-w-0"
                      >
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-sm font-semibold text-white">
                            {model.name}
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            · {model.label}
                          </span>
                          {isLoaded && (
                            <span className="text-[11px] text-[#34D399] font-medium">
                              · Active
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                          {model.description}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-500 font-mono tabular-nums">
                          <span>{model.approxDownloadLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>~{model.vramMB} MB VRAM</span>
                          {isCached && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#34D399] font-sans inline-flex items-center gap-1">
                                <HardDrive className="w-3 h-3" />
                                Saved offline
                              </span>
                            </>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {isCached && !isBusy && (
                          <button
                            type="button"
                            onClick={() => onDeleteModelCache(model.id)}
                            title="Delete cached model"
                            aria-label={`Delete cached ${model.name}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy || !webgpu?.supported}
                          onClick={() => {
                            onUpdateSettings({ selectedModelId: model.id });
                            onLoadModel(model.id);
                          }}
                          className={`min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-50 ${
                            isLoaded
                              ? 'bg-[#10A37F]/15 text-[#34D399]'
                              : 'bg-[#10A37F] hover:bg-[#14B88F] text-[#051410]'
                          }`}
                        >
                          {isLoaded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Ready</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              <span>{isCached ? 'Load' : 'Download'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Response creativity */}
          <section className="pt-2 border-t border-white/[0.06]">
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="temp-slider"
                className="text-xs font-semibold text-zinc-400"
              >
                Response Creativity (Temperature)
              </label>
              <span className="text-xs font-mono tabular-nums text-zinc-200">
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
              onChange={(e) =>
                onUpdateSettings({ temperature: parseFloat(e.target.value) })
              }
              className="w-full accent-[#10A37F] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-zinc-500 mt-1">
              <span>Focused</span>
              <span>Balanced</span>
              <span>Creative</span>
            </div>
          </section>

          {/* Device WebGPU summary */}
          {webgpu && (
            <section className="pt-3 border-t border-white/[0.06]">
              <div className="flex items-start gap-2.5 text-xs text-zinc-400">
                <Cpu className="w-4 h-4 mt-0.5 text-zinc-500 shrink-0" />
                <div className="space-y-0.5 leading-relaxed">
                  <div className="text-zinc-200 font-medium">
                    {webgpu.supported ? 'WebGPU Supported' : 'WebGPU Unavailable'}
                  </div>
                  <div className="break-words">
                    {webgpu.adapterInfo || webgpu.message}
                  </div>
                  {webgpu.supported && (
                    <div className="font-mono tabular-nums text-[11px] text-zinc-500">
                      shader-f16: {webgpu.hasShaderF16 ? 'Yes' : 'No'}
                      {webgpu.maxBufferSizeMB
                        ? ` · Max buffer: ${webgpu.maxBufferSizeMB} MB`
                        : ''}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
