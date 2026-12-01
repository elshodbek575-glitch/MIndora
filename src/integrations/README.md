# Integrations

Feature code never imports a vendor SDK directly; the adapters below wrap them.

## Current

| Integration | Where it lives | Notes |
| --- | --- | --- |
| Firebase (Auth, Firestore, Storage, Functions, App Check) | `src/lib/firebase.ts`, `src/services/firebase/` | Modular SDK, typed mappers, env via `VITE_FIREBASE_*` |
| OpenRouter (AI, Step 3) | `functions/src/ai.ts` | Server-side only; secret `OPENROUTER_API_KEY`; free model only |

## Planned

| Integration | Where it will live | Notes |
| --- | --- | --- |
| PWA / offline | `integrations/pwa/` | `vite-plugin-pwa`, service worker, install prompt; do not cache private data |
| Tauri (desktop) | `src-tauri/` | Uses the same relative `base` build output; replace browser storage adapters |
| Capacitor (mobile) | `capacitor.config.ts` | Firebase JS SDK works in the WebView; test safe-area insets |

## Architecture constraints already respected

- Vite `base: "./"` so assets resolve from a packaged shell as well as a web host.
- All data access is behind `src/services`, never inside presentational components.
- Storage access is wrapped (`useLocalStorage`) so native shells can swap the implementation.
- No Node-only APIs in browser code; no secrets in the client.
- Layout uses fluid widths and `viewport-fit=cover`, with reduced-motion and focus styles in place.
