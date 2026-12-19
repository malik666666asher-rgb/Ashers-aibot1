import type { MLCEngineInterface, InitProgressReport } from '@mlc-ai/web-llm';
import type { ChatMessage, EngineProgress, LanguageMode } from '../types/chat';
import { buildStrictSystemPrompt, detectMessageLanguage } from '../config/languages';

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
  temperature: number;
  onToken: (fullText: string) => void;
  shouldAbort: () => boolean;
}

export async function streamLocalReply(options: StreamOptions): Promise<{
  text: string;
  stopped: boolean;
}> {
  if (!engineInstance) {
    throw new Error('Model is not loaded yet. Please load a model first.');
  }

  const { messages, language, temperature, onToken, shouldAbort } = options;

  // Detect the exact language of the user's latest message so the reply
  // always mirrors it (Urdu -> Urdu, Roman Urdu -> Roman Urdu, English -> English).
  const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
  const replyLanguage = lastUserMessage
    ? detectMessageLanguage(lastUserMessage.content, language)
    : language;
  const systemPrompt = buildStrictSystemPrompt(replyLanguage);

  // Keep recent context compact so mobile devices stay fast and within VRAM limits
  const recentMessages = messages.slice(-16).map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));

  const apiMessages = [
    { role: 'system' as const, content: systemPrompt },
    ...recentMessages,
  ];

  let fullText = '';
  let stopped = false;

  try {
    const chunks = await engineInstance.chat.completions.create({
      messages: apiMessages,
      temperature,
      max_tokens: 768,
      stream: true,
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

      const delta = chunk.choices[0]?.delta?.content ?? '';
      if (delta) {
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

  return { text: fullText, stopped };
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
    return 'Your GPU does not support shader-f16 required by this model variant. Try updating Chrome or using a newer device with WebGPU f16 support.';
  }
  if (lower.includes('out of memory') || lower.includes('oom') || lower.includes('allocation')) {
    return 'Not enough GPU memory available. Close other tabs/apps and switch to the smaller SmolLM2 · 360M model.';
  }
  if (lower.includes('network') || lower.includes('fetch') || lower.includes('failed to fetch')) {
    return 'Model download interrupted. Check your internet connection for the first-time download—once cached, it works offline.';
  }
  if (lower.includes('storage') || lower.includes('quota')) {
    return 'Not enough browser storage space to cache this model. Free up space or pick SmolLM2 · 360M (~230 MB).';
  }
  if (lower.includes('webgpu') || lower.includes('adapter') || lower.includes('device')) {
    return 'WebGPU device error. Reload the page, ensure Hardware Acceleration is enabled, and retry.';
  }
  return raw;
}
