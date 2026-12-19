/**
 * Google Identity Services (GIS) configuration for Asher AI Bot.
 *
 * WHERE TO CONFIGURE YOUR GOOGLE OAUTH CLIENT ID:
 * 1. Recommended (Vite / GitHub Pages Actions):
 *    Set `VITE_GOOGLE_CLIENT_ID` in `.env` (for local dev) or as a GitHub
 *    repository secret named `VITE_GOOGLE_CLIENT_ID` (for GitHub Pages builds).
 * 2. Direct fallback for static manual edits:
 *    Replace the placeholder string below with your Web OAuth Client ID from
 *    Google Cloud Console (https://console.cloud.google.com/apis/credentials).
 *
 * IMPORTANT:
 * - Only use a PUBLIC Web OAuth Client ID (ends with `.apps.googleusercontent.com`).
 * - NEVER put a Google Client Secret anywhere in frontend code or GitHub Pages.
 * - Guest Mode works 100% without configuring Google Sign-In.
 */
export const GOOGLE_CLIENT_ID_PLACEHOLDER =
  'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com';

export function getGoogleClientId(): string {
  const envVal =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)
      : undefined;
  return (envVal ?? '').trim() || GOOGLE_CLIENT_ID_PLACEHOLDER;
}

export function isGoogleClientIdConfigured(): boolean {
  const id = getGoogleClientId();
  return (
    Boolean(id) &&
    id !== GOOGLE_CLIENT_ID_PLACEHOLDER &&
    id.endsWith('.apps.googleusercontent.com') &&
    !id.includes('YOUR_GOOGLE_CLIENT_ID')
  );
}
