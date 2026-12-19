# 0003 — Cloudflare Workers backend and AI inference, only when needed (2026-12-06)

**Status:** Accepted. No app uses a backend yet; this sets the default for the first one that does.

## Context

Foundry apps are offline-first, with no account and no server ([0001](../DECISIONS.md)). Some future features cannot run on the device alone: hosted AI inference (summaries, extraction from photos, classification, natural-language search), calls that need a secret key, or shared data a human has decided an app should have. Without a default, each app would pick its own vendor, put keys in the app, or add an account system it does not need.

## Decision

1. **Offline-first stays the default.** Add a backend only when a specific feature needs one and the app's `DESIGN.md` or README says why. The core task must still work offline; a backend feature degrades to a clear, honest state when the network or service is unavailable.
2. **Backends are Cloudflare Workers.** TypeScript on Workers, deployed with Wrangler (already used for `site/`). Use Cloudflare storage only when the feature needs it: KV for small config, D1 for relational data, R2 for files, Durable Objects for per-key coordination. Each Worker lives in `workers/<name>/` with its own `wrangler.jsonc`, joins the npm workspaces when first created, and owns its tests.
3. **Hosted AI inference goes through the Worker.** Evaluate local processing first. On-device inference runs in the app without a Worker or provider credentials. Never upload content automatically when a local model fails. The app calls the Worker; the Worker holds provider keys as Wrangler secrets and calls one of:
   - **Cloudflare Workers AI** — first choice for small, cheap, latency-sensitive tasks (classification, embeddings, short summaries, moderation) with open models, called through the Workers AI binding.
   - **OpenRouter** — when a task needs a specific frontier model, or fallback across providers behind one OpenAI-compatible API. Restrict routing to providers whose data policy forbids training on and retaining prompts.
   - **Google Cloud Vertex AI (Gemini)** — when a task needs Gemini's capabilities (long context, strong multimodal input) or Google Cloud data-processing terms and region control.

   Route provider calls through **Cloudflare AI Gateway** for caching, rate limits, retries, provider fallback and cost tracking. Turn prompt and response logging off unless a disclosed, time-limited debugging need exists.

4. **Pick the model per task with a small eval set**, not by name or habit. Record the chosen provider, model, cost per call and fallback in the feature's README. Re-check when a provider changes models or prices; do not hard-code a model ID in more than one place.

## Guardrails

- **Keys and secrets:** only as Worker secrets (`wrangler secret put`). Never in the app, `EXPO_PUBLIC_*`, the repository or logs.
- **No mandatory account.** Authenticate devices without user accounts: Apple App Attest and Google Play Integrity where available, plus a per-install token. Rate-limit per install and per IP with the Workers rate limiting binding, and set a daily quota per install.
- **Input and output:** validate every request with a schema, cap body and prompt sizes, set timeouts, and treat model output as untrusted text (no HTML injection, no executed instructions, no unreviewed tool calls).
- **Privacy:** send user content only after the user chooses the feature, and say on that screen what leaves the device. Send the minimum fields needed. Never send child data, medical details, passport or government ID numbers, or other sensitive records to an inference provider. Update the store privacy labels and the app's privacy policy before release. No analytics or tracking piggybacks on the backend.
- **Cost:** free apps have no revenue to cover inference, so every AI feature needs a per-install quota, AI Gateway spend tracking and a provider-side budget alert. Opening accounts, adding payment methods, creating API keys and raising limits are spending money and configuring external services: they need explicit human authorization (AGENTS.md authority boundary).
- **Honesty:** label AI output as generated, keep the user's own records as the source of truth, and make no accuracy, medical, legal, tax or safety claims for it.
- **Release:** a backend feature is not release-ready without deployed-Worker tests, an offline/failure-state check on device, a load and quota check, and a privacy review on the stronger default model.

## Alternatives considered

- **Call providers directly from the app.** Rejected: keys in a public client leak, and there is no place for quotas or provider switching.
- **Firebase or Supabase.** Rejected as the default: both pull toward user accounts and a second platform to operate. Reconsider for an app that genuinely needs accounts and realtime sync after a human decision.
- **Self-managed servers or containers.** Rejected: operational load is out of proportion to small single-purpose apps.
- **One inference provider only.** Rejected: model quality, price and data terms change quickly; AI Gateway plus three vetted providers keeps switching cheap.

## Revisit

If Workers limits (CPU time, request size) block a needed feature, if a provider's data terms change, if inference costs per active user exceed what an app's monetization can carry, or if on-device models (Apple Foundation Models, Gemini Nano) can do the task well enough to drop the network call.
