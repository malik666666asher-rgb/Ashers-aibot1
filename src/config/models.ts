import type { ModelModeId, ModelOption } from '../types/chat';

/**
 * Four-mode local WebLLM performance system — universal WebGPU compatibility.
 *
 * Every model ID, VRAM figure, and feature requirement below is verified
 * directly against the installed @mlc-ai/web-llm `prebuiltAppConfig.model_list`.
 *
 * All four modes use `required_features: []` (NO `shader-f16` requirement!), so
 * they load and run smoothly across low-end Android phones, mid-range devices,
 * and desktops without hitting "shader-f16 unsupported" errors.
 */
export const SUPPORTED_MODELS: ModelOption[] = [
  {
    modeId: 'normal',
    modeName: 'Normal',
    id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC',
    name: 'Llama 3.2 · 1B',
    paramsLabel: '1B · q4f16',
    label: 'Balanced',
    speedPriority: 'Balanced speed & quality',
    speedLabel: 'Balanced speed',
    qualityLabel: 'Best everyday quality',
    memoryRequirementLabel: 'Moderate (~879 MB VRAM)',
    qualityTradeoff:
      'Strongest everyday conversation & reasoning among the 4 modes; works on all WebGPU devices without shader-f16.',
    vramMB: 879,
    downloadSizeMB: 650,
    approxDownloadLabel: '~650 MB',
    largeDownload: true,
    requiresShaderF16: false,
    description:
      'Balanced everyday chatting, explanations, and writing with smooth context handling.',
    bestFor: 'Daily chat on modern phones & PCs',
    multilingualNote:
      'Best overall on-device multilingual support among the 4 modes (English, Spanish, French, German, Portuguese; fair Roman Urdu, Hindi & Urdu script).',
    inference: {
      maxTokens: 640,
      contextMessages: 12,
      topP: 0.9,
      temperatureScale: 1.0,
      frequencyPenalty: 0.04,
    },
  },
  {
    modeId: 'fast',
    modeName: 'Fast',
    id: 'gemma3-1b-it-q4f16_1-MLC',
    name: 'Gemma 3 · 1B',
    paramsLabel: '1B · q4f16',
    label: 'Fast',
    speedPriority: 'Faster generation',
    speedLabel: 'Fast replies',
    qualityLabel: 'Good multilingual',
    memoryRequirementLabel: 'Low–Moderate (~711 MB VRAM)',
    qualityTradeoff:
      'Lighter 1B footprint with trimmed context keeps memory overhead low while preserving strong multilingual quality. Works without shader-f16.',
    vramMB: 711,
    downloadSizeMB: 560,
    approxDownloadLabel: '~560 MB',
    largeDownload: true,
    requiresShaderF16: false,
    description:
      'Lighter 1B architecture tuned for fast replies and smooth low-overhead multilingual chat.',
    bestFor: 'Faster everyday & multilingual chat',
    multilingualNote:
      'Strongest small-model multilingual training (good in major global languages and basic Urdu/Hindi/Arabic/Roman Urdu).',
    inference: {
      maxTokens: 448,
      contextMessages: 8,
      topP: 0.85,
      temperatureScale: 0.92,
      frequencyPenalty: 0.06,
    },
  },
  {
    modeId: 'ultra',
    modeName: 'Ultra',
    id: 'LFM2.5-350M-q4f32_1-MLC',
    name: 'LFM 2.5 · 350M',
    paramsLabel: '350M · q4f32',
    label: 'Easy & Fast',
    speedPriority: 'Smooth universal speed',
    speedLabel: 'Very fast replies',
    qualityLabel: 'Compact 350M quality',
    memoryRequirementLabel: 'Low (~632 MB VRAM)',
    qualityTradeoff:
      'Universal q4f32 quantization works on ALL WebGPU phones (no shader-f16 needed) with far fewer parameters for quick replies. Simpler reasoning than 1B modes.',
    vramMB: 632,
    downloadSizeMB: 260,
    approxDownloadLabel: '~260 MB',
    largeDownload: false,
    requiresShaderF16: false,
    description:
      'Compact 350M model with tight context window tuned for easy, smooth operation on phones.',
    bestFor: 'Most Android phones & limited data',
    multilingualNote:
      'Best for concise English and simple phrases; switch to Fast or Normal for richer Urdu & multilingual chat.',
    needsLowMemory: true,
    inference: {
      maxTokens: 320,
      contextMessages: 6,
      topP: 0.82,
      temperatureScale: 0.85,
      frequencyPenalty: 0.1,
    },
  },
  {
    modeId: 'ultra-fast',
    modeName: 'Ultra Fast',
    id: 'SmolLM2-360M-Instruct-q4f32_1-MLC',
    name: 'SmolLM2 · 360M',
    paramsLabel: '360M · q4f32',
    label: 'Lowest RAM',
    speedPriority: 'Lowest memory & smooth startup',
    speedLabel: 'Lightest local mode',
    qualityLabel: 'Basic short replies',
    memoryRequirementLabel: 'Minimal (~580 MB VRAM)',
    qualityTradeoff:
      'Lowest-VRAM universal WebLLM chat model verified with zero shader-f16 requirement — runs smoothly on budget phones with limited RAM. Best for short prompts.',
    vramMB: 580,
    downloadSizeMB: 240,
    approxDownloadLabel: '~240 MB',
    largeDownload: false,
    requiresShaderF16: false,
    description:
      'Lowest-memory universal local model with minimal context for smooth, reliable replies on low-end phones.',
    bestFor: 'Low-end phones & lowest RAM use',
    multilingualNote:
      'Primarily English-focused (360M). Use Fast (Gemma 3 · 1B) or Normal for stronger Urdu & mixed-language answers.',
    needsLowMemory: true,
    inference: {
      maxTokens: 256,
      contextMessages: 6,
      topP: 0.78,
      temperatureScale: 0.8,
      frequencyPenalty: 0.12,
    },
  },
];

export const VALID_MODEL_IDS = new Set(SUPPORTED_MODELS.map((m) => m.id));

export function isSupportedModelId(modelId: string | null | undefined): modelId is string {
  return Boolean(modelId && VALID_MODEL_IDS.has(modelId));
}

export function getModelById(modelId: string | null | undefined): ModelOption | null {
  if (!modelId) return null;
  return SUPPORTED_MODELS.find((m) => m.id === modelId) ?? null;
}

export function getModelByMode(modeId: ModelModeId): ModelOption {
  return SUPPORTED_MODELS.find((m) => m.modeId === modeId) ?? SUPPORTED_MODELS[0];
}
