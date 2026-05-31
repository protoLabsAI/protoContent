# How-to: Mine content ideas (repos, media, anything)

The content pipeline (Idea → Outline → Draft → Cut → Publication) is the same regardless of where the Idea comes from. **Mining** is the front of it: turning sources outside fresh thinking — historical repos, YouTube videos, blog posts, PDFs, decision records, Josh quotes — into grounded candidate Ideas.

There are **two ways in**:

| | Tool | Use when |
|---|---|---|
| **Automated source mining** | `digest-* → mine-from-digest` | You have a *source* (a repo, a video, an article) and want it turned into several grounded Ideas, framed in the studio voice, dated to the source. Bulk + backfill. |
| **Manual single capture** | `mine-idea.ts` | You already have the *exact* Idea in your head (a quote, a commit you just saw). Drive-by. |

Both land Ideas at `idea_status='raw'` in the live pipeline. Capture never bypasses voice — drafting still gates on the voice rules.

A third way in is a [GitHub blog-proposal issue](intake-blog-ideas-from-github.md) — an intake channel for human-pitched posts, promoted into the pipeline by hand and closed once a draft begins.

---

## The miner (automated, multi-modal)

One shape, many sources. Every source becomes a universal **`digest` JSON**; one extractor turns a digest into Ideas. Adapters are pluggable.

```
digest-repo.mjs        (local repo: git window + README/CHANGELOG/commits)   ┐
digest-media.mjs       (URL/file via rabbit-hole: HTML/PDF/transcript)        ┤
digest-github.mjs      (GitHub API: a repo/org/search — no clone needed)      ┤
digest-huggingface.mjs (HF API: model/dataset search or a model card)        ┤
digest-research.ts     (gap-research workflow: deep, gap-filled, cited)       ┼─→ digest JSON ─→ mine-from-digest.ts ─→ Ideas
```

`digest-research` runs the [gap-research workflow](deep-research.md) on a topic
and emits the report as a digest — so deep, cited research becomes grounded Ideas
through the same seam. It's the front of the research → content flywheel.

The `digest-github` / `digest-huggingface` adapters (harvested from protoResearcher) extend discovery **beyond repos on disk** — our own GitHub releases (`--org protoLabsAI` = show-the-work), any external repo (`--repo o/n`), or a topic search. `sources.config.json` holds the tracked topics + sources. A Discord adapter is the next one (needs `DISCORD_TOKEN`).

```bash
node apps/payload/src/scripts/digest-github.mjs --org protoLabsAI --since 14d > /tmp/d.json
node apps/payload/src/scripts/digest-huggingface.mjs --search "quantization" > /tmp/d.json
# → docker cp → mine-from-digest.ts  (same as the others)
```

**Why the container hop:** the extractor runs *inside the `studio-payload` container* because that's where the gateway credentials and the prod database live. The host adapters are pure (git / `rh`) and just emit JSON.

### Mine a repo

```bash
# 1. digest on the host (where the repos are)
node apps/payload/src/scripts/digest-repo.mjs ~/dev/proto > /tmp/digest.json

# 2. hand the digest to the extractor in the container
docker cp /tmp/digest.json studio-payload:/tmp/digest.json
docker exec -e NOTES_REWRITE_MODEL=protolabs/smart studio-payload \
  sh -c 'cd /app/apps/payload && node_modules/.bin/tsx src/scripts/mine-from-digest.ts /tmp/digest.json --max 6'
```

Add `--dry` to preview the generated titles **without writing**. Re-runs are idempotent (skips on title match).

### Mine media — video, blog, PDF (via rabbit-hole)

Same flow, different adapter. `digest-media.mjs` runs the source through the rabbit-hole job-processor (`rh ingest`), which parses HTML/PDF and **transcribes audio/video** server-side, then emits the same digest.

```bash
# a YouTube video, a blog URL, a PDF URL, or a local file:
RH_WINDOW_START=2024-03-01 RH_WINDOW_END=2024-03-01 \
  node apps/payload/src/scripts/digest-media.mjs "https://www.youtube.com/watch?v=…" > /tmp/digest.json

docker cp /tmp/digest.json studio-payload:/tmp/digest.json
docker exec -e NOTES_REWRITE_MODEL=protolabs/smart studio-payload \
  sh -c 'cd /app/apps/payload && node_modules/.bin/tsx src/scripts/mine-from-digest.ts /tmp/digest.json --max 5'
```

Media has no git history, so set `RH_WINDOW_START` / `RH_WINDOW_END` to the source's date if you want the eventual Publication backdated to it.

### What the miner does for you

- **Composes the studio voice** into the extraction prompt, so titles are claims (not questions), practitioner-framed, with no AI tells.
- **Grounds** every Idea in the source content (no generic topics).
- **Carries the source window** in the Idea's `source` field (`repo:proto @ 2023-05-09..2024-05-19`) so backfill can date the Publication to when the work actually happened.
- Idempotent by title; `--max N` caps the batch; `--dry` previews.

### Gateway model — use the `protolabs/*` aliases

The gateway key only allows the aliases, not raw model names. Set the model via env: `NOTES_REWRITE_MODEL=protolabs/smart` (also `protolabs/reasoning`, `protolabs/fast`). Without it the extractor 401s on `claude-sonnet-4-6`.

### Curation — mine your work, not your forks

`~/dev` contains third-party forks (`vllm`, `ComfyUI`, `quivr`, `R2R`, `llama.cpp`, `open-webui`, `csm`, `so-vits-svc-fork`). **Don't mine those** — they surface upstream's features, not the studio's work, and clutter the pipeline with off-brand Ideas. Mine studio-authored repos. The richest lineage repos (`ava`, `acai.so`, `ac-scripts`) live on GitHub, not locally — clone them first.

---

## rabbit-hole / media setup (one-time, on the ava host)

`digest-media.mjs` needs the `rh` CLI on PATH and the job-processor reachable.

- **`rh` CLI:** built in the rabbit-hole monorepo at `~/dev/rabbit-hole.io/packages/cli/dist/index.js`. Symlinked to `~/.local/bin/rh` (`ln -sf` the dist file). Rebuild with `pnpm --filter @protolabsai/rabbit-hole-cli build` if it's stale.
- **Config:** `~/.config/rh/config.yaml` →

  ```yaml
  job_processor_url: http://localhost:8680
  ```

- **The job-processor** (container `rabbit-hole-job-processor`, port `8680`, running on the ava node) does the parse/transcribe using its own gateway creds. API: `POST /ingest`, `GET /ingest/:id/{status,result,stream}`; `result.text` + `result.metadata.title` is the extracted content.
- Beyond ingest, `rh` also has `research`, `recall`, and `search` for deeper passes on a source.
- **YouTube needs `yt-dlp` on PATH.** The job-processor treats a `youtube.com/watch` URL as an HTML page (you get the page chrome, not the talk), so `digest-media.mjs` detects YouTube URLs and pulls the auto-captions + upload date via `yt-dlp` instead. No captions → it tells you to grab the audio (`yt-dlp -f bestaudio -o a.m4a "<url>"`) and run `digest-media` on the file, which `rh` transcribes.

If the miner runs somewhere other than ava, point `RH_JOB_PROCESSOR_URL` at the tailnet address (`http://100.101.189.45:8680`) instead of localhost.

---

## Manual single capture (`mine-idea.ts`)

When you already have the exact Idea, one invocation is faster than a digest. Idempotent on title.

```bash
cd apps/payload
pnpm tsx src/scripts/mine-idea.ts \
  --title "Sharp claim, not a question" \
  --source "repo:protoMaker/CHANGELOG.md @ <sha>" \
  --summary "One-line distillation of the bet." \
  --notes "Paragraph or three of context, quotes, links to follow up." \
  --surfaces "twitter-thread,blog-opening" \
  --tags "workflow-patterns,protoMaker"
```

> Note: `mine-idea.ts` uses the local-API default DB (`file:./payload.db`) unless `DATABASE_URI` points at prod — it writes **locally**, not to the live pipeline. To capture into prod, run it in the container, or set `DATABASE_URI`. (The automated miner already writes to prod because it runs in-container.)

Required: `--title`. Everything else is optional but **strongly encouraged** — sparse raw Ideas are noise; Ideas with source + summary + grounding notes promote cleanly.

### Field guide

| Field | What to put |
|---|---|
| `--title` | The bet, claim-shaped. "Most X is Y. We did Z." Not a question. Not a topic. |
| `--source` | Where this came from. `repo:protoMaker @ <sha>`, `quote:Josh 2026-05-21`, `discord:#protomaker-dev 2026-04-15`, `pr:protoLabsAI/protoLab#42`. Specific. |
| `--summary` | One sentence the operator could read in 5 seconds and decide whether to promote. |
| `--notes` | The grounding. Quotes, numbers, links, sibling-pattern references. Cindi leans on this when drafting. |
| `--surfaces` | CSV of `surface_id`s. Common: `twitter-single`, `twitter-thread`, `blog-opening`, `release-notes`. Pull `voice_surfaces()` if unsure. |
| `--tags` | CSV of free-form tags. Taxonomy below. |

### Tag taxonomy

| Category | Tags |
|---|---|
| **Provenance (repo/substrate)** | `homelab`, `protoLab`, `protoMaker`, `mythxengine`, `protoVoice`, `rabbit-hole`, `studio-brand`, `avaLab` |
| **Topic** | `workflow-patterns`, `agent-orchestration`, `voice-as-code`, `eval`, `model-serving`, `worldsim`, `decision-records`, `iac` |
| **Provenance type** | `operator-quote`, `commit-mined`, `pr-mined`, `discord-mined`, `community-signal`, `failure-mode`, `breakthrough`, `mined` |
| **Shape** | `tutorial`, `breakdown`, `postmortem`, `release-note`, `pattern-explainer` |

The automated miner tags every Idea `mined` plus the source name; don't overthink the rest — tags get curated at promotion.

---

## Promotion path

Mining lands the Idea at `idea_status='raw'`. From there:

1. **Refine** — review raw Ideas, sharpen the title, fill missing fields, mark `idea_status='refined'`.
2. **Promote to outline** — `/jon` writes a brief against the chosen surface; an Outline references the Idea.
3. **Draft** — `/cindi` drafts against the outline + voice context; captures the corpus pair on edit.
4. **Cut** — channel-specific derivatives.
5. **Publish** — operator approves; backdate via the Publication's `original_written_date` / `is_backdated` (story.md D8, staggered backdates); release-flow + Postiz push it out.

## Anti-patterns

- **Topics, not Ideas.** "AI agents" is a topic. "We replaced single-agent with antagonistic review at 14 features/day and the failure rate halved" is an Idea.
- **Vague summaries.** No number, name, or tradeoff → fails V1 at promotion. Sharpen at capture.
- **Skipping the source.** If you can't say where it came from, it isn't grounded enough to draft.
- **Fabricating numbers.** Capture only what's verifiable. "≈40% throughput", not "40%".
- **Mining forks.** See curation above.

## See also

- `apps/payload/src/scripts/digest-repo.mjs` · `digest-media.mjs` · `mine-from-digest.ts` — the miner
- `apps/payload/src/scripts/mine-idea.ts` — manual single capture
- `docs/explanation/content-strategy.md` §5 — the pipeline
- Bead `studio-content-3ux` — the mining track
