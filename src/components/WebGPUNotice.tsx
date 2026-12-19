import React from 'react';
import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';
import type { WebGPUCheckResult } from '../types/chat';
import { AIOrb } from './AIOrb';

interface WebGPUNoticeProps {
  check: WebGPUCheckResult;
  onRetry: () => void;
  retrying?: boolean;
}

export const WebGPUNotice: React.FC<WebGPUNoticeProps> = ({
  check,
  onRetry,
  retrying = false,
}) => {
  return (
    <div className="w-full max-w-xl mx-auto glass-panel-strong rounded-3xl p-6 sm:p-7 space-y-5">
      <div className="flex flex-col items-center text-center gap-3">
        <AIOrb size="md" state="error" />
        <div className="inline-flex items-center gap-2 text-amber-300 text-xs font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>WebGPU Check</span>
        </div>
        <h2
          className="text-xl font-bold text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {check.title}
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed max-w-md">
          {check.message}
        </p>
      </div>

      {check.suggestions.length > 0 && (
        <ul className="space-y-2.5 text-sm text-slate-200 border-t border-white/[0.08] pt-4">
          {check.suggestions.map((tip, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-[var(--theme-accent)] shrink-0" />
          <span>Zero cloud servers · 100% on-device</span>
        </div>
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="min-h-[44px] px-5 inline-flex items-center gap-2 rounded-xl btn-neon text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
          <span>{retrying ? 'Checking…' : 'Check again'}</span>
        </button>
      </div>
    </div>
  );
};
