import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import type { AKCompanionState } from '../types/chat';

interface AKCompanionProps {
  state: AKCompanionState;
  muted: boolean;
  ttsRate?: number;
  voiceChatActive?: boolean;
  voiceSupported?: boolean;
  onToggleMute: () => void;
  onToggleVoiceChat?: () => void;
}

const AK_GREETING = 'How can I help you?';

function pickFriendlyVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = englishVoices.length > 0 ? englishVoices : voices;

  // Prefer natural, friendly voices available on Android Chrome / desktop
  const preferredKeywords = [
    'natural',
    'aria',
    'samantha',
    'google uk english female',
    'google us english',
    'zira',
    'hazel',
    'female',
    'serena',
  ];

  for (const kw of preferredKeywords) {
    const match = pool.find((v) => v.name.toLowerCase().includes(kw));
    if (match) return match;
  }
  return pool[0] ?? null;
}

export const AKCompanion: React.FC<AKCompanionProps> = ({
  state,
  muted,
  ttsRate = 1.0,
  voiceChatActive = false,
  voiceSupported = false,
  onToggleMute,
  onToggleVoiceChat,
}) => {
  const [showBubble, setShowBubble] = useState(false);
  const [tapBounce, setTapBounce] = useState(false);
  const bubbleTimerRef = useRef<number | null>(null);
  const bounceTimerRef = useRef<number | null>(null);
  const ttsSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
      if (bounceTimerRef.current !== null) window.clearTimeout(bounceTimerRef.current);
    };
  }, []);

  // Stop AK's greeting speech if user mutes AK
  useEffect(() => {
    if (muted && ttsSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }, [muted, ttsSupported]);

  const speakGreeting = useCallback(() => {
    if (muted || !ttsSupported) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(AK_GREETING);
      const voices = synth.getVoices();
      const chosen = pickFriendlyVoice(voices);
      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      } else {
        utterance.lang = 'en-US';
      }
      utterance.rate = Math.max(0.85, Math.min(1.2, ttsRate));
      utterance.pitch = 1.12;
      utterance.volume = 0.95;
      synth.speak(utterance);
    } catch {
      // Speech synthesis gracefully skipped if blocked or unavailable
    }
  }, [muted, ttsSupported, ttsRate]);

  const handleTap = useCallback(() => {
    setShowBubble(true);
    setTapBounce(false);
    // Restart bounce animation cleanly on rapid taps
    window.requestAnimationFrame(() => setTapBounce(true));

    if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => {
      setShowBubble(false);
    }, 4500);

    if (bounceTimerRef.current !== null) window.clearTimeout(bounceTimerRef.current);
    bounceTimerRef.current = window.setTimeout(() => {
      setTapBounce(false);
    }, 600);

    speakGreeting();
  }, [speakGreeting]);

  const statusLabel =
    voiceChatActive && state === 'typing'
      ? 'LISTENING...'
      : state === 'typing'
        ? 'TYPING...'
        : state === 'thinking'
          ? 'THINKING...'
          : state === 'answering'
            ? 'ANSWERING...'
            : null;

  const floatClass =
    state === 'typing'
      ? 'ak-float-typing'
      : state === 'thinking'
        ? 'ak-float-thinking'
        : state === 'answering'
          ? 'ak-float-answering'
          : 'ak-float-idle';

  const auraColor =
    state === 'thinking'
      ? 'radial-gradient(circle, rgba(139,92,246,0.42) 0%, rgba(56,189,248,0.18) 46%, transparent 72%)'
      : state === 'answering'
        ? 'radial-gradient(circle, rgba(34,211,238,0.48) 0%, rgba(139,92,246,0.22) 48%, transparent 72%)'
        : state === 'typing'
          ? 'radial-gradient(circle, rgba(56,189,248,0.4) 0%, rgba(34,211,238,0.18) 48%, transparent 72%)'
          : 'radial-gradient(circle, rgba(56,189,248,0.28) 0%, rgba(139,92,246,0.14) 50%, transparent 72%)';

  const eyeShiftX = state === 'thinking' ? 2.1 : state === 'typing' ? -1.4 : 0;
  const eyeShiftY = state === 'thinking' ? -1.8 : state === 'typing' ? 1.4 : 0;
  const ariaStateText = statusLabel ? statusLabel.replace('...', '') : 'Idle';

  return (
    <div
      className="pointer-events-none absolute right-2.5 sm:right-5 bottom-[152px] md:bottom-[104px] z-20 flex flex-col items-end select-none"
      aria-live="polite"
    >
      {/* Glass speech bubble when user taps AK */}
      {showBubble && (
        <button
          type="button"
          onClick={() => setShowBubble(false)}
          role="status"
          aria-label="Dismiss AK message"
          className="pointer-events-auto ak-bubble mb-1.5 mr-1 max-w-[190px] rounded-2xl rounded-br-sm glass-panel-strong px-3 py-2 text-left border border-cyan-300/35 shadow-[0_10px_28px_rgba(0,0,0,0.5),0_0_18px_rgba(34,211,238,0.2)]"
        >
          <span className="text-[11px] font-semibold text-white leading-snug block">
            {AK_GREETING}
          </span>
        </button>
      )}

      {/* Real live state label above AK */}
      {statusLabel && !showBubble && (
        <div
          role="status"
          className="ak-bubble mb-1 mr-1 px-2.5 py-0.5 rounded-full glass-panel-strong border border-cyan-300/35 text-[9px] font-bold tracking-[0.14em] text-cyan-200 shadow-[0_4px_16px_rgba(0,0,0,0.45),0_0_12px_rgba(34,211,238,0.24)] whitespace-nowrap"
        >
          {statusLabel}
        </div>
      )}

      {/* AK robot + tiny mute & voice chat toggles */}
      <div className="relative flex flex-col items-center">
        {/* Soft ambient depth halo */}
        <div
          aria-hidden="true"
          className="absolute -inset-2 rounded-full blur-md pointer-events-none transition-opacity duration-500"
          style={{ background: auraColor }}
        />

        {/* Voice conversation toggle */}
        {voiceSupported && onToggleVoiceChat && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleVoiceChat();
            }}
            aria-label={voiceChatActive ? 'Stop voice conversation with AK' : 'Start voice conversation with AK'}
            title={voiceChatActive ? 'Stop voice chat' : 'Voice chat with AK'}
            className={`pointer-events-auto absolute -left-2.5 top-2 z-30 h-6 w-6 flex items-center justify-center rounded-full glass-panel-strong border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
              voiceChatActive
                ? 'border-cyan-300 bg-cyan-400/30 text-white'
                : 'border-white/20 text-slate-200 hover:text-cyan-200 hover:border-cyan-300/45'
            }`}
          >
            {voiceChatActive ? (
              <MicOff className="w-3 h-3 text-cyan-100" />
            ) : (
              <Mic className="w-3 h-3 text-cyan-200" />
            )}
          </button>
        )}

        {/* Mute / Unmute tiny button */}
        {ttsSupported && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute AK voice' : 'Mute AK voice'}
            title={muted ? 'Unmute AK voice' : 'Mute AK voice'}
            className="pointer-events-auto absolute -left-2.5 bottom-4 z-30 h-6 w-6 flex items-center justify-center rounded-full glass-panel-strong border border-white/20 text-slate-200 hover:text-cyan-200 hover:border-cyan-300/45 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            {muted ? (
              <VolumeX className="w-3 h-3 text-amber-300" />
            ) : (
              <Volume2 className="w-3 h-3 text-cyan-200" />
            )}
          </button>
        )}

        {/* Interactive AK 3D Glass Robot Button */}
        <button
          type="button"
          onClick={handleTap}
          aria-label={`AK AI companion — ${ariaStateText}. Tap to say hello.`}
          title="Tap AK"
          className="pointer-events-auto relative flex flex-col items-center rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80 active:scale-95 transition-transform"
        >
          <div className={`${floatClass} ${tapBounce ? 'ak-tap-bounce' : ''}`}>
            <svg
              viewBox="0 0 110 118"
              className="w-[58px] h-[62px] sm:w-[70px] sm:h-[75px] drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)] overflow-visible"
              aria-hidden="true"
            >
              <defs>
                {/* Frosted 3D glass head & body shading */}
                <radialGradient id="akGlassHead" cx="34%" cy="26%" r="74%">
                  <stop offset="0%" stopColor="rgba(224,247,255,0.92)" />
                  <stop offset="32%" stopColor="rgba(125,211,252,0.55)" />
                  <stop offset="68%" stopColor="rgba(99,102,241,0.42)" />
                  <stop offset="100%" stopColor="rgba(22,28,62,0.88)" />
                </radialGradient>

                <radialGradient id="akGlassBody" cx="35%" cy="22%" r="78%">
                  <stop offset="0%" stopColor="rgba(207,250,254,0.82)" />
                  <stop offset="40%" stopColor="rgba(56,189,248,0.48)" />
                  <stop offset="78%" stopColor="rgba(139,92,246,0.45)" />
                  <stop offset="100%" stopColor="rgba(15,23,52,0.9)" />
                </radialGradient>

                <linearGradient id="akVisor" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#09132a" />
                  <stop offset="55%" stopColor="#0d1736" />
                  <stop offset="100%" stopColor="#1b1442" />
                </linearGradient>

                <linearGradient id="akEyeGlow" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#a5f3fc" />
                  <stop offset="55%" stopColor="#22d3ee" />
                  <stop offset="100%" stopColor="#818cf8" />
                </linearGradient>

                <radialGradient id="akAntennaOrb" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="45%" stopColor="#22d3ee" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </radialGradient>

                <linearGradient id="akRim" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.75)" />
                  <stop offset="50%" stopColor="rgba(34,211,238,0.35)" />
                  <stop offset="100%" stopColor="rgba(167,139,250,0.65)" />
                </linearGradient>

                <filter id="akSoftGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="2.6" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Thinking orbital halo ring */}
              {state === 'thinking' && (
                <g className="ak-think-ring">
                  <ellipse
                    cx="55"
                    cy="48"
                    rx="44"
                    ry="11"
                    fill="none"
                    stroke="rgba(103,232,249,0.55)"
                    strokeWidth="1.6"
                    strokeDasharray="10 8"
                  />
                  <circle cx="99" cy="48" r="2.8" fill="#a5f3fc" filter="url(#akSoftGlow)" />
                </g>
              )}

              {/* Cute antenna stem + glowing orb */}
              <g>
                <line
                  x1="55"
                  y1="23"
                  x2="55"
                  y2="11"
                  stroke="rgba(186,230,253,0.8)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle
                  cx="55"
                  cy="9"
                  r="5.5"
                  fill="url(#akAntennaOrb)"
                  filter="url(#akSoftGlow)"
                  className="ak-antenna-glow"
                />
              </g>

              {/* Little frosted-glass ear pods */}
              <rect
                x="11"
                y="42"
                width="8"
                height="16"
                rx="4"
                fill="url(#akGlassBody)"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="1"
              />
              <rect
                x="91"
                y="42"
                width="8"
                height="16"
                rx="4"
                fill="url(#akGlassBody)"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="1"
              />

              {/* Tiny frosted-glass torso */}
              <g>
                <path
                  d="M 35 76 C 35 72 42 70 55 70 C 68 70 75 72 75 76 L 78 96 C 78 104 68 108 55 108 C 42 108 32 104 32 96 Z"
                  fill="url(#akGlassBody)"
                  stroke="url(#akRim)"
                  strokeWidth="1.4"
                />
                {/* Chest core glowing gem */}
                <circle
                  cx="55"
                  cy="89"
                  r="6.2"
                  fill="rgba(12,24,52,0.75)"
                  stroke="rgba(103,232,249,0.55)"
                  strokeWidth="1"
                />
                <circle
                  cx="55"
                  cy="89"
                  r="3.2"
                  fill={state === 'answering' ? '#67e8f9' : '#38bdf8'}
                  filter="url(#akSoftGlow)"
                  className="ak-antenna-glow"
                />
                {/* Glass torso highlight */}
                <path
                  d="M 39 78 C 40 85 41 92 40 99"
                  stroke="rgba(255,255,255,0.48)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>

              {/* Floating spherical glass hands */}
              <circle
                cx="23"
                cy="87"
                r="6.5"
                fill="url(#akGlassHead)"
                stroke="rgba(255,255,255,0.5)"
                strokeWidth="1.1"
                className={state === 'typing' ? 'ak-hand-type-l' : ''}
              />
              <circle
                cx="87"
                cy="87"
                r="6.5"
                fill="url(#akGlassHead)"
                stroke="rgba(255,255,255,0.5)"
                strokeWidth="1.1"
                className={state === 'typing' ? 'ak-hand-type-r' : ''}
              />

              {/* Adorable oversized 3D frosted-glass head */}
              <g
                transform={
                  state === 'thinking'
                    ? 'rotate(-4 55 48)'
                    : state === 'typing'
                      ? 'rotate(2.5 55 48)'
                      : undefined
                }
              >
                <rect
                  x="17"
                  y="21"
                  width="76"
                  height="52"
                  rx="24"
                  fill="url(#akGlassHead)"
                  stroke="url(#akRim)"
                  strokeWidth="1.8"
                />

                {/* Glossy dark visor */}
                <rect
                  x="25"
                  y="30"
                  width="60"
                  height="34"
                  rx="16"
                  fill="url(#akVisor)"
                  stroke="rgba(103,232,249,0.28)"
                  strokeWidth="1.2"
                />

                {/* Rosy glowing cheeks */}
                <ellipse cx="34" cy="54" rx="4.2" ry="2.2" fill="rgba(192,132,252,0.42)" />
                <ellipse cx="76" cy="54" rx="4.2" ry="2.2" fill="rgba(192,132,252,0.42)" />

                {/* Expressive glowing eyes */}
                <g transform={`translate(${eyeShiftX}, ${eyeShiftY})`}>
                  {state === 'answering' ? (
                    <>
                      {/* Happy friendly smiling eyes */}
                      <path
                        d="M 35 46 Q 42 36 49 46"
                        fill="none"
                        stroke="url(#akEyeGlow)"
                        strokeWidth="4.2"
                        strokeLinecap="round"
                        filter="url(#akSoftGlow)"
                      />
                      <path
                        d="M 61 46 Q 68 36 75 46"
                        fill="none"
                        stroke="url(#akEyeGlow)"
                        strokeWidth="4.2"
                        strokeLinecap="round"
                        filter="url(#akSoftGlow)"
                      />
                    </>
                  ) : (
                    <g className={state === 'idle' ? 'ak-eye-blink' : ''}>
                      <ellipse
                        cx="42"
                        cy="45"
                        rx={state === 'thinking' ? 5.6 : 6.4}
                        ry={state === 'thinking' ? 5.8 : 7.6}
                        fill="url(#akEyeGlow)"
                        filter="url(#akSoftGlow)"
                      />
                      <ellipse
                        cx="68"
                        cy="45"
                        rx={state === 'thinking' ? 5.6 : 6.4}
                        ry={state === 'thinking' ? 5.8 : 7.6}
                        fill="url(#akEyeGlow)"
                        filter="url(#akSoftGlow)"
                      />
                      {/* Specular eye catchlights */}
                      <circle cx="44.2" cy="41.8" r="2.1" fill="#ffffff" />
                      <circle cx="70.2" cy="41.8" r="2.1" fill="#ffffff" />
                      <circle cx="40.2" cy="47.2" r="0.9" fill="#e0f2fe" opacity="0.8" />
                      <circle cx="66.2" cy="47.2" r="0.9" fill="#e0f2fe" opacity="0.8" />
                    </g>
                  )}
                </g>

                {/* Cute mouth / animated talking bars */}
                {state === 'answering' ? (
                  <g filter="url(#akSoftGlow)">
                    <rect x="49" y="52" width="2.6" height="5.5" rx="1.3" fill="#67e8f9" className="ak-talk-bar-1" />
                    <rect x="53.7" y="51" width="2.6" height="7.5" rx="1.3" fill="#a5f3fc" className="ak-talk-bar-2" />
                    <rect x="58.4" y="52" width="2.6" height="5.5" rx="1.3" fill="#c4b5fd" className="ak-talk-bar-3" />
                  </g>
                ) : state === 'thinking' ? (
                  <circle cx="55" cy="55.5" r="2" fill="rgba(165,243,252,0.85)" />
                ) : (
                  <path
                    d={
                      state === 'typing'
                        ? 'M 50 54.5 Q 55 58.5 60 54.5'
                        : 'M 51 54.5 Q 55 57.2 59 54.5'
                    }
                    fill="none"
                    stroke="rgba(165,243,252,0.8)"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                )}

                {/* Glass head specular reflection arc */}
                <path
                  d="M 27 31 C 35 23 55 22 68 26"
                  stroke="rgba(255,255,255,0.72)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="29" cy="36" r="1.8" fill="rgba(255,255,255,0.65)" />

                {/* Visor top gloss */}
                <path
                  d="M 33 34 C 42 32 54 32 63 34"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            </svg>
          </div>

          {/* Ground reflection shadow */}
          <div
            aria-hidden="true"
            className="ak-shadow -mt-1 h-1.5 w-8 rounded-full bg-cyan-400/35 blur-[3px]"
          />

          {/* Subtle permanent "AK" identity label */}
          <span
            className="mt-0.5 text-[10px] font-bold tracking-[0.16em] text-cyan-200/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            AK
          </span>
        </button>
      </div>
    </div>
  );
};
