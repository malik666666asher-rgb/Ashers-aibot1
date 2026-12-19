import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  showFallback?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  showFallback = true,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Never show install prompt if already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  if (!isInstallable && !isIOS && !showFallback) {
    return null;
  }

  const buttonLabel = isInstallable ? 'Install App' : isIOS ? 'Install App' : 'Install App';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-xl bg-[rgba(var(--theme-primary-rgb),0.16)] border border-[rgba(var(--theme-accent-rgb),0.32)] text-cyan-200 hover:bg-[rgba(var(--theme-primary-rgb),0.26)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0'
            : 'w-full min-h-[44px] px-4 py-2.5 flex items-center justify-center gap-2 rounded-2xl btn-neon text-sm font-semibold whitespace-nowrap'
        }
      >
        {isIOS ? (
          <Share className="w-4 h-4 shrink-0" />
        ) : (
          <Download className="w-4 h-4 shrink-0" />
        )}
        <span>{buttonLabel}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Asher AI Bot"
            className="w-full max-w-sm rounded-2xl bg-[#13161B] border border-white/[0.1] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-[#34D399] shrink-0" />
                <h3 className="text-base font-semibold text-white">
                  Install Asher AI Bot
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-zinc-300 leading-relaxed list-decimal list-inside">
                <li>
                  Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> to place <strong>Asher AI Bot</strong> on your home screen.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-zinc-300 leading-relaxed list-decimal list-inside">
                <li>
                  Open the published HTTPS website link in <strong>Google Chrome</strong> (outside any editor preview).
                </li>
                <li>
                  Tap the <strong>⋮</strong> menu in the top-right corner of Chrome.
                </li>
                <li>
                  Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) and confirm.
                </li>
              </ol>
            )}

            <p className="mt-4 text-xs text-zinc-400 leading-relaxed">
              Once installed, <strong>Asher AI Bot</strong> launches full-screen from your home screen with offline app shell support.
            </p>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#10A37F] hover:bg-[#14B88F] text-[#051410] text-sm font-semibold transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
