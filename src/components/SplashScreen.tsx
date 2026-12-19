import React, { useEffect, useState } from 'react';
import { AIOrb } from './AIOrb';

export const SplashScreen: React.FC = () => {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'gone'>('visible');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPhase('gone');
      return;
    }

    const fadeTimer = window.setTimeout(() => setPhase('fading'), 420);
    const doneTimer = window.setTimeout(() => setPhase('gone'), 740);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'gone') return null;

  return (
    <div
      aria-hidden="true"
      style={{ background: 'linear-gradient(145deg, #050814 0%, #090d22 55%, #050814 100%)' }}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center transition-opacity duration-300 ease-out pointer-events-none ${
        phase === 'fading' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-6">
        <AIOrb size="lg" state="generating" />
        <div className="text-center">
          <div
            className="text-2xl font-bold tracking-tight gradient-text"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Asher AI Bot
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            On-Device Neural Assistant · English · اردو · Roman Urdu
          </p>
        </div>
        <div className="h-1.5 w-36 overflow-hidden rounded-full bg-white/[0.08] shimmer-bar">
          <div
            className={`h-full w-full origin-left transition-transform duration-500 ease-out ${
              phase === 'fading' ? 'scale-x-100' : 'scale-x-[0.4]'
            }`}
            style={{
              background: 'linear-gradient(90deg, var(--theme-accent), var(--theme-secondary))',
            }}
          />
        </div>
      </div>
    </div>
  );
};
