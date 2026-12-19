import type { ModelModeId, ModelOption } from '../types/chat';

/**
 * Four-mode local WebLLM performance system.
 * Every model ID, VRAM figure, and feature requirement below is verified
 * directly against the installed @mlc-ai/web-llm `prebuiltAppConfig.model_list`.
 *
 * Inference parameters are genuinely tuned per mode (context window, max output
 * tokens, top-p, temperature scaling, and frequency penalty) — zero fake speed boosts.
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
      'Strongest everyday conversation & reasoning among the 4 modes; larger download and slower token generation than smaller modes.',
    vramMB: 879,
    downloadSizeMB: 650,
    approxDownloadLabel: '~650 MB',
    largeDownload: true,
    requiresShaderF16: false,
    description:
      'Balanced everyday chatting, explanations, and writing with full 16-message context.',
    bestFor: 'Daily chat on modern phones & PCs',
    multilingualNote: 'Best overall on-device multilingual support among the 4 modes (strongest in English, good in Spanish/French/German/Portuguese; fair in Roman Urdu, Hindi & Urdu script — small 1B model can still make grammar slips).',
    inference: {
      maxTokens: 768,
      contextMessages: 16,
      topP: 0.9,
      temperatureScale: 1.0,
      frequencyPenalty: 0,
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
      'Smaller footprint and trimmed context/output budget keep overhead low with good quality; very long chats retain less history.',
    vramMB: 711,
    downloadSizeMB: 560,
    approxDownloadLabel: '~560 MB',
    largeDownload: true,
    requiresShaderF16: false,
    description:
      'Lighter 1B architecture tuned with trimmed context and max length for lower overhead.',
    bestFor: 'Faster everyday & multilingual chat',
    multilingualNote: 'Strongest small-model multilingual training (good in major global languages and basic Urdu/Hindi/Arabic/Roman Urdu), though replies may still simplify complex idioms.',
    inference: {
      maxTokens: 512,
      contextMessages: 10,
      topP: 0.85,
      temperatureScale: 0.92,
      frequencyPenalty: 0.05,
    },
  },
  {
    modeId: 'ultra',
    modeName: 'Ultra',
    id: 'SmolLM2-360M-Instruct-q4f16_1-MLC',
    name: 'SmolLM2 · 360M',
    paramsLabel: '360M · q4f16',
    label: 'Ultra Speed',
    speedPriority: 'Max practical speed',
    speedLabel: 'Very fast replies',
    qualityLabel: 'Compact 4-bit quality',
    memoryRequirementLabel: 'Low (~376 MB VRAM)',
    qualityTradeoff:
      'Smallest 4-bit download and far fewer parameters than 1B models for snappy responses; simpler reasoning and less accurate Urdu than 1B modes.',
    vramMB: 376,
    downloadSizeMB: 230,
    approxDownloadLabel: '~230 MB',
    largeDownload: false,
    requiresShaderF16: true,
    description:
      'Quantized 360M model with tight inference settings for maximum practical local speed.',
    bestFor: 'Snappy mobile chat & limited data',
    multilingualNote: 'Primarily English-focused (360M). Can handle simple Roman Urdu or major European phrases, but struggles with Urdu/Hindi/Arabic/CJK scripts.',
    needsLowMemory: true,
    inference: {
      maxTokens: 384,
      contextMessages: 8,
      topP: 0.8,
      temperatureScale: 0.85,
      frequencyPenalty: 0.1,
    },
  },
  {
    modeId: 'ultra-fast',
    modeName: 'Ultra Fast',
    id: 'SmolLM2-135M-Instruct-q0f16-MLC',
    name: 'SmolLM2 · 135M',
    paramsLabel: '135M · fp16',
    label: 'Lowest Latency',
    speedPriority: 'Lowest startup & latency',
    speedLabel: 'Ultra-low latency',
    qualityLabel: 'Basic short replies',
    memoryRequirementLabel: 'Minimal (~360 MB VRAM)',
    qualityTradeoff:
      'Smallest verified WebLLM model (135M params) to minimize compute latency. Replies are basic and best for short English prompts; weak on complex logic & Urdu. Note: fp16 weights are ~270 MB download.',
    vramMB: 360,
    downloadSizeMB: 270,
    approxDownloadLabel: '~270 MB',
    largeDownload: false,
    requiresShaderF16: true,
    description:
      'Smallest parameter count in WebLLM with minimal context and short outputs for lowest latency.',
    bestFor: 'Quick short prompts & low-VRAM GPUs',
    multilingualNote: 'Best suited for short English prompts only (135M). Non-English and mixed-language accuracy is limited — switch to Normal or Fast for multilingual chats.',
    needsLowMemory: true,
    inference: {
      maxTokens: 256,
      contextMessages: 6,
      topP: 0.75,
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
