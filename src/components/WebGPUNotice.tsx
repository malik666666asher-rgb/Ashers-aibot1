import React from 'react';
import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';
import type { WebGPUCheckResult } from '../types/chat';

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
    <div className="w-full max-w-xl mx-auto rounded-2xl bg-[#13161B] border border-amber-500/25 p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-white">{check.title}</h2>
          <p className="mt-1.5 text-sm text-zinc-300 leading-relaxed">
            {check.message}
          </p>
        </div>
      </div>

      {check.suggestions.length > 0 && (
        <ul className="mt-4 space-y-2 text-sm text-zinc-300 border-t border-white/[0.06] pt-4">
          {check.suggestions.map((tip, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          <ShieldCheck className="w-4 h-4 text-[#10A37F] shrink-0" />
          <span>Zero cloud servers · 100% on-device</span>
        </div>
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] disabled:opacity-60 text-sm font-medium text-white transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
          <span>{retrying ? 'Checking...' : 'Check again'}</span>
        </button>
      </div>
    </div>
  );
};
