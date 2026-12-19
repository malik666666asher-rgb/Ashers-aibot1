import type { MLCEngineInterface, InitProgressReport } from '@mlc-ai/web-llm';
import type { ChatMessage, EngineProgress, LanguageMode, ResponseLanguagePreference } from '../types/chat';
import { analyzeMessageLanguage, buildMultilingualSystemPrompt } from '../config/languages';

type WebLLMModule = typeof import('@mlc-ai/web-llm');

let webllmModulePromise: Promise<WebLLMModule> | null = null;
let engineInstance: MLCEngineInterface | null = null;
let loadedModelId: string | null = null;
let activeLoadPromise: Promise<MLCEngineInterface> | null = null;

async function getWebLLM(): Promise<WebLLMModule> {
  if (!webllmModulePromise) {
    webllmModulePromise = import('@mlc-ai/web-llm');
  }
  return webllmModulePromise;
}

export function getLoadedModelId(): string | null {
  return loadedModelId;
}

export async function isModelCached(modelId: string): Promise<boolean> {
  try {
    const webllm = await getWebLLM();
    return await webllm.hasModelInCache(modelId, webllm.prebuiltAppConfig);
  } catch {
    return false;
  }
}

export async function getCachedModelsMap(modelIds: string[]): Promise<Record<string, boolean>> {
  const result: Record<string, boolean> = {};
  await Promise.all(
    modelIds.map(async (id) => {
      result[id] = await isModelCached(id);
    })
  );
  return result;
}

export async function removeModelFromCache(modelId: string): Promise<void> {
  const webllm = await getWebLLM();
  if (loadedModelId === modelId && engineInstance) {
    await engineInstance.unload();
    engineInstance = null;
    loadedModelId = null;
  }
  await webllm.deleteModelAllInfoInCache(modelId, webllm.prebuiltAppConfig);
}

export async function loadLocalModel(
  modelId: string,
  onProgress: (progress: EngineProgress) => void
): Promise<MLCEngineInterface> {
  if (engineInstance && loadedModelId === modelId) {
    onProgress({ progress: 1, text: 'Model ready on device.' });
    return engineInstance;
  }

  if (activeLoadPromise) {
    await activeLoadPromise.catch(() => undefined);
    if (engineInstance && loadedModelId === modelId) {
      return engineInstance;
    }
  }

  const webllm = await getWebLLM();

  const progressCallback = (report: InitProgressReport) => {
    onProgress({
      progress: Math.max(0, Math.min(1, report.progress ?? 0)),
      text: report.text || 'Preparing local AI model...',
      timeElapsed: report.timeElapsed,
    });
  };

  activeLoadPromise = (async () => {
    if (engineInstance) {
      engineInstance.setInitProgressCallback(progressCallback);
      await engineInstance.reload(modelId);
      loadedModelId = modelId;
      return engineInstance;
    }

    const engine = await webllm.CreateMLCEngine(modelId, {
      initProgressCallback: progressCallback,
      appConfig: webllm.prebuiltAppConfig,
    });
    engineInstance = engine;
    loadedModelId = modelId;
    return engine;
  })();

  try {
    return await activeLoadPromise;
  } catch (err) {
    throw new Error(formatWebLLMError(err));
  } finally {
    activeLoadPromise = null;
  }
}

export interface StreamOptions {
  messages: ChatMessage[];
  language: LanguageMode;
  responseLanguage?: ResponseLanguagePreference;
  temperature: number;
  customInstructions?: string;
  model: import('../types/chat').ModelOption;
  onToken: (fullText: string) => void;
  shouldAbort: () => boolean;
}

export async function streamLocalReply(options: StreamOptions): Promise<{
  text: string;
  stopped: boolean;
  metrics: import('../types/chat').GenerationMetrics;
}> {
  if (!engineInstance) {
    throw new Error('No local AI model is loaded yet. Please load a mode first.');
  }

  const {
    messages,
    language,
    responseLanguage = 'auto',
    temperature,
    customInstructions,
    model,
    onToken,
    shouldAbort,
  } = options;
  const cfg = model.inference;

  // Analyze the user's latest message for exact language, script, informal
  // Roman Urdu, mixed-language code-switching, and explicit mid-chat switches.
  const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
  const analysis = lastUserMessage
    ? analyzeMessageLanguage(lastUserMessage.content, language)
    : analyzeMessageLanguage('', language);
  const baseSystemPrompt = buildMultilingualSystemPrompt(analysis, responseLanguage);
  const extra = customInstructions?.trim();
  const systemPrompt = extra
    ? `${baseSystemPrompt}\nAdditional user preference: ${extra.slice(0, 600)}`
    : baseSystemPrompt;

  // Use each mode's real context window slice to lower prefill overhead on fast modes
  const recentMessages = messages.slice(-cfg.contextMessages).map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));

  const apiMessages = [
    { role: 'system' as const, content: systemPrompt },
    ...recentMessages,
  ];

  // Clamp tuned temperature within safe bounds
  const effectiveTemperature = Math.max(
    0.05,
    Math.min(1.5, Number((temperature * cfg.temperatureScale).toFixed(2)))
  );

  let fullText = '';
  let stopped = false;
  let completionTokens = 0;
  let emittedChunks = 0;
  const startTime = performance.now();
  let firstTokenMs: number | undefined;

  try {
    const chunks = await engineInstance.chat.completions.create({
      messages: apiMessages,
      temperature: effectiveTemperature,
      top_p: cfg.topP,
      max_tokens: cfg.maxTokens,
      frequency_penalty: cfg.frequencyPenalty,
      stream: true,
      stream_options: { include_usage: true },
    });

    for await (const chunk of chunks) {
      if (shouldAbort()) {
        stopped = true;
        try {
          await engineInstance.interruptGenerate();
        } catch {
          // Ignore interrupt error when already finished
        }
        break;
      }

      if (chunk.usage?.completion_tokens) {
        completionTokens = chunk.usage.completion_tokens;
      }

      const delta = chunk.choices[0]?.delta?.content ?? '';
      if (delta) {
        if (firstTokenMs === undefined) {
          firstTokenMs = Math.round(performance.now() - startTime);
        }
        emittedChunks += 1;
        fullText += delta;
        onToken(fullText);
      }
    }
  } catch (err) {
    if (shouldAbort()) {
      stopped = true;
    } else {
      throw new Error(formatWebLLMError(err));
    }
  }

  const durationMs = Math.max(1, Math.round(performance.now() - startTime));
  const finalTokens = completionTokens > 0 ? completionTokens : emittedChunks;
  const decodeSeconds =
    firstTokenMs !== undefined && durationMs > firstTokenMs
      ? (durationMs - firstTokenMs) / 1000
      : durationMs / 1000;
  const tokensPerSecond =
    finalTokens > 1 && decodeSeconds > 0
      ? Number((finalTokens / decodeSeconds).toFixed(1))
      : undefined;

  return {
    text: fullText,
    stopped,
    metrics: {
      modelId: model.id,
      modeId: model.modeId,
      durationMs,
      firstTokenMs,
      tokensGenerated: finalTokens > 0 ? finalTokens : undefined,
      tokensPerSecond,
      measuredAt: Date.now(),
    },
  };
}

export async function stopLocalGeneration(): Promise<void> {
  if (!engineInstance) return;
  try {
    await engineInstance.interruptGenerate();
  } catch {
    // Safe no-op if idle
  }
}

export function formatWebLLMError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  const lower = raw.toLowerCase();

  if (lower.includes('shader-f16') || lower.includes('f16')) {
    return 'Your GPU does not support shader-f16 required by this mode. Try Normal (Llama 3.2 · 1B) or Fast (Gemma 3 · 1B) mode instead.';
  }
  if (lower.includes('out of memory') || lower.includes('oom') || lower.includes('allocation')) {
    return 'Not enough GPU memory or RAM available. Close other tabs/apps and switch to Ultra (SmolLM2 · 360M) or Ultra Fast (SmolLM2 · 135M).';
  }
  if (lower.includes('network') || lower.includes('fetch') || lower.includes('failed to fetch')) {
    return 'Model download interrupted. The first download requires an internet connection—once fully cached in browser storage, it works offline.';
  }
  if (lower.includes('storage') || lower.includes('quota')) {
    return 'Not enough browser storage space to save this model. Delete unused cached models in the Download Center or free device storage.';
  }
  if (lower.includes('webgpu') || lower.includes('adapter') || lower.includes('device')) {
    return 'WebGPU device error. Reload the page, ensure Hardware Acceleration is enabled, and retry.';
  }
  return raw;
}

