# How-to: connect social accounts to Postiz (self-hosted)

Goal: get from "Postiz is running, I have an account" to "I can schedule posts to X, LinkedIn, Reddit, Discord, etc. — and the studio pipeline can publish through it."

This is the operational counterpart to [ADR 0003](../decisions/0003-deploy-v0-1-and-postiz-integration.md) (the Payload ↔ Postiz contract) and [`stacks/studio/README.md`](../../stacks/studio/README.md) (the deploy). The integration **code** is already built — this doc is the wiring you do once, by hand, because it needs your platform accounts.

## The one fact that explains all the friction

Hosted postiz.com ships its own OAuth apps, so you just click "Connect." **Self-hosted Postiz does not.** For every platform, you register your *own* developer app with that platform, hand Postiz the app's client id/secret as environment variables, and only then does the "Connect" button work. No app creds → the channel can't connect. That's the whole job below.

The compose passthroughs are already in place (`stacks/studio/docker-compose.yml`, `X_API_KEY` and friends); they read from Infisical. You're filling in the values.

## Prerequisites

- The `stacks/studio` stack is live on the ava node; Postiz answers at **`https://postiz.protolabs.studio`** (Cloudflare Access / Tailscale-gated).
- You have a Postiz user account (registration is locked — `DISABLE_REGISTRATION=true` — so yours is the only one).
- `infisical` CLI authenticated against the studio project (`54e870e6-9d2e-4f24-a47b-d5f89db5d146`, env `prod`).

## The callback URL you'll reuse everywhere

Every platform asks for a redirect / callback URL. For this deployment it is always:

```
https://postiz.protolabs.studio/integrations/social/<provider>
```

Substitute the provider slug: `x`, `discord`, `linkedin` (or `linkedin-page`), `reddit`, `mastodon`. Register it **exactly** — a trailing-slash or http/https mismatch is the #1 cause of "redirect_uri mismatch" errors.

---

## Step 1 — create a developer app per platform

Do the platforms you actually want first. Studio priority order is **X → Discord → LinkedIn → Reddit** (per content-strategy.md §2 and bead `studio-brand-1qe`). Bluesky needs no app and is the fastest way to prove the whole loop end-to-end, so it's a good warm-up.

### Bluesky (no developer app — do this first to smoke-test)
1. In Bluesky: Settings → Privacy and Security → **App Passwords** → add one.
2. In Postiz: Settings → Integrations → Bluesky → connect with your **handle + app password**.
3. No env vars, no restart. If this posts, the Postiz install itself is healthy.

### X / Twitter — `X_API_KEY`, `X_API_SECRET`
The fussiest one. Read the gotchas before clicking.
1. [developer.x.com](https://developer.x.com) → create a Project + App. (Write access needs at least the **Basic** tier — see the cost table below. The Free tier's write quota is small and X keeps changing it.)
2. **App permissions: Read and Write.**
3. **App type: Native App.** Not "Web App," not "Automated App / Bot" — Postiz authenticates over **OAuth 1.0a**, and the wrong type fails with error code 32.
4. Callback / redirect URL: `https://postiz.protolabs.studio/integrations/social/x`
5. Copy the **API Key** and **API Key Secret** (the OAuth 1.0a consumer keys) → `X_API_KEY`, `X_API_SECRET`.

### Discord — `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN_ID`
1. [discord.com/developers](https://discord.com/developers/applications) → New Application.
2. Upload an app icon (avoids a 404 in the OAuth screen).
3. OAuth2 → copy **Client ID** + **Client Secret**; add redirect `https://postiz.protolabs.studio/integrations/social/discord`.
4. Bot tab → create a bot, **Reset Token**, copy it → `DISCORD_BOT_TOKEN_ID`.
5. You need **Manage Server** on any server you want to post to.

### LinkedIn — `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`
1. [linkedin.com/developers](https://www.linkedin.com/developers/apps) → create an app tied to a Company Page.
2. Products: add **Sign In with LinkedIn using OpenID Connect** and **Share on LinkedIn**. **Also request the Advertising API** — without it LinkedIn won't issue refresh tokens and your connection silently dies after ~60 days.
3. Auth tab → redirect URL `https://postiz.protolabs.studio/integrations/social/linkedin` (use `.../linkedin-page` instead if you connect a Company Page rather than a personal profile).
4. Copy **Client ID** + **Client Secret**.

### Reddit — `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`
1. [reddit.com/prefs/apps](https://www.reddit.com/prefs/apps) → create app.
2. Type: **web app**.
3. redirect uri: `https://postiz.protolabs.studio/integrations/social/reddit`
4. Client ID is the string under the app name; the secret is labeled "secret."

### Mastodon — `MASTODON_URL`, `MASTODON_CLIENT_ID`, `MASTODON_CLIENT_SECRET`
1. Set `MASTODON_URL` to your instance (defaults to `https://mastodon.social`).
2. On that instance: Preferences → Development → New Application; redirect `https://postiz.protolabs.studio/integrations/social/mastodon`.
3. Copy client key + secret.

### Telegram — `TELEGRAM_TOKEN`, `TELEGRAM_BOT_NAME`
Talk to [@BotFather](https://t.me/BotFather) → `/newbot` → copy the token and the bot's username.

---

## Step 2 — push the creds into Infisical

The compose never reads a local `.env`; production values come from Infisical (env `prod`). Add the variables you collected (names listed in [`stacks/studio/.env.example`](../../stacks/studio/.env.example) under "Postiz social provider OAuth apps").

```bash
# example — set one (or use the Infisical UI)
infisical secrets set X_API_KEY=... X_API_SECRET=... \
  --domain https://secrets.proto-labs.ai/api \
  --projectId 54e870e6-9d2e-4f24-a47b-d5f89db5d146 --env=prod
```

## Step 3 — restart Postiz to load them

```bash
cd ~/dev/homelab-iac/stacks/studio
infisical run --domain https://secrets.proto-labs.ai/api --env=prod -- docker compose up -d postiz
```

Postiz reads provider env on boot; a channel only appears as connectable once its app creds are present. (Restart is required on every cred change.)

## Step 4 — connect each account in the Postiz UI

1. `https://postiz.protolabs.studio` → Settings → Integrations.
2. Click the platform → run its OAuth flow → authorize.
3. Repeat per platform. If you hit "redirect_uri mismatch," the callback in Step 1 doesn't byte-match the deployment URL — fix it in the developer app.

At this point you can already schedule posts manually from the Postiz UI. The remaining steps connect Postiz to the **studio pipeline** so approved Cuts auto-publish.

## Step 5 — wire Postiz back into Payload

1. Postiz → Settings → **Developers → Public API** → generate an API key.
2. Store it in Infisical as `POSTIZ_API_KEY` (env `prod`).
3. `docker compose restart payload reconcile` so both pick it up. (`POSTIZ_API_URL` is already `http://postiz:5000/public/v1` in the compose — the internal nginx port.)

## Step 6 — map surfaces to integration IDs

The publish hook (`lib/postiz/publish.ts`) resolves which Postiz channel a Cut goes to via three fields on its surface-template. Set them in the Payload admin:

1. Discover the integration IDs: `GET https://postiz.protolabs.studio/api/postiz/integrations` (operator API key; this proxies Postiz's `/integrations`). Each connected channel returns an `id`.
2. In Payload admin → Surface templates, for each surface that should cross-post:
   - `postiz_integration_id` → the id from step 1
   - `postiz_platform_type` → `x` / `discord` / `linkedin` / `reddit` / `mastodon`
   - `postiz_settings_extra` (optional) → platform-required extras, e.g. X: `{"who_can_reply_post": "everyone"}`
3. Leave these blank for on-site-only surfaces (`blog-opening`, `readme-hero`, `release-notes`) — they skip Postiz and publish through Payload directly.

## Verify the whole loop

1. **Bluesky test** (Step 1) proves Postiz posts at all.
2. `GET /api/postiz/integrations` returns your connected channels — proves Payload ↔ Postiz auth.
3. Once voice is dialed and content exists: approve a Cut whose surface has an `postiz_integration_id` set, with a parent Publication carrying a `scheduled_date`. The `Cuts.afterChange` hook submits it; the Publication flips to `scheduled` with an `external_id`. The reconcile cron (every 15 min) flips it to `published` after Postiz sends it.

## Cost & access gotchas (read before you sink time)

| Platform | Reality |
|---|---|
| **X / Twitter** | Write access via API effectively needs the **Basic** tier (~$100/mo). The Free tier's post quota is small and has changed repeatedly — check current limits before relying on it. This is the one platform with a real recurring cost. |
| **LinkedIn** | Free, but you **must** add the Advertising API product or token refresh fails (~60-day silent expiry). Some products need a short review. |
| **Reddit** | Free for this volume. Respect subreddit rules — Postiz posts as you; spammy cross-posting gets accounts banned (content-strategy.md §2: "comment volume > post volume, never spam"). |
| **Discord** | Free. Bot must be invited with Manage Server on the target server. |
| **Mastodon / Bluesky / Telegram** | Free, no rate-of-pay concerns at our cadence. |

## Substack

**Not supported.** Postiz has no Substack provider (Substack exposes no public posting API). Long-form lives on the self-hosted blog (Payload, `channel="blog"`); a Substack cross-post stays a manual copy-paste if you want one.

## Troubleshooting

See the table in [`stacks/studio/README.md`](../../stacks/studio/README.md#troubleshooting) (401/403 on reconcile, Postiz 502 while booting, Cut not firing Postiz). The most common new-setup error is a callback-URL mismatch (Step 1) — it always traces back to the exact string registered in the developer app.
