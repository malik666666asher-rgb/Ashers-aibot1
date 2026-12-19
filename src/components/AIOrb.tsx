import React from 'react';
import type { OrbVisualState } from '../types/chat';

interface AIOrbProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  state?: OrbVisualState;
  className?: string;
}

const SIZE_MAP = {
  xs: 28,
  sm: 36,
  md: 56,
  lg: 112,
  xl: 148,
};

export const AIOrb: React.FC<AIOrbProps> = ({
  size = 'lg',
  state = 'idle',
  className = '',
}) => {
  const px = SIZE_MAP[size];
  const isCompact = px <= 40;
  const isActive =
    state === 'generating' ||
    state === 'listening' ||
    state === 'speaking' ||
    state === 'downloading';

  const coreGradient =
    state === 'error'
      ? 'radial-gradient(circle at 32% 28%, #fecdd3 0%, #fb7185 26%, #be123c 62%, #1f0511 100%)'
      : state === 'listening'
        ? 'radial-gradient(circle at 32% 26%, #e0f2fe 0%, #22d3ee 28%, #2563eb 62%, #070b24 100%)'
        : state === 'speaking'
          ? 'radial-gradient(circle at 32% 26%, #f5d0fe 0%, #c084fc 28%, #38bdf8 62%, #0a0720 100%)'
          : 'radial-gradient(circle at 30% 26%, #f0f9ff 0%, var(--theme-accent) 24%, var(--theme-primary) 50%, var(--theme-secondary) 76%, #06091b 100%)';

  const haloGlow =
    state === 'error'
      ? 'rgba(244, 63, 94, 0.42)'
      : isActive
        ? 'rgba(var(--theme-accent-rgb), 0.55)'
        : 'rgba(var(--theme-primary-rgb), 0.36)';

  const ringSpeed1 = state === 'generating' || state === 'downloading' ? '3.8s' : state === 'listening' ? '2.6s' : '9s';
  const ringSpeed2 = state === 'generating' || state === 'speaking' ? '5s' : '13s';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${
        !isCompact ? 'orb-float' : ''
      } ${className}`}
      style={{
        width: px,
        height: px,
        perspective: `${px * 3}px`,
      }}
      aria-hidden="true"
    >
      {/* Volumetric ambient glow */}
      <div
        className="absolute inset-0 rounded-full orb-halo pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${haloGlow} 0%, rgba(var(--theme-secondary-rgb), 0.22) 48%, transparent 74%)`,
          transform: `scale(${isActive ? 1.55 : 1.38})`,
          filter: `blur(${isCompact ? 6 : 22}px)`,
        }}
      />

      {/* Orbital 3D Ring 1 */}
      {!isCompact && (
        <div
          className="absolute rounded-full orb-ring-1 pointer-events-none"
          style={{
            width: '122%',
            height: '122%',
            border: '1.5px solid rgba(var(--theme-accent-rgb), 0.65)',
            boxShadow: '0 0 18px rgba(var(--theme-accent-rgb), 0.35), inset 0 0 14px rgba(var(--theme-primary-rgb), 0.22)',
            animationDuration: ringSpeed1,
            transformStyle: 'preserve-3d',
          }}
        >
          <span
            className="absolute -top-1 left-1/2 -translate-x-1/2 rounded-full"
            style={{
              width: px * 0.065,
              height: px * 0.065,
              background: '#e0f2fe',
              boxShadow: '0 0 12px var(--theme-accent)',
            }}
          />
        </div>
      )}

      {/* Orbital 3D Ring 2 */}
      {!isCompact && (
        <div
          className="absolute rounded-full orb-ring-2 pointer-events-none"
          style={{
            width: '112%',
            height: '112%',
            border: '1.5px solid rgba(var(--theme-secondary-rgb), 0.58)',
            boxShadow: '0 0 16px rgba(var(--theme-secondary-rgb), 0.3)',
            animationDuration: ringSpeed2,
            transformStyle: 'preserve-3d',
          }}
        >
          <span
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full"
            style={{
              width: px * 0.055,
              height: px * 0.055,
              background: '#f5d0fe',
              boxShadow: '0 0 12px var(--theme-secondary)',
            }}
          />
        </div>
      )}

      {/* Outer translucent glass shell */}
      <div
        className="relative w-full h-full rounded-full overflow-hidden"
        style={{
          background: coreGradient,
          boxShadow: isCompact
            ? `0 0 14px ${haloGlow}, inset -3px -4px 8px rgba(0,0,0,0.45), inset 2px 2px 6px rgba(255,255,255,0.45)`
            : `0 0 42px ${haloGlow}, 0 0 80px rgba(var(--theme-secondary-rgb), 0.28), inset -12px -14px 28px rgba(2, 6, 23, 0.72), inset 8px 10px 24px rgba(255,255,255,0.36)`,
          border: '1px solid rgba(255, 255, 255, 0.24)',
        }}
      >
        {/* Inner swirling energy caustic */}
        <div
          className="absolute inset-[-15%] opacity-55"
          style={{
            background:
              'conic-gradient(from 40deg, transparent 0deg, rgba(255,255,255,0.38) 65deg, transparent 130deg, rgba(var(--theme-accent-rgb), 0.55) 230deg, transparent 360deg)',
            filter: `blur(${isCompact ? 3 : 10}px)`,
            mixBlendMode: 'screen',
          }}
        />

        {/* Crisp glass specular highlight */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            top: '11%',
            left: '16%',
            width: '44%',
            height: '28%',
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.08) 100%)',
            transform: 'rotate(-24deg)',
            filter: `blur(${isCompact ? 0.5 : 2}px)`,
          }}
        />

        {/* Subtle bottom rim reflection */}
        <div
          className="absolute bottom-[8%] right-[14%] w-[46%] h-[22%] rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse, rgba(var(--theme-accent-rgb), 0.45) 0%, transparent 72%)',
            filter: `blur(${isCompact ? 1 : 4}px)`,
          }}
        />
      </div>
    </div>
  );
};
