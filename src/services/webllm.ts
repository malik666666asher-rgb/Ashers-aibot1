import type { MLCEngineInterface, InitProgressReport } from '@mlc-ai/web-llm';
import type {
  ChatMessage,
  EngineProgress,
  LanguageMode,
  ResponseLanguagePreference,
  SearchStatus,
} from '../types/chat';
import {
  buildReasoningPlan,
  buildReasoningSystemPrompt,
  evaluateAnswerQuality,
  type ReasoningPlan,
} from './reasoning';
import type { WebSearchResult } from './webSearch';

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
  return engineInstance && loadedModelId ? loadedModelId : null;
}

export function getEngineState(): { isLoaded: boolean; modelId: string | null } {
  const ready = Boolean(engineInstance && loadedModelId);
  return { isLoaded: ready, modelId: ready ? loadedModelId : null };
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
    const attemptLoad = async (): Promise<MLCEngineInterface> => {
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
    };

    try {
      return await attemptLoad();
    } catch (firstErr) {
      const msg = (firstErr instanceof Error ? firstErr.message : String(firstErr ?? '')).toLowerCase();
      const isTransientNetwork =
        msg.includes('network') || msg.includes('failed to fetch') || msg.includes('timeout');
      if (!isTransientNetwork) throw firstErr;
      // One short backoff retry for transient network hiccups
      onProgress({ progress: 0.05, text: 'Connection interrupted — retrying model load...' });
      await new Promise((resolve) => globalThis.setTimeout(resolve, 1200));
      return await attemptLoad();
    }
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
  reasoningPlan?: ReasoningPlan;
  webResult?: WebSearchResult;
  lowEndDevice?: boolean;
  onToken: (fullText: string) => void;
  shouldAbort: () => boolean;
}

async function runSingleStreamPass(
  engine: MLCEngineInterface,
  apiMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  params: {
    temperature: number;
    topP: number;
    maxTokens: number;
    frequencyPenalty: number;
  },
  onToken: (fullText: string) => void,
  shouldAbort: () => boolean
): Promise<{
  text: string;
  stopped: boolean;
  completionTokens: number;
  emittedChunks: number;
  firstTokenMs?: number;
}> {
  let fullText = '';
  let stopped = false;
  let completionTokens = 0;
  let emittedChunks = 0;
  const passStart = performance.now();
  let firstTokenMs: number | undefined;

  try {
    const chunks = await engine.chat.completions.create({
      messages: apiMessages,
      temperature: params.temperature,
      top_p: params.topP,
      max_tokens: params.maxTokens,
      frequency_penalty: params.frequencyPenalty,
      stream: true,
      stream_options: { include_usage: true },
    });

    for await (const chunk of chunks) {
      if (shouldAbort()) {
        stopped = true;
        try {
          await engine.interruptGenerate();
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
          firstTokenMs = Math.round(performance.now() - passStart);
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

  return { text: fullText, stopped, completionTokens, emittedChunks, firstTokenMs };
}

export async function streamLocalReply(options: StreamOptions): Promise<{
  text: string;
  stopped: boolean;
  metrics: import('../types/chat').GenerationMetrics;
  retried: boolean;
  qualityScore: number;
}> {
  if (!engineInstance || !loadedModelId) {
    throw new Error('No local AI model is loaded yet. Please load a compatible mode first.');
  }

  const {
    messages,
    language,
    responseLanguage = 'auto',
    temperature,
    customInstructions,
    model,
    reasoningPlan,
    webResult,
    lowEndDevice = false,
    onToken,
    shouldAbort,
  } = options;
  const cfg = model.inference;

  // Steps 1–5: use provided plan or build one on demand
  const plan = reasoningPlan ?? buildReasoningPlan(messages, language);
  const searchStatus: SearchStatus = webResult?.status ?? 'none';

  const systemPrompt = buildReasoningSystemPrompt(
    plan,
    responseLanguage,
    customInstructions,
    webResult
  );

  // Dynamically adapt context & output budget for low-RAM / low-end phones
  const rawContextLimit = Math.min(
    24,
    cfg.contextMessages + plan.strategy.contextMessagesBonus
  );
  const contextLimit = lowEndDevice ? Math.min(6, rawContextLimit) : rawContextLimit;
  const recentMessages = messages.slice(-contextLimit).map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: lowEndDevice ? m.content.slice(0, 700) : m.content,
  }));

  const apiMessages = [
    { role: 'system' as const, content: systemPrompt },
    ...recentMessages,
  ];

  // Tune temperature & token budget safely according to task strategy & hardware tier
  const effectiveTemperature = Math.max(
    0.05,
    Math.min(
      1.3,
      Number((temperature * cfg.temperatureScale * plan.strategy.temperatureMultiplier).toFixed(2))
    )
  );
  const baseMaxTokens = Math.max(
    128,
    Math.round(cfg.maxTokens * plan.strategy.maxTokensScale)
  );
  const effectiveMaxTokens = lowEndDevice ? Math.min(320, baseMaxTokens) : baseMaxTokens;

  const startTime = performance.now();

  // Step 6: Generate initial answer with the selected local WebLLM model
  const firstPass = await runSingleStreamPass(
    engineInstance,
    apiMessages,
    {
      temperature: effectiveTemperature,
      topP: cfg.topP,
      maxTokens: effectiveMaxTokens,
      frequencyPenalty: cfg.frequencyPenalty,
    },
    onToken,
    shouldAbort
  );

  let finalText = firstPass.text;
  let stopped = firstPass.stopped;
  let totalTokens = firstPass.completionTokens || firstPass.emittedChunks;
  let firstTokenMs = firstPass.firstTokenMs;
  let retried = false;

  // Step 7: Evaluate whether the generated answer actually addresses the question
  let quality = evaluateAnswerQuality(finalText, plan, searchStatus);

  // Step 8: Regenerate/correct once when quality check fails and user didn't abort
  if (!stopped && !shouldAbort() && !quality.ok && quality.correctionHint) {
    retried = true;
    const retryMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      ...apiMessages,
      ...(firstPass.text.trim()
        ? [{ role: 'assistant' as const, content: firstPass.text.slice(0, 600) }]
        : []),
      { role: 'user' as const, content: quality.correctionHint },
    ];

    const retryPass = await runSingleStreamPass(
      engineInstance,
      retryMessages,
      {
        temperature: Math.max(0.05, Number((effectiveTemperature * 0.7).toFixed(2))),
        topP: Math.min(cfg.topP, 0.85),
        maxTokens: effectiveMaxTokens,
        frequencyPenalty: Math.min(0.3, cfg.frequencyPenalty + 0.08),
      },
      onToken,
      shouldAbort
    );

    stopped = retryPass.stopped;
    totalTokens += retryPass.completionTokens || retryPass.emittedChunks;
    if (firstTokenMs === undefined) {
      firstTokenMs = retryPass.firstTokenMs;
    }

    const retryQuality = evaluateAnswerQuality(retryPass.text, plan, searchStatus);
    if (retryPass.text.trim() && retryQuality.score >= quality.score) {
      finalText = retryPass.text;
      quality = retryQuality;
    } else if (finalText.trim()) {
      // Keep the better-scoring first answer cleanly
      onToken(finalText);
    }
  }

  if (!stopped && !shouldAbort() && !finalText.trim()) {
    throw new Error(
      'The local AI model returned an empty response. Tap Retry or try switching to Fast (Gemma 3 · 1B) or Normal (Llama 3.2 · 1B).'
    );
  }

  const durationMs = Math.max(1, Math.round(performance.now() - startTime));
  const decodeSeconds =
    firstTokenMs !== undefined && durationMs > firstTokenMs
      ? (durationMs - firstTokenMs) / 1000
      : durationMs / 1000;
  const tokensPerSecond =
    totalTokens > 1 && decodeSeconds > 0
      ? Number((totalTokens / decodeSeconds).toFixed(1))
      : undefined;

  return {
    text: finalText,
    stopped,
    retried,
    qualityScore: quality.score,
    metrics: {
      modelId: model.id,
      modeId: model.modeId,
      durationMs,
      firstTokenMs,
      tokensGenerated: totalTokens > 0 ? totalTokens : undefined,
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
    return 'Your GPU does not support shader-f16. All four default modes (Normal, Fast, Ultra, Ultra Fast) run without shader-f16—try switching modes in Models.';
  }
  if (lower.includes('out of memory') || lower.includes('oom') || lower.includes('allocation')) {
    return 'Not enough GPU memory or RAM available. Close other tabs/apps and switch to Ultra (LFM 2.5 · 350M) or Ultra Fast (SmolLM2 · 360M).';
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

