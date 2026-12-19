import type { WebGPUCheckResult } from '../types/chat';

interface GPUAdapterLike {
  features?: { has(name: string): boolean };
  limits?: { maxBufferSize?: number };
  info?: { vendor?: string; architecture?: string; description?: string };
}

interface GPULike {
  requestAdapter(options?: {
    powerPreference?: 'high-performance' | 'low-power';
  }): Promise<GPUAdapterLike | null>;
}

export async function checkWebGPUCompatibility(): Promise<WebGPUCheckResult> {
  if (typeof window === 'undefined') {
    return {
      supported: false,
      reason: 'no-api',
      hasShaderF16: false,
      title: 'WebGPU unavailable',
      message: 'Local AI inference requires a modern browser window.',
      suggestions: ['Open Asher AI Bot in Chrome or Edge to run models locally.'],
    };
  }

  // WebGPU is only exposed in secure contexts (HTTPS or localhost)
  if (!window.isSecureContext) {
    return {
      supported: false,
      reason: 'insecure-context',
      hasShaderF16: false,
      title: 'HTTPS required for local AI',
      message:
        'Browsers only enable WebGPU on HTTPS sites or localhost. Please open Asher AI Bot over a secure HTTPS link.',
      suggestions: [
        'Deploy or open Asher AI Bot using an https:// URL (such as Cloudflare Pages).',
        'Avoid opening the built file directly over file:// or plain http://.',
      ],
    };
  }

  const gpu = (navigator as unknown as { gpu?: GPULike }).gpu;
  if (!gpu) {
    const ua = navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(ua);
    const isAndroid = /android/.test(ua);
    const isFirefox = /firefox/.test(ua);

    const suggestions = isIOS
      ? [
          'Update to iOS 18+ and check Safari Settings → Advanced → Feature Flags → WebGPU.',
          'On older iPhones/iPads, try a desktop or Android device with Chrome 113+.',
        ]
      : isAndroid
        ? [
            'Open this app in Google Chrome 121+ or Microsoft Edge for Android.',
            'Update Chrome from the Play Store and ensure your phone uses Android 12 or newer.',
            'If Chrome is up to date, try enabling chrome://flags/#enable-unsafe-webgpu.',
          ]
        : isFirefox
          ? [
              'Switch to Google Chrome 113+, Microsoft Edge 113+, or Brave.',
              'Firefox WebGPU support is still rolling out across platforms.',
            ]
          : [
              'Use Google Chrome 113+, Microsoft Edge 113+, or Brave on desktop or Android.',
              'Make sure Hardware Acceleration is enabled in your browser settings.',
            ];

    return {
      supported: false,
      reason: 'no-api',
      hasShaderF16: false,
      title: 'WebGPU is not supported in this browser',
      message:
        'Asher AI Bot runs completely inside your device GPU with no cloud servers or API keys, so it requires WebGPU support.',
      suggestions,
    };
  }

  try {
    const adapter =
      (await gpu.requestAdapter({ powerPreference: 'high-performance' })) ||
      (await gpu.requestAdapter());

    if (!adapter) {
      return {
        supported: false,
        reason: 'no-adapter',
        hasShaderF16: false,
        title: 'No compatible GPU found',
        message:
          'Your browser has WebGPU, but could not access a hardware GPU adapter to run the AI model.',
        suggestions: [
          'Turn on "Use graphics acceleration when available" in browser settings.',
          'Close heavy apps or tabs using GPU memory and reload this page.',
          'Update your device graphics drivers or Android System WebView.',
        ],
      };
    }

    const hasShaderF16 = Boolean(adapter.features?.has('shader-f16'));
    const maxBufferSizeMB = adapter.limits?.maxBufferSize
      ? Math.round(adapter.limits.maxBufferSize / (1024 * 1024))
      : undefined;

    const infoParts = [
      adapter.info?.description,
      adapter.info?.vendor,
      adapter.info?.architecture,
    ].filter(Boolean);

    return {
      supported: true,
      hasShaderF16,
      maxBufferSizeMB,
      adapterInfo: infoParts.length > 0 ? infoParts.join(' · ') : 'WebGPU Device Ready',
      title: 'WebGPU ready',
      message: 'Your device can run local AI models directly in the browser.',
      suggestions: [],
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unknown GPU initialization error.';
    return {
      supported: false,
      reason: 'adapter-error',
      hasShaderF16: false,
      title: 'Could not start WebGPU',
      message: `WebGPU reported an error while checking your GPU: ${detail}`,
      suggestions: [
        'Restart your browser and reload Asher AI Bot.',
        'Check if battery saver or restricted GPU mode is active on your device.',
      ],
    };
  }
}
