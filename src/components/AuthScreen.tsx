import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HardDrive,
  Info,
  Loader2,
  ShieldCheck,
  Sparkles,
  UserRound,
  WifiOff,
} from 'lucide-react';
import {
  getGoogleClientId,
  GOOGLE_CLIENT_ID_PLACEHOLDER,
  isGoogleClientIdConfigured,
} from '../config/auth';
import {
  createGuestSession,
  loadGoogleIdentityServices,
  parseGoogleProfileFromCredential,
  type AuthSession,
} from '../services/auth';
import { AIOrb } from './AIOrb';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthScreenProps {
  isOnline: boolean;
  onAuthenticated: (session: AuthSession) => void;
  existingGuestAvailable?: boolean;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  isOnline,
  onAuthenticated,
  existingGuestAvailable = false,
}) => {
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const clientIdConfigured = isGoogleClientIdConfigured();
  const configuredId = getGoogleClientId();

  const [gisStatus, setGisStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    clientIdConfigured ? (isOnline ? 'loading' : 'error') : 'idle'
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [showSetupGuide, setShowSetupGuide] = useState(false);

  const currentOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://<your-username>.github.io';

  useEffect(() => {
    if (!clientIdConfigured) {
      setGisStatus('idle');
      return;
    }
    if (!isOnline) {
      setGisStatus('error');
      setAuthError(
        'You are offline. Google Sign-In needs internet — use Continue as Guest to enter immediately.'
      );
      return;
    }

    let active = true;
    setGisStatus('loading');
    setAuthError(null);

    loadGoogleIdentityServices()
      .then((api) => {
        if (!active) return;
        api.initialize({
          client_id: configuredId,
          callback: (response) => {
            try {
              const profile = parseGoogleProfileFromCredential(response.credential);
              onAuthenticated(profile);
            } catch (err) {
              setAuthError(
                err instanceof Error ? err.message : 'Google Sign-In failed. Please try again.'
              );
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
          context: 'use',
          ux_mode: 'popup',
        });

        if (googleBtnRef.current) {
          googleBtnRef.current.innerHTML = '';
          const containerWidth = Math.min(340, Math.max(220, googleBtnRef.current.offsetWidth || 280));
          api.renderButton(googleBtnRef.current, {
            type: 'standard',
            theme: 'filled_black',
            size: 'large',
            text: 'continue_with',
            shape: 'pill',
            logo_alignment: 'left',
            width: containerWidth,
          });
        }
        setGisStatus('ready');
      })
      .catch((err) => {
        if (!active) return;
        setGisStatus('error');
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Unable to load Google Identity Services right now.'
        );
      });

    return () => {
      active = false;
    };
  }, [clientIdConfigured, configuredId, isOnline, onAuthenticated]);

  const handleGuestEnter = () => {
    onAuthenticated(createGuestSession());
  };

  return (
    <div className="fixed inset-0 z-[85] flex flex-col items-center justify-center overflow-y-auto px-4 py-8 sm:p-6">
      {/* Subtle scrim so the live 3D glass background glows right through */}
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(56,189,248,0.14),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(139,92,246,0.16),transparent_50%),rgba(5,8,20,0.62)] backdrop-blur-[6px]"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-[920px] my-auto space-y-6">
        {/* Top brand hero */}
        <div className="flex flex-col items-center text-center gap-3.5 msg-enter">
          <div className="relative">
            <AIOrb size="xl" state="idle" />
          </div>

          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--theme-accent)] tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Private On-Device AI · Zero Paid APIs</span>
            </div>
            <h1
              className="text-3xl sm:text-5xl font-bold tracking-tight gradient-text leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Asher AI Bot
            </h1>
            <p className="text-sm sm:text-base text-slate-300/90 max-w-md mx-auto leading-relaxed">
              Your futuristic local-first assistant with multilingual intelligence, AK companion, and offline workspace.
            </p>
          </div>
        </div>

        {/* Equal-prominence two-option glass grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {/* Option 1: Continue as Guest */}
          <section className="glass-panel-strong rounded-3xl p-6 flex flex-col justify-between gap-5 border border-cyan-400/20 hover:border-cyan-400/40 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="h-11 w-11 rounded-2xl bg-[rgba(var(--theme-primary-rgb),0.16)] border border-[rgba(var(--theme-accent-rgb),0.3)] flex items-center justify-center text-[var(--theme-accent)]">
                  <UserRound className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium text-emerald-300">
                  Instant · No setup
                </span>
              </div>

              <div>
                <h2
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Continue as Guest
                </h2>
                <p className="text-xs sm:text-sm text-slate-300/90 mt-1 leading-relaxed">
                  Open the chatbot immediately without registration, email, or password. Every local AI mode and offline tool works in Guest mode.
                </p>
              </div>

              <ul className="space-y-1.5 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <HardDrive className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />
                  <span>Chats &amp; notes saved locally in this browser</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>Zero personal info required — works offline too</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={handleGuestEnter}
              className="w-full min-h-[48px] px-5 rounded-full btn-neon font-semibold text-sm flex items-center justify-center gap-2"
            >
              <span>{existingGuestAvailable ? 'Continue as Guest' : 'Enter as Guest'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>

          {/* Option 2: Continue with Google */}
          <section className="glass-panel-strong rounded-3xl p-6 flex flex-col justify-between gap-5 border border-violet-400/20 hover:border-violet-400/40 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="h-11 w-11 rounded-2xl bg-white/[0.08] border border-white/[0.16] flex items-center justify-center">
                  {/* Official Google "G" mark */}
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.8-.07-1.57-.2-2.3H12v4.36h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.67Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.3v3.1A12 12 0 0 0 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l3.99-3.1Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.76 0 3.34.6 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.6l3.99 3.1C6.23 6.86 8.88 4.75 12 4.75Z"
                    />
                  </svg>
                </div>
                <span className="text-[11px] font-medium text-violet-200">
                  Google Identity Services
                </span>
              </div>

              <div>
                <h2
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Continue with Google
                </h2>
                <p className="text-xs sm:text-sm text-slate-300/90 mt-1 leading-relaxed">
                  Show your Google name and profile picture inside the app. Requests only basic profile info — no passwords or tokens are saved.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {clientIdConfigured ? (
                <>
                  {!isOnline && (
                    <div className="flex items-start gap-2 rounded-2xl bg-amber-500/12 border border-amber-400/25 px-3.5 py-2.5 text-xs text-amber-100">
                      <WifiOff className="w-4 h-4 shrink-0 text-amber-300 mt-0.5" />
                      <span>Offline — connect to the internet to sign in with Google.</span>
                    </div>
                  )}

                  {gisStatus === 'loading' && (
                    <div className="min-h-[44px] flex items-center justify-center gap-2 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs text-slate-200">
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--theme-accent)]" />
                      <span>Loading Google Sign-In…</span>
                    </div>
                  )}

                  {/* Official Google Identity Services button mounts here */}
                  <div
                    ref={googleBtnRef}
                    className={`flex justify-center min-h-[44px] ${gisStatus === 'ready' ? 'opacity-100' : 'hidden'}`}
                  />

                  {authError && (
                    <div className="flex items-start gap-2 rounded-2xl bg-rose-500/12 border border-rose-400/25 px-3.5 py-2.5 text-xs text-rose-100">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-300 mt-0.5" />
                      <span className="leading-relaxed">{authError}</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-2.5">
                  <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 p-3 text-xs text-amber-100 flex items-start gap-2">
                    <Info className="w-4 h-4 shrink-0 text-amber-300 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">Google Client ID not configured yet</div>
                      <p className="text-[11px] text-amber-100/85 leading-relaxed">
                        Set <code className="font-mono text-cyan-200">VITE_GOOGLE_CLIENT_ID</code> to enable the real Google button. Guest mode works right now.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowSetupGuide((v) => !v)}
                    className="w-full min-h-[40px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span>Where to configure Google Client ID</span>
                    {showSetupGuide ? (
                      <ChevronUp className="w-4 h-4 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0" />
                    )}
                  </button>

                  {showSetupGuide && (
                    <div className="rounded-2xl bg-black/45 border border-white/[0.1] p-3.5 space-y-2 text-[11px] text-slate-300 leading-relaxed">
                      <ol className="list-decimal pl-4 space-y-1">
                        <li>
                          Open{' '}
                          <a
                            href="https://console.cloud.google.com/apis/credentials"
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-[var(--theme-accent)] underline"
                          >
                            Google Cloud Credentials
                            <ExternalLink className="w-3 h-3" />
                          </a>{' '}
                          and create a <strong>Web application</strong> OAuth Client ID.
                        </li>
                        <li>
                          Add Authorized JavaScript origins: <code className="font-mono text-white">{currentOrigin}</code> and <code className="font-mono text-white">http://localhost:3000</code>.
                        </li>
                        <li>
                          Replace <code className="font-mono text-amber-200 break-all">{GOOGLE_CLIENT_ID_PLACEHOLDER}</code> in <code className="font-mono text-white">.env</code> (<code className="font-mono text-cyan-200">VITE_GOOGLE_CLIENT_ID</code>), GitHub repository Secrets, or <code className="font-mono text-white">src/config/auth.ts</code>.
                        </li>
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Skip shortcut, Install App & honest local-only privacy notice */}
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleGuestEnter}
              className="text-xs font-medium text-slate-300 hover:text-[var(--theme-accent)] underline underline-offset-4 transition-colors min-h-[38px] px-3"
            >
              Skip sign-in and open Asher AI Bot
            </button>
            <PWAInstallButton compact label="Add to Home Screen" showInstalledState />
          </div>
          <p className="text-[11px] text-slate-400 max-w-lg leading-relaxed">
            Your chat history and notes stay saved <strong>only on this device</strong> (IndexedDB &amp; localStorage). Google Sign-In displays your profile locally and does not sync chats across devices.
          </p>
        </div>
      </div>
    </div>
  );
};
