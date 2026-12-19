# Asher AI Bot

**Asher AI Bot** is a private, mobile-first Progressive Web App (PWA) AI chatbot that runs **100% locally in your browser** using **@mlc-ai/web-llm** and **WebGPU**.

- **Zero AI API keys, zero paid APIs, zero cloud AI servers, zero credits.**
- **Premium Authentication Screen:** Enter instantly with **Continue as Guest** (no registration or personal data required), or enable optional **Continue with Google** using Google Identity Services (client-side profile display only; no tokens or passwords stored).
- **Universal Multilingual Intelligence:** Automatically understands and mirrors English, Urdu (`اردو`, RTL), informal Roman Urdu, Hindi, Hinglish, **mixed-language code-switching**, and other languages supported by the chosen local model — with manual response-language override and mid-chat switching.
- **Created by Asher abbas.**
- Saves chat history locally in `localStorage` and workspace data (notes, bookmarks, prompt templates, calculator history) in IndexedDB.
- Caches downloaded AI models inside the browser for offline chatting after the first load.
- Ready for **GitHub Pages**, **Cloudflare Pages**, and installable on Android, iOS, and desktop.

## How to Download This Project as a ZIP File

### Method 1: Push to GitHub, then Download ZIP
1. Use the **GitHub** button in AI Studio to export/sync this project to a GitHub repository.
2. Open your repository on GitHub.
3. Click the green **Code** button.
4. Click **Download ZIP**.

### Method 2: AI Studio Export
1. In the AI Studio workspace toolbar, open the project menu (or **Export** / **Download** option) if available in your view.
2. Save the project archive to your computer and extract it.

Once extracted, run locally with:
```bash
npm install
npm run dev
```

## Deploy Free on GitHub Pages (Included Workflow)

This repository is preconfigured for GitHub Pages subpath hosting (`base: './'`, relative icon/manifest URLs, `public/.nojekyll`, `public/404.html`, and an automated GitHub Actions workflow at `.github/workflows/deploy-pages.yml`).

1. Push this project to a GitHub repository (using the **GitHub** button in AI Studio or `git push`).
2. In your GitHub repo, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Push to the `main` branch (or open **Actions → Deploy Asher AI Bot to GitHub Pages → Run workflow**).
5. Name your repository **`asher-aibot`** so your live HTTPS app is available at:
   `https://<your-username>.github.io/asher-aibot/`

No API keys, secrets, or paid services are needed.

## Deploy Free on Cloudflare Pages

1. Push this project to GitHub (recommended repo name: `asher-aibot`).
2. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Configure:
   - **Project name:** `asher-aibot` (live URL: `https://asher-aibot.pages.dev`)
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Click **Save and Deploy**.

Included Cloudflare Pages files:
- `public/_redirects` — SPA fallback (`/* /index.html 200`)
- `public/_headers` — Proper caching headers for `/sw.js`, `/manifest.webmanifest`, and immutable `/assets/*`

## Project Structure

- `package.json` — Scripts and dependencies (`@mlc-ai/web-llm`, `react`, `react-markdown`, `vite-plugin-pwa`, Tailwind CSS)
- `vite.config.ts` — Vite config with `base: './'`, PWA manifest generation, and Workbox service worker config (`sw.js`)
- `index.html` — App entry point with relative icon paths, dark theme meta tags, and Urdu/English font imports
- `public/` — App icons (`icon.svg`, `apple-touch-icon.png`, `pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`), `.nojekyll`, `404.html`, `_redirects`, and `_headers`
- `.github/workflows/deploy-pages.yml` — Automated free GitHub Pages deployment
- `src/config/models.ts` — Verified small WebLLM model IDs
- `src/config/languages.ts` — Strict English / Urdu / Roman Urdu detection and prompts
- `src/services/webllm.ts` — Local WebLLM engine (`CreateMLCEngine`), streaming, caching, and interrupt handling
- `src/services/webgpu.ts` — WebGPU compatibility checker and troubleshooting guidance
- `src/services/storage.ts` — Local chat history and settings persistence (`localStorage`)
- `src/components/` — Mobile-first chat UI, Markdown renderer, model drawer, sidebar, and PWA install prompt

> **Note:** On `npm run build`, `vite-plugin-pwa` automatically generates `dist/manifest.webmanifest` and `dist/sw.js` (plus Workbox runtime) with relative paths ready for GitHub Pages and Cloudflare Pages. No Gemini API, OpenAI API, or cloud backend is called anywhere in `src/`.

## Four-Mode Local AI System

All model IDs are verified against the installed `@mlc-ai/web-llm` package (`prebuiltAppConfig.model_list`). Only the mode you choose is downloaded, and large downloads (~500 MB+) ask for confirmation first. Each mode applies real WebLLM inference settings (`max_tokens`, context history slice, `top_p`, temperature scaling, and `frequency_penalty`).

| Mode | Model | WebLLM Model ID | Approx. Download / VRAM | Tuning & Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Normal** | Llama 3.2 · 1B (`q4f16`) | `Llama-3.2-1B-Instruct-q4f16_1-MLC` | ~650 MB / ~879 MB | Balanced speed & quality (`768 tok · 16 msg context`) |
| **Fast** | Gemma 3 · 1B (`q4f16`) | `gemma3-1b-it-q4f16_1-MLC` | ~560 MB / ~711 MB | Faster generation, lower overhead (`512 tok · 10 msg context`) |
| **Ultra** | SmolLM2 · 360M (`q4f16`) | `SmolLM2-360M-Instruct-q4f16_1-MLC` | ~230 MB / ~376 MB | Max practical speed, requires `shader-f16` (`384 tok · 8 msg context`) |
| **Ultra Fast** | SmolLM2 · 135M (`fp16`) | `SmolLM2-135M-Instruct-q0f16-MLC` | ~270 MB / ~360 MB | Smallest verified model, lowest latency, requires `shader-f16` (`256 tok · 6 msg context`) |

## Browser Requirements (WebGPU)

- **Android:** Google Chrome 121+ or Microsoft Edge (Android 12+ recommended)
- **Desktop:** Chrome 113+, Edge 113+, or Brave with Hardware Acceleration enabled
- **iOS:** iOS 18+ Safari (enable WebGPU under Safari Settings → Advanced → Feature Flags if needed)

## Installing Asher AI Bot on Android

1. Open your deployed HTTPS URL (GitHub Pages or Cloudflare Pages) in **Chrome for Android**.
2. Tap **Install App** inside the app (or Chrome's menu → **Install app / Add to Home screen**).
3. Launch Asher AI Bot directly from your home screen in standalone mode.

## Optional Setup: Google Sign-In (Google Identity Services)

Guest Mode works **immediately with zero setup**. To enable the real **Continue with Google** button:

1. Open [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials).
2. Create an **OAuth 2.0 Client ID** with application type **Web application**.
3. Under **Authorized JavaScript origins**, add your exact origin(s):
   - Local development: `http://localhost:3000`
   - GitHub Pages: `https://<your-username>.github.io`
   - Cloudflare Pages: `https://asher-aibot.pages.dev`
4. Copy the generated Client ID (ends with `.apps.googleusercontent.com` — **never** use a client secret in frontend code).
5. Configure it in **one** of these places:
   - Local `.env` file: `VITE_GOOGLE_CLIENT_ID=<your-client-id>`
   - GitHub Actions: Repository **Settings → Secrets and variables → Actions** → add `VITE_GOOGLE_CLIENT_ID`
   - Direct static edit: replace `GOOGLE_CLIENT_ID_PLACEHOLDER` in `src/config/auth.ts`

> **Privacy note:** Google Sign-In runs purely client-side and requests only basic profile display information (name and picture). Raw Google tokens and passwords are **never** stored in `localStorage`, and chat history stays strictly on this device (no cross-device cloud sync without a backend).

## Privacy

- All conversations stay strictly in your browser's `localStorage` and IndexedDB.
- All AI inference runs on your device GPU via WebGPU and `@mlc-ai/web-llm`.
- No paid AI APIs, no tracking, no backend server, and Guest Mode requires no login.
- Created by **Asher abbas**.
