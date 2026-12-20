/**
 * Smart Device Adaptation & Performance Profile Engine for Asher AI Bot.
 *
 * Strictly reads ONLY real browser-exposed signals (never fabricates hidden
 * hardware specs). Produces 3 automatic device tiers (low-end, mid-range,
 * high-end) and resolves the 5 user-selectable performance profiles WITHOUT
 * ever modifying, replacing, or downloading any AI models.
 */

import type {
  AnimationMode,
  DeviceProfileTier,
  GlassIntensity,
  PerformanceProfileId,
  WebGPUCheckResult,
} from '../types/chat';

export interface PerformanceProfileOption {
  id: PerformanceProfileId;
  name: string;
  shortLabel: string;
  description: string;
}

export const PERFORMANCE_PROFILES: PerformanceProfileOption[] = [
  {
    id: 'auto-pilot',
    name: 'AUTO PILOT',
    shortLabel: 'Auto Pilot',
    description: 'Automatically chooses the best visual & resource settings for your device.',
  },
  {
    id: 'eco-saver',
    name: 'ECO SAVER',
    shortLabel: 'Eco Saver',
    description: 'Minimizes battery use, animations, blur, and background canvas work.',
  },
  {
    id: 'lite',
    name: 'LITE MODE',
    shortLabel: 'Lite Mode',
    description: 'Built for low-end phones & limited hardware with crisp, lightweight visuals.',
  },
  {
    id: 'balanced',
    name: 'BALANCED MODE',
    shortLabel: 'Balanced',
    description: 'Balanced smoothness, glass effects, and battery/memory efficiency.',
  },
  {
    id: 'performance',
    name: 'PERFORMANCE MODE',
    shortLabel: 'Performance',
    description: 'Uses available device resources for the smoothest, richest visual experience.',
  },
];

export const VALID_PERFORMANCE_PROFILES: PerformanceProfileId[] = PERFORMANCE_PROFILES.map(
  (p) => p.id
);

export function getPerformanceProfileMeta(
  id: PerformanceProfileId
): PerformanceProfileOption {
  return PERFORMANCE_PROFILES.find((p) => p.id === id) ?? PERFORMANCE_PROFILES[0];
}

export interface DetectedDeviceCapabilities {
  tier: DeviceProfileTier;
  tierLabel: string;
  reasons: string[];
  cpuThreads: number | null; // null when not exposed by browser
  deviceMemoryGB: number | null; // null when not exposed by browser
  screenWidth: number;
  screenHeight: number;
  pixelRatio: number;
  prefersReducedMotion: boolean;
  saveDataEnabled: boolean;
  effectiveConnection: string | null; // null when not exposed
  hasWebGPU: boolean;
  isTouchDevice: boolean;
  measuredFps: number | null; // null until sampled
}

export interface ResolvedPerformanceConfig {
  selectedProfile: PerformanceProfileId;
  activeTier: DeviceProfileTier;
  effectiveLabel: string;
  effectiveAnimationMode: AnimationMode;
  effectiveGlass: GlassIntensity;
  particleScale: number; // 0.35 .. 1.0
  maxDpr: number; // 1.0 .. 1.75
  targetFps: number; // 0 = static frame, 24, 30, 60
  allowBgAutoCycle: boolean;
  allowBackdropBlur: boolean;
  lightweightIntro: boolean;
  batterySaverActive: boolean;
}

/**
 * Inspect only real, standard/exposed browser capabilities.
 * Missing APIs return `null` — never guessed or invented.
 */
export function detectDeviceCapabilities(
  webgpu: WebGPUCheckResult | null,
  measuredFps: number | null = null
): DetectedDeviceCapabilities {
  const hasWindow = typeof window !== 'undefined';
  const nav = (typeof navigator !== 'undefined' ? navigator : {}) as Navigator & {
    deviceMemory?: number;
    hardwareConcurrency?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };

  const cpuThreads =
    typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0
      ? nav.hardwareConcurrency
      : null;

  const deviceMemoryGB =
    typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0
      ? nav.deviceMemory
      : null;

  const screenWidth = hasWindow ? window.innerWidth : 1280;
  const screenHeight = hasWindow ? window.innerHeight : 720;
  const pixelRatio = hasWindow ? Math.min(3, window.devicePixelRatio || 1) : 1;

  let prefersReducedMotion = false;
  let isTouchDevice = false;
  if (hasWindow && typeof window.matchMedia === 'function') {
    try {
      prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    } catch {
      // Ignore matchMedia errors
    }
  }

  const saveDataEnabled = Boolean(nav.connection?.saveData);
  const effectiveConnection =
    typeof nav.connection?.effectiveType === 'string'
      ? nav.connection.effectiveType
      : null;

  const hasWebGPU = Boolean(webgpu?.supported);

  // Conservative, honest scoring using only exposed signals
  const reasons: string[] = [];
  let score = 0;

  if (deviceMemoryGB !== null) {
    if (deviceMemoryGB <= 2) {
      score -= 3;
      reasons.push(`Low exposed memory (~${deviceMemoryGB} GB)`);
    } else if (deviceMemoryGB <= 4) {
      score -= 1;
      reasons.push(`Moderate exposed memory (~${deviceMemoryGB} GB)`);
    } else if (deviceMemoryGB >= 8) {
      score += 2;
      reasons.push(`High exposed memory (~${deviceMemoryGB} GB)`);
    }
  }

  if (cpuThreads !== null) {
    if (cpuThreads <= 2) {
      score -= 2;
      reasons.push(`Limited CPU threads (${cpuThreads})`);
    } else if (cpuThreads <= 4) {
      score -= 1;
      reasons.push(`Standard CPU threads (${cpuThreads})`);
    } else if (cpuThreads >= 8) {
      score += 2;
      reasons.push(`Multi-core CPU threads (${cpuThreads})`);
    }
  }

  if (hasWebGPU) {
    score += 1;
    reasons.push('WebGPU available');
  } else if (webgpu !== null) {
    score -= 1;
    reasons.push('WebGPU unavailable');
  }

  if (saveDataEnabled) {
    score -= 2;
    reasons.push('Browser Data Saver enabled');
  }

  if (prefersReducedMotion) {
    score -= 2;
    reasons.push('Reduced-motion preference active');
  }

  if (measuredFps !== null) {
    if (measuredFps < 28) {
      score -= 3;
      reasons.push(`Low measured frame rate (${measuredFps} FPS)`);
    } else if (measuredFps >= 52) {
      score += 1;
      reasons.push(`Smooth measured frame rate (${measuredFps} FPS)`);
    }
  }

  // Mobile phones without exposed RAM/CPU get conservative mid-range default
  if (isTouchDevice && screenWidth < 768 && deviceMemoryGB === null && cpuThreads === null) {
    reasons.push('Compact touch screen (hardware specs hidden by browser)');
  }

  if (reasons.length === 0) {
    reasons.push('Standard browser environment');
  }

  let tier: DeviceProfileTier = 'mid-range';
  if (score <= -2) {
    tier = 'low-end';
  } else if (score >= 3 && !prefersReducedMotion && !saveDataEnabled) {
    tier = 'high-end';
  }

  const tierLabel =
    tier === 'low-end'
      ? 'Low-End Device'
      : tier === 'high-end'
        ? 'High-End Device'
        : 'Mid-Range Device';

  return {
    tier,
    tierLabel,
    reasons,
    cpuThreads,
    deviceMemoryGB,
    screenWidth,
    screenHeight,
    pixelRatio,
    prefersReducedMotion,
    saveDataEnabled,
    effectiveConnection,
    hasWebGPU,
    isTouchDevice,
    measuredFps,
  };
}

/**
 * Resolve one of the 5 performance profiles into real UI/rendering limits.
 * Never alters AI model selection, prompts, or inference parameters.
 */
export function resolvePerformanceConfig(
  profile: PerformanceProfileId,
  caps: DetectedDeviceCapabilities
): ResolvedPerformanceConfig {
  const respectReduced = caps.prefersReducedMotion;

  switch (profile) {
    case 'eco-saver':
      return {
        selectedProfile: profile,
        activeTier: caps.tier,
        effectiveLabel: 'Eco Saver (Min Battery)',
        effectiveAnimationMode: 'off',
        effectiveGlass: 'saver',
        particleScale: 0.35,
        maxDpr: 1.0,
        targetFps: 0,
        allowBgAutoCycle: false,
        allowBackdropBlur: false,
        lightweightIntro: true,
        batterySaverActive: true,
      };

    case 'lite':
      return {
        selectedProfile: profile,
        activeTier: caps.tier,
        effectiveLabel: 'Lite Mode (Lightweight)',
        effectiveAnimationMode: 'reduced',
        effectiveGlass: 'standard',
        particleScale: 0.48,
        maxDpr: 1.15,
        targetFps: 24,
        allowBgAutoCycle: false,
        allowBackdropBlur: false,
        lightweightIntro: true,
        batterySaverActive: false,
      };

    case 'balanced':
      return {
        selectedProfile: profile,
        activeTier: caps.tier,
        effectiveLabel: 'Balanced Mode',
        effectiveAnimationMode: respectReduced ? 'reduced' : 'full',
        effectiveGlass: 'standard',
        particleScale: 0.72,
        maxDpr: 1.35,
        targetFps: respectReduced ? 24 : 30,
        allowBgAutoCycle: !respectReduced,
        allowBackdropBlur: true,
        lightweightIntro: respectReduced || caps.tier === 'low-end',
        batterySaverActive: false,
      };

    case 'performance':
      return {
        selectedProfile: profile,
        activeTier: caps.tier,
        effectiveLabel: 'Performance Mode (Full)',
        effectiveAnimationMode: respectReduced ? 'reduced' : 'full',
        effectiveGlass: 'frosted',
        particleScale: 1.0,
        maxDpr: 1.75,
        targetFps: respectReduced ? 30 : 60,
        allowBgAutoCycle: !respectReduced,
        allowBackdropBlur: true,
        lightweightIntro: respectReduced,
        batterySaverActive: false,
      };

    case 'auto-pilot':
    default: {
      if (caps.tier === 'low-end') {
        return {
          selectedProfile: 'auto-pilot',
          activeTier: 'low-end',
          effectiveLabel: 'Auto Pilot → Low-End',
          effectiveAnimationMode: respectReduced ? 'off' : 'reduced',
          effectiveGlass: 'standard',
          particleScale: 0.45,
          maxDpr: 1.1,
          targetFps: respectReduced ? 0 : 24,
          allowBgAutoCycle: false,
          allowBackdropBlur: false,
          lightweightIntro: true,
          batterySaverActive: false,
        };
      }
      if (caps.tier === 'high-end') {
        return {
          selectedProfile: 'auto-pilot',
          activeTier: 'high-end',
          effectiveLabel: 'Auto Pilot → High-End',
          effectiveAnimationMode: 'full',
          effectiveGlass: 'frosted',
          particleScale: 1.0,
          maxDpr: 1.75,
          targetFps: 60,
          allowBgAutoCycle: true,
          allowBackdropBlur: true,
          lightweightIntro: false,
          batterySaverActive: false,
        };
      }
      return {
        selectedProfile: 'auto-pilot',
        activeTier: 'mid-range',
        effectiveLabel: 'Auto Pilot → Mid-Range',
        effectiveAnimationMode: respectReduced ? 'reduced' : 'full',
        effectiveGlass: 'frosted',
        particleScale: 0.72,
        maxDpr: 1.35,
        targetFps: respectReduced ? 24 : 30,
        allowBgAutoCycle: !respectReduced,
        allowBackdropBlur: true,
        lightweightIntro: respectReduced,
        batterySaverActive: false,
      };
    }
  }
}

/**
 * Sample actual live frame rate briefly without blocking startup or leaking RAF handles.
 * Resolves to null if document is hidden or timing APIs are unavailable.
 */
export function sampleLiveFps(durationMs = 1100): Promise<number | null> {
  if (
    typeof window === 'undefined' ||
    typeof requestAnimationFrame !== 'function' ||
    typeof performance === 'undefined' ||
    document.hidden
  ) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    let frames = 0;
    let rafId = 0;
    let done = false;
    const start = performance.now();

    const finish = (fps: number | null) => {
      if (done) return;
      done = true;
      if (rafId) cancelAnimationFrame(rafId);
      resolve(fps);
    };

    const tick = (now: number) => {
      if (document.hidden) {
        finish(null);
        return;
      }
      frames += 1;
      const elapsed = now - start;
      if (elapsed >= durationMs) {
        const fps = Math.round((frames / elapsed) * 1000);
        finish(Number.isFinite(fps) && fps > 0 && fps <= 240 ? fps : null);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });
}
