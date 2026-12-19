import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  MonitorDown,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  iconOnly?: boolean;
  showFallback?: boolean;
  showInstalledState?: boolean;
  label?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  iconOnly = false,
  showFallback = true,
  showInstalledState = false,
  label,
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    if (!showInstalledState) return null;
    return (
      <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3 py-1.5 text-xs font-medium text-emerald-200">
        <Check className="w-3.5 h-3.5 shrink-0" />
        <span>Installed on home screen</span>
      </div>
    );
  }

  if (!isInstallable && !isIOS && !showFallback) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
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

  const buttonText = label ?? (compact ? 'Install' : 'Install App (Home Screen)');

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Install Asher AI Bot on your home screen"
        aria-label="Install Asher AI Bot on your home screen"
        className={
          iconOnly
            ? 'min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-[var(--theme-accent)] hover:bg-white/[0.08] transition-colors shrink-0'
            : compact
              ? 'min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-xl bg-[rgba(var(--theme-primary-rgb),0.18)] border border-[rgba(var(--theme-accent-rgb),0.38)] text-cyan-100 hover:bg-[rgba(var(--theme-primary-rgb),0.28)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0'
              : 'w-full min-h-[44px] px-4 py-2.5 flex items-center justify-center gap-2 rounded-2xl btn-neon text-sm font-semibold whitespace-nowrap'
        }
      >
        {isIOS ? (
          <Share className="w-4 h-4 shrink-0" />
        ) : (
          <Download className="w-4 h-4 shrink-0" />
        )}
        {!iconOnly && <span>{buttonText}</span>}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Asher AI Bot"
            className="w-full max-w-md rounded-3xl glass-panel-strong p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-[rgba(var(--theme-primary-rgb),0.18)] border border-[rgba(var(--theme-accent-rgb),0.35)] flex items-center justify-center text-[var(--theme-accent)] shrink-0">
                  {isIOS || isAndroid ? (
                    <Smartphone className="w-5 h-5" />
                  ) : (
                    <MonitorDown className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3
                    className="text-base font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Add Asher AI Bot to Home Screen
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Full-screen app with offline shell support
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.08]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInIframe && (
              <div className="rounded-2xl bg-amber-500/12 border border-amber-400/25 p-3 text-xs text-amber-100 leading-relaxed space-y-2">
                <p>
                  Browser install prompts are blocked inside an embedded preview frame. Copy the published link and open it directly in your browser to install.
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyUrl()}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/30 text-xs font-semibold text-amber-50 transition-colors"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Link copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy app link</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-slate-200 leading-relaxed list-decimal list-inside">
                <li>
                  Open this page in <strong>Safari</strong> on iPhone or iPad.
                </li>
                <li>
                  Tap the <strong>Share</strong> icon in the toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> — <strong>Asher AI Bot</strong> appears on your home screen.
                </li>
              </ol>
            ) : isAndroid ? (
              <ol className="space-y-2.5 text-sm text-slate-200 leading-relaxed list-decimal list-inside">
                <li>
                  Open this HTTPS link in <strong>Google Chrome</strong> (or Edge).
                </li>
                <li>
                  Tap the <strong>⋮</strong> menu in the top-right corner.
                </li>
                <li>
                  Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </li>
                <li>
                  Confirm <strong>Install</strong> to place <strong>Asher AI Bot</strong> on your home screen.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-slate-200 leading-relaxed list-decimal list-inside">
                <li>
                  Open this HTTPS link in <strong>Chrome</strong> or <strong>Edge</strong>.
                </li>
                <li>
                  Click the <strong>Install</strong> icon inside the right side of the address bar (or menu → <strong>Install Asher AI Bot</strong>).
                </li>
                <li>
                  Confirm to launch it in its own standalone window.
                </li>
              </ol>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="min-h-[42px] px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-colors"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                    <span className="text-emerald-200">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex-1 min-h-[42px] px-4 rounded-xl btn-neon text-sm font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
