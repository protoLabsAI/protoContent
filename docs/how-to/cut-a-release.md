# How-to: Cut a release

protoContent follows semantic versioning. Every release is a git tag, which fires the [release workflow](../../.github/workflows/release.yml). On a `v*` tag the workflow does two things: (1) release-tools reads the commits, LLM-summarizes them per the studio voice, and posts a Discord embed to the studio release channel; (2) `gh release create --generate-notes` mints the canonical **GitHub Release** with PR-based auto notes. Discord gets the voice; GitHub gets the changelog.

This is the **first published release** procedure. Once we've cut v0.1.0, follow-on releases use the same steps with bumped numbers.

## Prerequisites (one-time)

### 1. Secrets — canonical store is Infisical

protoContent's secrets live in the dedicated Infisical project:

**https://secrets.proto-labs.ai/organizations/057a739c-473c-472e-a778-089e1668bf6b/projects/secret-management/54e870e6-9d2e-4f24-a47b-d5f89db5d146/overview**

Project ID: `54e870e6-9d2e-4f24-a47b-d5f89db5d146`. Add and rotate secrets here — never in GitHub directly.

Two secrets are required for this workflow:

| Name | Value |
|---|---|
| `GATEWAY_API_KEY` | LiteLLM gateway key for `api.proto-labs.ai/v1`. Reuse the same key set on the other studio repos (protoMaker, etc.). |
| `DISCORD_RELEASE_WEBHOOK` | Discord webhook URL for the protoContent release channel. Create the channel + webhook per [step 2 below](#2-create-the-discord-release-channel), then paste the URL into the Infisical project. |

### 1a. Make them visible to GitHub Actions

Two paths:

**(a) Manual mirror (simplest).** Copy the value from Infisical → GitHub repo *Settings → Secrets and variables → Actions → New repository secret*. Same name. Re-mirror whenever Infisical changes.

**(b) Infisical GitHub Action (single source of truth).** The workflow fetches the secrets at run-time using a [machine identity](https://infisical.com/docs/documentation/platform/identities/overview). Only one secret in GitHub: `INFISICAL_TOKEN` (the machine-identity token). Everything else lives in Infisical. Recommended once the project gets stable enough that secret rotation is routine. Sketch:

```yaml
- name: Fetch secrets from Infisical
  uses: Infisical/secrets-action@v1
  with:
    project-id: 54e870e6-9d2e-4f24-a47b-d5f89db5d146
    env-slug: prod
    export-type: env
  env:
    INFISICAL_TOKEN: ${{ secrets.INFISICAL_TOKEN }}
```

The current workflow at `.github/workflows/release.yml` uses path (a) — the simpler mirror approach. Switch to (b) when we want to stop synchronizing two stores.

### 2. Create the Discord release channel

In the protoLabs Discord:

1. Create a channel — convention is `#releases-protoContent` (mirrors the channel names other repos use: `#releases-protomaker`, `#releases-protoledger`, etc.). Put it under the **Releases** category, or wherever release channels live.
2. **Edit channel** → **Integrations** → **Webhooks** → **New Webhook**.
3. Name: `protoContent releases`.
4. Avatar: paste `docs/assets/brand/protolabs-icon-neon.png` if you want the studio mark (the documented social/webhook-avatar treatment).
5. Click **Copy Webhook URL**.
6. Paste the URL into the [protoContent Infisical project](https://secrets.proto-labs.ai/organizations/057a739c-473c-472e-a778-089e1668bf6b/projects/secret-management/54e870e6-9d2e-4f24-a47b-d5f89db5d146/overview) as `DISCORD_RELEASE_WEBHOOK`. Then mirror to GitHub Actions secrets per step 1a.

The webhook is the only auth — keep it in Infisical, never commit. Don't paste the project URL in public-facing content either.

### 3. (Optional) Pin the channel in CLAUDE.md

So future agents working in the repo know where releases get posted.

## The first release — v0.1.0

The pre-rewrite Python implementation lived informally as "v0.1" (61 tests at retirement); the Payload rewrite was internally labeled "v0.2." For the **first published** release, we restart at **v0.1.0** to honor the convention that a tagged release is the first real release. The pivot was a private journey.

### 1. Harmonize package versions

Before tagging, ensure every workspace package matches the tag you're about to cut.

```bash
# Root
node -e 'const p=require("./package.json"); p.version="0.1.0"; require("fs").writeFileSync("package.json", JSON.stringify(p,null,2)+"\n")'

# Apps
node -e 'const p=require("./apps/payload/package.json"); p.version="0.1.0"; require("fs").writeFileSync("apps/payload/package.json", JSON.stringify(p,null,2)+"\n")'
node -e 'const p=require("./apps/mcp-server/package.json"); p.version="0.1.0"; require("fs").writeFileSync("apps/mcp-server/package.json", JSON.stringify(p,null,2)+"\n")'

# Plugin
node -e 'const p=require("./.claude-plugin/plugin.json"); p.version="0.1.0"; require("fs").writeFileSync(".claude-plugin/plugin.json", JSON.stringify(p,null,2)+"\n")'
```

Commit — **via a PR** (main is protected; no direct push):

```bash
git checkout -b chore/release-v0.1.0
git add -A
git commit -m "chore: release v0.1.0"
git push -u origin chore/release-v0.1.0
gh pr create --title "chore: release v0.1.0" --fill
# CI `check` must pass, then:
gh pr merge --squash --delete-branch
git checkout main && git pull
```

### 2. Tag the release

Tags aren't branch-protected — tag `main` after the version-bump PR is merged:

```bash
git tag v0.1.0
git push origin v0.1.0
```

The tag push fires the `Release → Discord + GitHub Release` workflow on GitHub Actions.

### 3. Watch the workflow

- **Actions tab** → `Release → Discord + GitHub Release` → the run that just kicked off.
- Look for the "Generate + post release notes" step. If it logs `posted to Discord`, you're done.
- If it logs `all commits filtered, skipping post`, that means every commit since the previous tag matched the noise filter (`merge`, `chore: release`, `chore: bump`, `promote`). For the first release, there is no previous tag — all commits qualify.

### 4. Verify Discord

The studio release channel should now have an embed with:
- Title: `protoContent v0.1.0`
- Themed sections summarizing what shipped (the LLM follows the prompt; no marketing language, no emoji, max 300 words).
- Footer: configurable; default is the repo URL.

If the embed is missing or malformed, see the [troubleshooting](#troubleshooting) section.

### 5. Verify the GitHub Release

The repo's **Releases** page should now have a `v0.1.0` release with GitHub's auto-generated notes (grouped by the PRs merged since the previous tag — which is why everything landing via PR matters). The `Create GitHub Release` step only runs on tag-push events, not `workflow_dispatch`.

## Subsequent releases

```bash
# Bump the version in every workspace package + the plugin
# (node one-liner from "Harmonize package versions" above), then PR it:
git checkout -b chore/release-vX.Y.Z
git add -A
git commit -m "chore: release vX.Y.Z"
git push -u origin chore/release-vX.Y.Z
gh pr create --title "chore: release vX.Y.Z" --fill
gh pr merge --squash --delete-branch
git checkout main && git pull

# Then tag main (tags bypass branch protection):
git tag vX.Y.Z
git push origin vX.Y.Z
```

Discord post + GitHub Release follow automatically. Verify both.

## What gets summarized

release-tools reads the commit range from `previous-tag..current-tag` and filters out:
- `merge`
- `chore: release ...`
- `chore: bump ...`
- `promote`

The remaining commits go to the LLM with a prompt enforcing **themed sections, no marketing language, no emoji, max 300 words**. The voice happens to match the studio brand by default — release-tools was built for the same audience.

If you want the post NOT to fire for a release (e.g., a dry run), run the workflow manually with the inputs and skip pushing the tag. Or set the workflow's `post-discord` input to `false` — though that's not currently exposed at the workflow-call level; would need to extend the workflow YAML.

## Manual run (workflow_dispatch)

Useful for re-posting an old release, or testing the embed before the real tag.

1. **Actions tab** → `Release → Discord + GitHub Release` → **Run workflow**.
2. Fill `version` (e.g., `v0.1.0`) and `previous_version` (e.g., `v0.0.0` or empty).
3. Run.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Workflow doesn't fire | Tag didn't push, or tag doesn't match `v*` glob | `git push origin --tags` (or with the specific tag name); name the tag `vX.Y.Z` |
| `GATEWAY_API_KEY not set` | Secret missing | Repo settings → Secrets → add `GATEWAY_API_KEY` |
| `DISCORD_RELEASE_WEBHOOK not set` | Secret missing | Same path; paste the webhook URL |
| Discord 401 / 404 | Webhook URL invalid or revoked | Regenerate the webhook in the Discord channel settings, update the secret |
| Embed posted but content is wrong / off-voice | LLM drift in release-tools | Open an issue in `release-tools`; that voice prompt is in the action repo, not this one |
| All commits filtered, no post | Every commit in the range matched the noise filter | Use `workflow_dispatch` with a wider previous-version to widen the range |

## Future — Jon as a release-watcher

The longer-term direction (per Josh's note 2026-05-20): a Jon Discord bot subscribes to the studio's release channels across repos and ingests release events as **content opportunities**. Each release becomes a candidate row in the `Ideas` collection — "protoContent v0.2 shipped → consider a breakdown thread / blog opening / release-notes cut."

That work is deferred. The least-resistant path right now is: every repo posts to its own release channel; Jon (the skill, today; the bot, later) reads those channels manually and creates ideas.

## See also

- [`/.github/workflows/release.yml`](../../.github/workflows/release.yml) — the workflow.
- [protoLabsAI/release-tools](https://github.com/protoLabsAI/release-tools) — the action repo.
- [`docs/explanation/content-strategy.md`](../explanation/content-strategy.md) — where release-notes fits in the channel mix.
- [`docs/reference/voice-playbook.md`](../reference/voice-playbook.md) — the `release-notes` surface, including on-voice + off-voice examples.
