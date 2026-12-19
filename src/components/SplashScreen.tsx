import React, { useEffect, useState } from 'react';
import { Logo } from './Logo';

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

    const fadeTimer = window.setTimeout(() => setPhase('fading'), 380);
    const doneTimer = window.setTimeout(() => setPhase('gone'), 680);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'gone') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0B0D10] transition-opacity duration-300 ease-out pointer-events-none ${
        phase === 'fading' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4">
        <Logo size={68} className="shadow-2xl rounded-2xl" />
        <div className="text-center">
          <div
            className="text-xl font-bold tracking-tight text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Asher AI Bot
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Private local AI · English · اردو · Roman Urdu
          </p>
        </div>
        <div className="mt-2 h-1 w-28 overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className={`h-full w-full bg-[#10A37F] origin-left transition-transform duration-500 ease-out ${
              phase === 'fading' ? 'scale-x-100' : 'scale-x-[0.35]'
            }`}
          />
        </div>
      </div>
    </div>
  );
};
