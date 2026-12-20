import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  MonitorDown,
  Share,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AIOrb } from './AIOrb';

interface InstallFirstPromptProps {
  onContinue: () => void;
}

export const INSTALL_PROMPT_DISMISSED_KEY = 'asher_install_prompt_dismissed_v1';

export function isInstallPromptDismissed(): boolean {
  try {
    return sessionStorage.getItem(INSTALL_PROMPT_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissInstallPrompt(): void {
  try {
    sessionStorage.setItem(INSTALL_PROMPT_DISMISSED_KEY, '1');
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export const InstallFirstPrompt: React.FC<InstallFirstPromptProps> = ({
  onContinue,
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstall = async () => {
    if (isInstallable) {
      setInstalling(true);
      try {
        const accepted = await install();
        if (accepted) {
          dismissInstallPrompt();
          onContinue();
        }
      } finally {
        setInstalling(false);
      }
    } else {
      setShowGuide(true);
    }
  };

  const handleSkip = () => {
    dismissInstallPrompt();
    onContinue();
  };

  const handleCopyUrl = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 1800);
      } catch {
        // Ignore
      }
      document.body.removeChild(ta);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[92] flex items-center justify-center p-4 sm:p-6 bg-[#04060e]/60 backdrop-blur-xl overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Install Asher AI Bot to Home Screen"
    >
      <div className="w-full max-w-md rounded-3xl glass-panel-strong border border-white/[0.16] p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)] space-y-5 my-auto relative">
        <button
          type="button"
          onClick={handleSkip}
          aria-label="Continue to app"
          className="absolute top-4 right-4 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center gap-3 pt-1">
          <div className="relative">
            <AIOrb size="md" state="idle" />
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--theme-accent)]">
              First step · Home Screen App
            </p>
            <h1
              className="text-2xl sm:text-[26px] font-extrabold tracking-tight gradient-text"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Install Asher AI Bot
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xs mx-auto">
              Add Asher AI Bot to your home screen first for instant full-screen launch and offline access.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-2.5 text-center space-y-1">
            <Smartphone className="w-4 h-4 text-[var(--theme-accent)] mx-auto" />
            <p className="text-[11px] font-medium text-slate-200 leading-tight">
              Home Screen Icon
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-2.5 text-center space-y-1">
            <WifiOff className="w-4 h-4 text-emerald-300 mx-auto" />
            <p className="text-[11px] font-medium text-slate-200 leading-tight">
              Offline Ready
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-2.5 text-center space-y-1">
            <ShieldCheck className="w-4 h-4 text-violet-300 mx-auto" />
            <p className="text-[11px] font-medium text-slate-200 leading-tight">
              Private Local AI
            </p>
          </div>
        </div>

        {showGuide && (
          <div className="rounded-2xl bg-white/[0.05] border border-white/[0.12] p-4 space-y-3 text-left">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              {isIOS || isAndroid ? (
                <Smartphone className="w-4 h-4 text-[var(--theme-accent)]" />
              ) : (
                <MonitorDown className="w-4 h-4 text-[var(--theme-accent)]" />
              )}
              <span>How to add to your home screen</span>
            </div>

            {isInIframe && (
              <div className="rounded-xl bg-amber-500/12 border border-amber-400/25 p-2.5 text-[11px] text-amber-100 leading-relaxed space-y-2">
                <p>
                  Direct install prompts are blocked inside an embedded preview frame. Copy the app link and open it in your browser to install.
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyUrl()}
                  className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/30 text-[11px] font-semibold text-amber-50 transition-colors"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Link copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy app link</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {isIOS ? (
              <ol className="space-y-1.5 text-xs text-slate-200 leading-relaxed list-decimal list-inside">
                <li>Open in <strong>Safari</strong> on your iPhone or iPad.</li>
                <li>Tap the <strong>Share</strong> icon in the toolbar.</li>
                <li>Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
              </ol>
            ) : isAndroid ? (
              <ol className="space-y-1.5 text-xs text-slate-200 leading-relaxed list-decimal list-inside">
                <li>Open in <strong>Chrome</strong> or <strong>Edge</strong>.</li>
                <li>Tap the <strong>⋮</strong> menu in the top-right corner.</li>
                <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
              </ol>
            ) : (
              <ol className="space-y-1.5 text-xs text-slate-200 leading-relaxed list-decimal list-inside">
                <li>Open in <strong>Chrome</strong> or <strong>Edge</strong>.</li>
                <li>Click the <strong>Install</strong> icon inside the address bar.</li>
                <li>Confirm to launch Asher AI Bot as an app.</li>
              </ol>
            )}
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={installing}
            onClick={() => void handleInstall()}
            className="w-full min-h-[50px] px-5 py-3 flex items-center justify-center gap-2.5 rounded-2xl btn-neon text-sm font-bold tracking-tight disabled:opacity-60"
          >
            {isIOS ? (
              <Share className="w-4 h-4 shrink-0" />
            ) : (
              <Download className="w-4 h-4 shrink-0" />
            )}
            <span>
              {installing
                ? 'Opening installer…'
                : isInstallable
                  ? 'Install Asher AI Bot'
                  : 'Add to Home Screen'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleSkip}
            className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-center gap-2 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-sm font-medium text-slate-200 transition-colors"
          >
            <span>Continue to App</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1.5">
          <Sparkles className="w-3 h-3 text-[var(--theme-accent)]" />
          <span>Free · Zero API keys · Works offline once installed</span>
        </p>
      </div>
    </div>
  );
};
