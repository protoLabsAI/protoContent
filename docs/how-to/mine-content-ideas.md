# How-to: Mine content ideas from historical repos

The studio's content pipeline (Idea → Outline → Draft → Cut → Publication) is the same regardless of where the Idea comes from. This guide covers **mining** — capturing Ideas from sources outside fresh thinking: historical repos, decision records, breakthrough commits, Josh quotes during work, community signals.

Why: dogfooding the pipeline against a backlog of real material is how we dial it in before voice locks. Every captured Idea exercises the system once.

## When to mine

- A historical commit/PR/decision contains a specific bet, tradeoff, or breakthrough worth retelling.
- A README or CHANGELOG has a number, name, or before/after that hooks a post.
- A Discord/Reddit thread surfaced a pattern multiple practitioners hit.
- A Josh-quote during work crystallizes a workflow point (see Idea id=1: "Split the prototype, don't refactor it").
- An ADR or handoff doc captures architectural reasoning that should be public.

If it's specific enough to anchor a post (V1 — specific over abstract), it's mine-worthy.

## The helper

`apps/payload/src/scripts/mine-idea.ts` is the standing capture script. One Idea per invocation; idempotent on title match.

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

Required: `--title`. Everything else is optional but **strongly encouraged** — sparse Ideas at `idea_status='raw'` are noise; Ideas with source + summary + grounding notes promote cleanly.

## Field guide

| Field | What to put |
|---|---|
| `--title` | The bet, claim-shaped. "Most X is Y. We did Z." Not a question. Not a topic. |
| `--source` | Where this came from. `repo:protoMaker @ <sha>`, `quote:Josh 2026-05-21`, `discord:#protomaker-dev 2026-04-15`, `pr:protoLabsAI/protoLab#42`. Specific. |
| `--summary` | One sentence the operator could read in 5 seconds and decide whether to promote. |
| `--notes` | The grounding. Quotes, numbers, links, sibling-pattern references. Cindi will lean on this when drafting. |
| `--surfaces` | CSV of `surface_id`s — which surfaces this might ship on. Common: `twitter-single`, `twitter-thread`, `blog-opening`, `release-notes`. Pull `voice_surfaces()` if unsure. |
| `--tags` | CSV of free-form tags. Suggested taxonomy below. |

## Tag taxonomy

A small consistent set helps later filtering. Pick one or more:

| Category | Tags |
|---|---|
| **Substrate provenance** | `homelab`, `protoLab`, `protoMaker`, `mythxengine`, `protoLedger`, `studio-brand`, `avaLab` |
| **Topic** | `workflow-patterns`, `agent-orchestration`, `voice-as-code`, `eval`, `model-serving`, `worldsim`, `decision-records`, `iac` |
| **Provenance type** | `operator-quote`, `commit-mined`, `pr-mined`, `discord-mined`, `community-signal`, `failure-mode`, `breakthrough` |
| **Shape** | `tutorial`, `breakdown`, `postmortem`, `release-note`, `pattern-explainer` |

Don't overthink — tags get curated when promoting to outline.

## Promotion path

Mining lands the Idea at `idea_status='raw'`. From there:

1. **Refine** — Josh (or future Jon-skill workflow) reviews raw Ideas, sharpens the title, fills missing fields, marks `idea_status='refined'`.
2. **Promote to outline** — `/jon` writes a brief against the chosen surface; an Outline record references the Idea.
3. **Draft** — `/cindi` drafts against the outline + voice context; captures the corpus pair on edit.
4. **Cut** — channel-specific derivatives.
5. **Publish** — operator approves; release-flow + Postiz (when wired) push it out.

Capture doesn't bypass voice. Drafting still gates on voice locking.

## Mining cadence

Two patterns work:

- **Batch mining session** — set a 30-min timer; pick one historical repo; mine 5-10 Ideas in one pass. Higher coverage, lower depth per item; refine later.
- **Drive-by mining** — while doing other work, when something catches your eye in a doc or commit, fire one `mine-idea.ts` call. Lower volume, but the freshest context lands in `--notes`.

The studio probably wants both — batch sessions for the initial runway, drive-by for ongoing capture.

## Examples

**Workflow-pattern quote:**

```bash
pnpm tsx src/scripts/mine-idea.ts \
  --title "Split the prototype, don't refactor it" \
  --source "quote:Josh 2026-05-21" \
  --summary "Refactoring too early kills prototype velocity. Fork the repo — one stays quick-and-loose, the other absorbs the refactor in parallel." \
  --surfaces "twitter-thread,twitter-single,blog-opening" \
  --tags "workflow-patterns,operator-quote,ai-assisted-dev"
```

(This was id=1 — the first Idea we ever captured. The script for it was a one-shot; the helper here is the same shape, parameterized.)

**Commit-mined breakthrough:**

```bash
pnpm tsx src/scripts/mine-idea.ts \
  --title "CUDA graphs on Blackwell — 37 to 470% throughput, the gotcha was warmup" \
  --source "repo:protoLab @ <sha>; eval results in protoLab/evals/cuda-graphs/" \
  --summary "Blackwell + CUDA graphs is a real speedup, but the eval shape changes wildly between models; one-size doesn't fit." \
  --notes "Findings from protoLab evals: dense models see 37-90% gains, MoE models see 200-470%. Caveat: cold-start latency rises significantly with graph capture; pays off only on sustained load. Real-time inference may not benefit. Specific repo paths + numbers in protoLab/evals/cuda-graphs/." \
  --surfaces "blog-opening,twitter-thread" \
  --tags "protoLab,model-serving,breakthrough,eval"
```

**PR-mined failure mode:**

```bash
pnpm tsx src/scripts/mine-idea.ts \
  --title "INT4 quantization is safe on dense models but corrupts MoE expert routing" \
  --source "pr:protoLabsAI/protoLab#<n>" \
  --summary "Watched perplexity rise specifically on MoE routing decisions — INT4 below the router introduced enough noise to misroute experts. Dense models showed no measurable quality loss." \
  --surfaces "blog-opening,twitter-thread" \
  --tags "protoLab,failure-mode,model-serving,eval"
```

## Anti-patterns

- **Topics, not Ideas.** "AI agents" is a topic. "We replaced single-agent with antagonistic review at 14 features/day and the failure rate halved" is an Idea. Mine the latter.
- **Vague summaries.** If `--summary` doesn't contain a number, a name, or a specific tradeoff, it'll fail V1 at promotion time. Sharpen at capture.
- **Skipping the source.** If you can't say where this came from, it probably isn't grounded enough to draft.
- **Fabricating numbers.** Capture only what's verifiable. If the number is approximate, note it: "≈40% throughput" not "40% throughput."

## See also

- `apps/payload/src/scripts/mine-idea.ts` — the helper
- `apps/payload/src/scripts/add-workflow-split-idea.ts` — the one-shot pattern (Idea id=1 — kept as template)
- `.claude-plugin/skills/{jon,cindi}/SKILL.md` — the downstream skills
- Bead `studio-content-3ux` — the mining track (reframed 2026-05-21 from "Phase 9" to "ongoing pipeline source")
