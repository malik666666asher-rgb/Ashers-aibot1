import { getGoogleClientId, isGoogleClientIdConfigured } from '../config/auth';

export type AuthMode = 'guest' | 'google';

/**
 * Non-sensitive display-only session metadata.
 * Raw Google ID tokens (JWTs), OAuth access tokens, and passwords are NEVER
 * persisted to localStorage, sessionStorage, or IndexedDB.
 */
export interface AuthSession {
  mode: AuthMode;
  name: string;
  givenName?: string;
  email?: string;
  picture?: string;
  signedInAt: number;
}

const AUTH_SESSION_STORAGE_KEY = 'asher_ai_bot_auth_profile_v1';
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

export interface GoogleCredentialResponse {
  credential?: string;
  select_by?: string;
}

interface GoogleIdApi {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    context?: 'signin' | 'signup' | 'use';
    ux_mode?: 'popup';
    use_fedcm_for_prompt?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      logo_alignment?: 'left' | 'center';
      width?: number;
    }
  ) => void;
  disableAutoSelect: () => void;
  cancel: () => void;
  revoke: (hint: string, callback?: (done: { successful: boolean; error?: string }) => void) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleIdApi;
      };
    };
  }
}

let gisLoadPromise: Promise<GoogleIdApi> | null = null;

function isSafeHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function loadSavedAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (parsed.mode === 'guest') {
      return {
        mode: 'guest',
        name: 'Guest',
        signedInAt: typeof parsed.signedInAt === 'number' ? parsed.signedInAt : Date.now(),
      };
    }
    if (parsed.mode === 'google' && typeof parsed.name === 'string' && parsed.name.trim()) {
      return {
        mode: 'google',
        name: parsed.name.trim().slice(0, 120),
        givenName:
          typeof parsed.givenName === 'string' ? parsed.givenName.trim().slice(0, 80) : undefined,
        email: typeof parsed.email === 'string' ? parsed.email.trim().slice(0, 160) : undefined,
        picture: isSafeHttpsUrl(parsed.picture) ? parsed.picture : undefined,
        signedInAt: typeof parsed.signedInAt === 'number' ? parsed.signedInAt : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      return;
    }
    // Strictly whitelist non-sensitive display fields (never store any token/JWT/password)
    const clean: AuthSession =
      session.mode === 'guest'
        ? {
            mode: 'guest',
            name: 'Guest',
            signedInAt: session.signedInAt,
          }
        : {
            mode: 'google',
            name: session.name.trim().slice(0, 120),
            givenName: session.givenName?.trim().slice(0, 80),
            email: session.email?.trim().slice(0, 160),
            picture: isSafeHttpsUrl(session.picture) ? session.picture : undefined,
            signedInAt: session.signedInAt,
          };
    localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage errors (e.g. private browsing)
  }
}

export function createGuestSession(): AuthSession {
  return {
    mode: 'guest',
    name: 'Guest',
    signedInAt: Date.now(),
  };
}

/**
 * Loads the official Google Identity Services library on demand.
 * Never loaded when offline or when a user chooses Guest mode.
 */
export function loadGoogleIdentityServices(): Promise<GoogleIdApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In is only available in a browser.'));
  }
  const existing = window.google?.accounts?.id;
  if (existing) {
    return Promise.resolve(existing);
  }
  if (!navigator.onLine) {
    return Promise.reject(
      new Error('You are offline. Connect to the internet to use Google Sign-In, or continue as Guest.')
    );
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<GoogleIdApi>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );

    const handleReady = () => {
      const api = window.google?.accounts?.id;
      if (api) {
        resolve(api);
      } else {
        gisLoadPromise = null;
        reject(new Error('Google Identity Services loaded, but the Sign-In API was unavailable.'));
      }
    };

    const handleError = () => {
      gisLoadPromise = null;
      reject(
        new Error(
          'Could not load Google Identity Services. Check your internet connection or ad blocker, or continue as Guest.'
        )
      );
    };

    if (existingScript) {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts.id);
        return;
      }
      existingScript.addEventListener('load', handleReady, { once: true });
      existingScript.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.addEventListener('load', handleReady, { once: true });
    script.addEventListener('error', handleError, { once: true });
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

function decodeBase64UrlUtf8(segment: string): string {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

/**
 * Decodes only basic public profile fields from a Google Identity Services ID
 * token in memory, validates core client-side claims, and discards the raw JWT.
 *
 * NOTE: Because Asher AI Bot has no backend server (zero-cost static/GitHub Pages),
 * cryptographic signature verification against Google's JWKS is not performed on
 * a server. Do NOT grant server privileges from client-decoded claims.
 */
export function parseGoogleProfileFromCredential(credential?: string): AuthSession {
  if (!credential || typeof credential !== 'string') {
    throw new Error('Google Sign-In did not return a credential. Please try again.');
  }
  const parts = credential.split('.');
  if (parts.length !== 3) {
    throw new Error('Received an invalid Google credential format.');
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(decodeBase64UrlUtf8(parts[1])) as Record<string, unknown>;
  } catch {
    throw new Error('Could not read the basic profile from Google Sign-In.');
  }

  const clientId = getGoogleClientId();
  const iss = typeof payload.iss === 'string' ? payload.iss : '';
  const aud = typeof payload.aud === 'string' ? payload.aud : '';
  const exp = typeof payload.exp === 'number' ? payload.exp : 0;

  if (iss !== 'https://accounts.google.com' && iss !== 'accounts.google.com') {
    throw new Error('Unexpected credential issuer from Google Sign-In.');
  }
  if (!isGoogleClientIdConfigured() || aud !== clientId) {
    throw new Error(
      'Google credential audience mismatch. Verify VITE_GOOGLE_CLIENT_ID matches your Google Cloud OAuth Client ID.'
    );
  }
  if (exp > 0 && exp * 1000 < Date.now() - 60_000) {
    throw new Error('The Google Sign-In credential has expired. Please sign in again.');
  }

  const name =
    typeof payload.name === 'string' && payload.name.trim()
      ? payload.name.trim().slice(0, 120)
      : typeof payload.given_name === 'string' && payload.given_name.trim()
        ? payload.given_name.trim().slice(0, 80)
        : '';

  if (!name) {
    throw new Error('Google did not share basic profile name information.');
  }

  return {
    mode: 'google',
    name,
    givenName:
      typeof payload.given_name === 'string' ? payload.given_name.trim().slice(0, 80) : undefined,
    email: typeof payload.email === 'string' ? payload.email.trim().slice(0, 160) : undefined,
    picture: isSafeHttpsUrl(payload.picture) ? payload.picture : undefined,
    signedInAt: Date.now(),
  };
}

export function signOutGoogleClient(emailHint?: string): void {
  try {
    const api = window.google?.accounts?.id;
    if (api) {
      api.disableAutoSelect();
      api.cancel();
      if (emailHint && isGoogleClientIdConfigured()) {
        api.revoke(emailHint, () => undefined);
      }
    }
  } catch {
    // Best-effort client-side cleanup
  }
}
