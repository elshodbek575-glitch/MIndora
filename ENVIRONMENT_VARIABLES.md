# Environment variables

StudentOS reads configuration from Vite environment variables at build/start time.

| Variable | Required | Exposed to browser | Purpose |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes (for real data) | Yes | Supabase project URL, e.g. `https://abcdefgh.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Yes (for real data) | Yes | Anon/publishable key used by the browser client |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | No | Yes | Alternative name for newer publishable keys |
| `VITE_ENABLE_DEMO_MODE` | No | Yes | `true` (default) allows the demo workspace when Supabase is absent; `false` shows the setup screen |
| `VITE_ALLOWED_HOSTS` | No | No | Comma-separated dev-server host allowlist for sandboxed previews |

## Rules

- **Never** put `SUPABASE_SERVICE_ROLE_KEY`, database passwords or provider secrets in a `VITE_`
  variable. Vite inlines them into the browser bundle.
- Only the anon/publishable key belongs here. Row Level Security protects user data.
- `.env`, `.env.local` and other `.env.*` files are gitignored; `.env.example` is committed.
- Variables are read when the dev server or build starts. Restart after changing them.

## Example `.env`

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...your-anon-key
VITE_ENABLE_DEMO_MODE=true
```

## Validation behaviour

`src/lib/supabase.ts` checks that:

- the URL is present and matches `https://<ref>.supabase.co`,
- the key is present and at least 20 characters.

If either check fails the client is `null`, and the app shows:

- the amber **demo mode** banner and sample workspace when demo mode is enabled, or
- the setup guidance screen when `VITE_ENABLE_DEMO_MODE=false`.

The name of the failing variable (never its value) is shown on `/setup`.

## Production

Set the same variables in the hosting provider's build settings (for example Vercel Environment
Variables or Netlify Site Settings). Rebuild after changing them — a static deployment cannot read
runtime environment variables.
