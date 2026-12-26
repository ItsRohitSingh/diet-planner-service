# Diet Planner Service (Cloudflare Worker API)

Standalone **Cloudflare Worker** API repository for Diet Planner. It owns:

- The master Gemini nutrition prompt ([`src/prompt.ts`](src/prompt.ts))
- The `GEMINI_API_KEY` secret (read exclusively from Worker environment variables and sent via the `x-goog-api-key` header)
- The local Indian Macro Engine fallback ([`src/plan-generator.mjs`](src/plan-generator.mjs))
- CORS handling for the separate static frontend origin

## Prerequisites

- **Node.js `>=22.22.3`** (`.nvmrc` is pinned to `22.23.5`)
- A Cloudflare account (for deployment)

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns API health, whether `GEMINI_API_KEY` is configured, and the active model name. Never returns the key. |
| `POST` | `/api/generate-plan` | Validates the user profile and returns a 7-day Indian diet plan (Gemini AI when configured, local engine fallback otherwise). |

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.dev.vars.example` to `.dev.vars` and fill in your key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-4-hydrogen
   ALLOWED_ORIGINS=http://localhost:4200,http://127.0.0.1:4200
   ```
   `.dev.vars` is gitignored and never committed.
3. Run the Worker locally on `http://127.0.0.1:8787`:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start local Wrangler dev server on `http://127.0.0.1:8787`
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run dry-run` — Bundle and validate the Worker without deploying
- `npm run secret:gemini` — Store `GEMINI_API_KEY` as an encrypted Cloudflare Worker secret
- `npm run deploy` — Deploy to Cloudflare Workers

## Deployment

1. Store your production API key as an encrypted Worker secret (never place it in `wrangler.jsonc` or git):
   ```bash
   npm run secret:gemini
   ```
2. Update `ALLOWED_ORIGINS` in [`wrangler.jsonc`](wrangler.jsonc) with your deployed frontend domain (for example `https://diet-planner.pages.dev`).
3. Deploy the Worker:
   ```bash
   npm run deploy
   ```
4. Configure the separate frontend repository's `apiBaseUrl` with your deployed Worker URL.

## GitHub Actions Deployment (Cloudflare Workers)

The workflow [`.github/workflows/deploy-worker.yml`](.github/workflows/deploy-worker.yml) runs `typecheck` and `wrangler deploy --dry-run` on pull requests, and deploys to **Cloudflare Workers** on pushes to `main`.

In GitHub **Settings → Secrets and variables → Actions → Secrets**, add:

- `CLOUDFLARE_API_TOKEN` *(required)*: Cloudflare API token with the **Edit Cloudflare Workers** template permission.
- `CLOUDFLARE_ACCOUNT_ID` *(optional)*: Your Cloudflare account ID (auto-detected if omitted and the token covers one account).
- `GEMINI_API_KEY` *(optional)*: When set, the workflow syncs it as an encrypted Cloudflare Worker secret (`wrangler secret put GEMINI_API_KEY`). If omitted, any existing secret on the Worker is left untouched.

Update `ALLOWED_ORIGINS` in [`wrangler.jsonc`](wrangler.jsonc) with your GitHub Pages origin (e.g. `https://<your-username>.github.io`).
