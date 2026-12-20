import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import { AIOrb } from './AIOrb';

export const INTRO_SEEN_KEY = 'asher_cinematic_intro_seen_v1';
const INTRO_DURATION_MS = 10000;

export function hasSeenCinematicIntro(): boolean {
  try {
    return localStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markCinematicIntroSeen(): void {
  try {
    localStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

interface CinematicIntroProps {
  lightweight?: boolean;
  onComplete: () => void;
}

interface IntroParticle {
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
  opacity: number;
}

/**
 * 10-second futuristic cinematic intro for ASHER AI BOT.
 *
 * Timeline:
 *  0–2s: Dark futuristic space, blue & purple particles, soft lighting
 *  2–4s: Glowing glass structures, smooth cinematic camera drift, energy grid
 *  4–6s: Existing cute frosted-glass ASHER BOT (AK) companion entrance
 *  6–8s: Official ASHER AI BOT logo orb reveal with light sweep
 *  8–10s: Final title reveal ("ASHER AI BOT / YOUR INTELLIGENT AI COMPANION / CREATED BY ASHER ABBAS")
 *
 * Audio is strictly opt-in (off by default) to respect browser autoplay rules.
 * Lightweight mode reduces particle count and removes expensive blur on low-end devices.
 */
export const CinematicIntro: React.FC<CinematicIntroProps> = ({
  lightweight = false,
  onComplete,
}) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const finishedRef = useRef(false);

  const cleanupAudio = useCallback(() => {
    const ctx = audioCtxRef.current;
    audioCtxRef.current = null;
    if (ctx) {
      ctx.close().catch(() => undefined);
    }
  }, []);

  const triggerFinish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    markCinematicIntroSeen();
    cleanupAudio();
    setExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, 450);
  }, [cleanupAudio, onComplete]);

  // Smooth deterministic 10-second clock (pauses cleanly on unmount)
  useEffect(() => {
    const start = performance.now();
    const interval = window.setInterval(() => {
      const now = Math.min(INTRO_DURATION_MS, performance.now() - start);
      setElapsedMs(now);
      if (now >= INTRO_DURATION_MS) {
        window.clearInterval(interval);
        triggerFinish();
      }
    }, lightweight ? 120 : 60);

    return () => {
      window.clearInterval(interval);
      cleanupAudio();
    };
  }, [cleanupAudio, lightweight, triggerFinish]);

  // Optional user-triggered Web Audio ambient chime (zero external audio files, zero forced autoplay)
  const handleToggleSound = useCallback(() => {
    if (soundEnabled) {
      cleanupAudio();
      setSoundEnabled(false);
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.8);
      master.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 6.5);
      master.connect(ctx.destination);

      const freqs = [220, 329.63, 440, 523.25];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(f * 1.01, ctx.currentTime + 5.5);
        g.gain.setValueAtTime(idx === 0 ? 0.45 : 0.18, ctx.currentTime);
        osc.connect(g);
        g.connect(master);
        osc.start(ctx.currentTime + idx * 0.25);
        osc.stop(ctx.currentTime + 6.8);
      });

      setSoundEnabled(true);
    } catch {
      setSoundEnabled(false);
    }
  }, [cleanupAudio, soundEnabled]);

  const particles = useMemo<IntroParticle[]>(() => {
    const count = lightweight ? 14 : 42;
    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 7 + 13) % 233280) / 233280;
      const r3 = ((seed * 17 + 29) % 233280) / 233280;
      const palette = ['#38bdf8', '#22d3ee', '#8b5cf6', '#a78bfa'];
      return {
        x: r1 * 100,
        y: r2 * 100,
        size: lightweight ? 2 + r3 * 2 : 1.5 + r3 * 3.5,
        delay: r1 * 3,
        duration: 4 + r2 * 4,
        color: palette[i % palette.length],
        opacity: 0.35 + r3 * 0.55,
      };
    });
  }, [lightweight]);

  // Phase flags based on exact 0–10s timeline
  const showStructures = elapsedMs >= 1800 && elapsedMs < 7600;
  const showCompanion = elapsedMs >= 3900 && elapsedMs < 6900;
  const showLogo = elapsedMs >= 5900;
  const showTitle = elapsedMs >= 7900;
  const progressPct = Math.min(100, Math.round((elapsedMs / INTRO_DURATION_MS) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Asher AI Bot cinematic intro"
      className={`fixed inset-0 z-[105] overflow-hidden select-none flex flex-col items-center justify-center transition-opacity duration-500 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(ellipse at 50% 42%, #11183b 0%, #070b1d 52%, #02030a 100%)',
      }}
    >
      {/* 0–2s: Dark futuristic space with blue & purple glowing particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Ambient nebula glow */}
        <div
          className="absolute -top-24 -left-24 w-[52vmax] h-[52vmax] rounded-full transition-opacity duration-1000"
          style={{
            background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, transparent 65%)',
            filter: lightweight ? 'none' : 'blur(42px)',
            opacity: elapsedMs > 300 ? 1 : 0.25,
          }}
        />
        <div
          className="absolute -bottom-24 -right-24 w-[52vmax] h-[52vmax] rounded-full transition-opacity duration-1000"
          style={{
            background: 'radial-gradient(circle, rgba(139,92,246,0.24) 0%, transparent 65%)',
            filter: lightweight ? 'none' : 'blur(48px)',
            opacity: elapsedMs > 500 ? 1 : 0.2,
          }}
        />

        {/* Particles */}
        {particles.map((p, idx) => (
          <span
            key={idx}
            className="absolute rounded-full intro-particle"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              opacity: p.opacity,
              boxShadow: lightweight ? 'none' : `0 0 ${p.size * 3.5}px ${p.color}`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
            }}
          />
        ))}
      </div>

      {/* 2–4s: Glowing frosted-glass futuristic structures & camera zoom */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-1000 ease-out ${
          showStructures
            ? 'opacity-100 scale-100'
            : elapsedMs < 1800
              ? 'opacity-0 scale-90'
              : 'opacity-0 scale-110'
        }`}
      >
        <div className="relative w-[min(90vw,640px)] h-[min(56vh,360px)] flex items-center justify-center">
          {/* Perspective horizon grid */}
          <div
            className="absolute inset-x-0 bottom-0 h-1/2 opacity-35"
            style={{
              backgroundImage:
                'linear-gradient(rgba(56,189,248,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,0.24) 1px, transparent 1px)',
              backgroundSize: '42px 42px',
              transform: 'perspective(380px) rotateX(62deg)',
              transformOrigin: 'center bottom',
              maskImage: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent)',
            }}
          />

          {/* Floating glass prisms/pillars */}
          <div
            className={`absolute left-[8%] top-[18%] w-20 h-36 sm:w-28 sm:h-48 rounded-2xl border border-cyan-300/30 intro-glass-drift ${
              lightweight ? 'bg-cyan-500/[0.06]' : 'bg-cyan-400/[0.07] backdrop-blur-md'
            }`}
            style={{
              boxShadow: lightweight
                ? 'none'
                : '0 0 36px rgba(56,189,248,0.2), inset 0 1px 0 rgba(255,255,255,0.28)',
              transform: 'rotate(-8deg)',
            }}
          />
          <div
            className={`absolute right-[8%] top-[12%] w-20 h-40 sm:w-28 sm:h-52 rounded-2xl border border-violet-300/30 intro-glass-drift-rev ${
              lightweight ? 'bg-violet-500/[0.06]' : 'bg-violet-400/[0.08] backdrop-blur-md'
            }`}
            style={{
              boxShadow: lightweight
                ? 'none'
                : '0 0 40px rgba(139,92,246,0.24), inset 0 1px 0 rgba(255,255,255,0.28)',
              transform: 'rotate(9deg)',
            }}
          />
          {/* Central glowing ring */}
          <div
            className="w-48 h-48 sm:w-64 sm:h-64 rounded-full border border-cyan-300/35 intro-ring-pulse"
            style={{
              boxShadow: lightweight
                ? 'none'
                : '0 0 60px rgba(56,189,248,0.22), inset 0 0 40px rgba(139,92,246,0.18)',
            }}
          />
        </div>
      </div>

      {/* Main center stage */}
      <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center max-w-2xl w-full min-h-[320px]">
        {/* 4–6s: Existing cute frosted-glass ASHER BOT (AK) companion entrance */}
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center gap-3 transition-all duration-700 ease-out ${
            showCompanion
              ? 'opacity-100 scale-100 translate-y-0'
              : elapsedMs < 3900
                ? 'opacity-0 scale-75 translate-y-6 pointer-events-none'
                : 'opacity-0 scale-110 -translate-y-4 pointer-events-none'
          }`}
        >
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-8 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(56,189,248,0.38) 0%, rgba(139,92,246,0.22) 45%, transparent 72%)',
                filter: lightweight ? 'none' : 'blur(16px)',
              }}
            />
            <div className={lightweight ? '' : 'ak-float-idle'}>
              <svg
                viewBox="0 0 110 118"
                className="relative w-28 h-32 sm:w-36 sm:h-40 drop-shadow-[0_14px_30px_rgba(34,211,238,0.35)]"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="introGlassHead" cx="34%" cy="26%" r="74%">
                    <stop offset="0%" stopColor="rgba(224,247,255,0.95)" />
                    <stop offset="35%" stopColor="rgba(125,211,252,0.58)" />
                    <stop offset="72%" stopColor="rgba(99,102,241,0.46)" />
                    <stop offset="100%" stopColor="rgba(22,28,62,0.9)" />
                  </radialGradient>
                  <radialGradient id="introGlassBody" cx="35%" cy="22%" r="78%">
                    <stop offset="0%" stopColor="rgba(207,250,254,0.85)" />
                    <stop offset="45%" stopColor="rgba(56,189,248,0.5)" />
                    <stop offset="100%" stopColor="rgba(139,92,246,0.55)" />
                  </radialGradient>
                  <linearGradient id="introVisor" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#09132a" />
                    <stop offset="100%" stopColor="#1b1442" />
                  </linearGradient>
                  <linearGradient id="introEye" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#a5f3fc" />
                    <stop offset="55%" stopColor="#22d3ee" />
                    <stop offset="100%" stopColor="#818cf8" />
                  </linearGradient>
                </defs>
                <line x1="55" y1="23" x2="55" y2="11" stroke="rgba(186,230,253,0.9)" strokeWidth="3" strokeLinecap="round" />
                <circle cx="55" cy="9" r="5.8" fill="#67e8f9" />
                <path d="M 35 76 C 35 72 42 70 55 70 C 68 70 75 72 75 76 L 78 96 C 78 104 68 108 55 108 C 42 108 32 104 32 96 Z" fill="url(#introGlassBody)" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
                <circle cx="55" cy="89" r="4.5" fill="#67e8f9" />
                <circle cx="23" cy="87" r="6.5" fill="url(#introGlassHead)" stroke="rgba(255,255,255,0.5)" strokeWidth="1.1" />
                <circle cx="87" cy="87" r="6.5" fill="url(#introGlassHead)" stroke="rgba(255,255,255,0.5)" strokeWidth="1.1" />
                <rect x="17" y="21" width="76" height="52" rx="24" fill="url(#introGlassHead)" stroke="rgba(255,255,255,0.6)" strokeWidth="1.8" />
                <rect x="25" y="30" width="60" height="34" rx="16" fill="url(#introVisor)" stroke="rgba(103,232,249,0.35)" strokeWidth="1.2" />
                <path d="M 35 46 Q 42 36 49 46" fill="none" stroke="url(#introEye)" strokeWidth="4.4" strokeLinecap="round" />
                <path d="M 61 46 Q 68 36 75 46" fill="none" stroke="url(#introEye)" strokeWidth="4.4" strokeLinecap="round" />
                <path d="M 27 31 C 35 23 55 22 68 26" stroke="rgba(255,255,255,0.75)" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              </svg>
            </div>
          </div>
          <span
            className="text-xs font-bold tracking-[0.28em] text-cyan-200/90 uppercase"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Meet AK · Your AI Companion
          </span>
        </div>

        {/* 6–10s: Official ASHER AI BOT logo orb + final typography */}
        <div
          className={`flex flex-col items-center justify-center gap-6 transition-all duration-700 ease-out ${
            showLogo ? 'opacity-100 scale-100' : 'opacity-0 scale-90 pointer-events-none'
          }`}
        >
          <div className="relative flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute -inset-10 rounded-full intro-ring-pulse"
              style={{
                background:
                  'radial-gradient(circle, rgba(34,211,238,0.35) 0%, rgba(139,92,246,0.22) 48%, transparent 72%)',
                filter: lightweight ? 'none' : 'blur(18px)',
              }}
            />
            <AIOrb size="lg" state="generating" />
          </div>

          <div
            className={`space-y-2.5 transition-all duration-700 ease-out ${
              showTitle ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <h1
              className="text-3xl sm:text-5xl font-extrabold tracking-[0.06em] gradient-text drop-shadow-[0_0_24px_rgba(56,189,248,0.35)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              ASHER AI BOT
            </h1>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.22em] text-cyan-100/90 uppercase">
              YOUR INTELLIGENT AI COMPANION
            </p>
            <p className="text-[11px] sm:text-xs font-medium tracking-[0.28em] text-violet-200/85 uppercase pt-1">
              CREATED BY ASHER ABBAS
            </p>
          </div>
        </div>
      </div>

      {/* Top-right controls: optional sound + Skip Intro */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2 pt-safe">
        <button
          type="button"
          onClick={handleToggleSound}
          aria-label={soundEnabled ? 'Mute intro audio' : 'Enable intro audio'}
          title={soundEnabled ? 'Mute intro audio' : 'Enable optional intro audio'}
          className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.15] text-xs font-medium text-slate-200 transition-colors"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden sm:inline">Sound On</span>
            </>
          ) : (
            <>
              <VolumeX className="w-3.5 h-3.5 text-slate-300" />
              <span className="hidden sm:inline">Sound Off</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={triggerFinish}
          className="min-h-[38px] px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/32 border border-cyan-300/40 text-xs font-semibold text-cyan-50 transition-colors"
        >
          <span>Skip Intro</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom slim progress line */}
      <div className="absolute bottom-6 inset-x-0 flex flex-col items-center gap-2 px-6 pb-safe">
        <div className="w-full max-w-xs h-1 rounded-full bg-white/[0.1] overflow-hidden">
          <div
            className="h-full origin-left transition-transform duration-150 ease-linear rounded-full"
            style={{
              transform: `scaleX(${Math.max(0.02, progressPct / 100)})`,
              background:
                'linear-gradient(90deg, var(--theme-accent), var(--theme-secondary))',
            }}
          />
        </div>
        <span className="text-[10px] font-mono tabular-nums tracking-[0.2em] text-slate-400">
          {Math.min(10, Math.ceil(elapsedMs / 1000))}s / 10s
        </span>
      </div>
    </div>
  );
};
