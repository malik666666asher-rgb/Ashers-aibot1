import type { ModelOption } from '../types/chat';

/**
 * Every model ID below is verified directly against the installed
 * @mlc-ai/web-llm package's `prebuiltAppConfig.model_list`.
 */
export const SUPPORTED_MODELS: ModelOption[] = [
  {
    id: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
    name: 'Qwen 2.5 · 0.5B',
    label: 'Recommended',
    vramMB: 945,
    approxDownloadLabel: '~390 MB download',
    description: 'Strong balance of speed, small size, and multilingual fluency.',
    bestFor: 'English, Urdu & Roman Urdu',
    recommended: true,
  },
  {
    id: 'SmolLM2-360M-Instruct-q4f16_1-MLC',
    name: 'SmolLM2 · 360M',
    label: 'Fastest',
    vramMB: 376,
    approxDownloadLabel: '~230 MB download',
    description: 'Ultra-lightweight model that downloads fast on mobile data.',
    bestFor: 'Older Android phones & quick replies',
    needsLowMemory: true,
  },
  {
    id: 'gemma3-1b-it-q4f16_1-MLC',
    name: 'Gemma 3 · 1B',
    label: 'Compact',
    vramMB: 711,
    approxDownloadLabel: '~560 MB download',
    description: 'Modern 1B instruction model with natural conversational style.',
    bestFor: 'Multilingual chat & explanations',
  },
  {
    id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC',
    name: 'Llama 3.2 · 1B',
    label: 'Sharp',
    vramMB: 879,
    approxDownloadLabel: '~650 MB download',
    description: 'Crisp writing, summaries, and everyday question answering.',
    bestFor: 'English & Roman Urdu',
  },
  {
    id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',
    name: 'Qwen 2.5 · 1.5B',
    label: 'Higher Quality',
    vramMB: 1630,
    approxDownloadLabel: '~950 MB download',
    description: 'Better reasoning, coding help, and richer Urdu responses.',
    bestFor: 'Modern phones & laptops (4GB+ RAM)',
  },
];

export const DEFAULT_MODEL_ID = 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC';

export function getModelById(modelId: string): ModelOption {
  return (
    SUPPORTED_MODELS.find((m) => m.id === modelId) ?? SUPPORTED_MODELS[0]
  );
}
