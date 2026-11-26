# Integrations

Step 1 ships no external service integrations. This folder is reserved for the adapters
that will be added later, so feature code never imports a vendor SDK directly.

## Planned

| Integration | Where it will live | Notes |
| --- | --- | --- |
| Supabase (auth, Postgres, storage) | `integrations/supabase/` | Client + typed mappers, env via `VITE_SUPABASE_*` |
| PWA / offline | `integrations/pwa/` | `vite-plugin-pwa`, service worker, install prompt; do not cache private data |
| Tauri (desktop) | `src-tauri/` | Uses the same relative `base` build output; replace browser storage adapters |
| Capacitor (mobile) | `capacitor.config.ts` | Prefer hash or memory routing on native shells; test safe-area insets |

## Architecture constraints already respected

- Vite `base: "./"` so assets resolve from a packaged shell as well as a web host.
- All data access is behind `src/services`, never inside presentational components.
- Storage access is wrapped (`useLocalStorage`) so native shells can swap the implementation.
- No Node-only APIs in browser code; no secrets in the client.
- Layout uses fluid widths and `viewport-fit=cover`, with reduced-motion and focus styles in place.
