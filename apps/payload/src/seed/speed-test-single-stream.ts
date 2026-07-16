/**
 * Seed the "speed-testing inference / single-stream is a trap" breakdown into
 * the content pipeline.
 *
 * Source issue: protoContent#386 (Part 1 of the eval-honesty series — the spine
 * being "a benchmark is not a workload"). War story: dFlash block-diffusion spec
 * decoding, +43% single-stream on the smart lane, reverted the same day (2026-06-25)
 * once live traffic attribution showed the lane's real busy state is C=4-8 fan-out
 * where dFlash is up to 3x slower.
 *
 * Creates the chain Idea -> Outline -> Draft -> blog Cut -> Publication.
 * Body authored in Markdown, converted to Lexical via markdownToLexical; the
 * publication also carries body_markdown so the DS Markdown renderer drives it.
 * Idempotent: skips any record whose title (or slug for the publication) already
 * exists; a published body is the source of truth and is never overwritten.
 */

import type { Payload } from "payload";

import { markdownToLexical } from "./lib/markdown";

const PUBLISHED_AT = "2026-07-16T15:00:00.000Z";

const BLOG_TITLE = "Speed-testing LLM inference without lying to yourself";
const BLOG_SLUG = "speed-testing-inference-single-stream";

const EXCERPT =
  "We shipped a 43% inference speedup and reverted it the same day. Single-stream is the one regime a serving box almost never sees — here's how we measure the regime we actually serve.";

// Teaser — the spoke that drives to the deep dive. Fact first, then the link.
const TWITTER_SLUG = `${BLOG_SLUG}-twitter`;
const TEASER = `We shipped a 43% inference speedup and reverted it the same day.

+43% single-stream, lossless, tool-calling clean. Then we measured real traffic: parallel agents at 4–8 concurrent, where the "faster" config ran 3× slower.

Single-stream is the one regime a serving box never sees.

https://protolabs.studio/blog/speed-testing-inference-single-stream`;

const BODY_MD = `On 2026-06-25 we shipped a 43% inference speedup and reverted it the same day. dFlash block-diffusion speculative decoding took single-stream generation on the smart lane from 74.6 to 106.9 tok/s, lossless, tool-calling clean — every number on the bench said ship it. The same afternoon, live Prometheus data and gateway traffic attribution showed what the lane actually does when it is busy, and at that load the faster config was 3× slower than the one it replaced.

## The speedup that wasn't

Single-stream is the seductive benchmark. It takes one terminal and one loop, it produces a clean number in minutes, and it is the figure most model cards and vendor announcements quote, so it feels like the lingua franca of inference speed. It is also the one regime a serving box almost never sees. A lane that exists to serve one request at a time is an expensive space heater; the moment a queue forms, the question changes from how fast one stream decodes to how much work the box completes per second while people wait.

The lane's real busy state is parallel-agent fan-out at C=4–8 with a deep wait queue, and dFlash does not scale into it. Its draft accept rate falls to roughly 16% under load, which inflates verify batches by about 11× and saturates compute. Here is dFlash against the MTP baseline it displaced, swept across concurrency:

\`\`\`
aggregate tok/s   dFlash   MTP
C1                 110.7    73.2
C4                 219.7   269.9    ← crossover
C8                 458.5   545.4
C16                543.6   984.0
C32                503.7  1471.2    ← 3× slower
\`\`\`

At C=1, dFlash wins by 43%. By C=4 it has already lost. At C=32 it delivers about a third of the throughput. We went back to MTP within the day, and the lesson has outlasted the incident: a single-stream benchmark answers a question almost no production lane asks.

## What the field converged on

The remedies were not ours to invent. The field converged on a methodology, and after the dFlash revert we adopted it wholesale.

- **A regime matrix, not one number.** InferenceMAX defines ISL/OSL workloads (1k/1k for chat, 8k/1k for context-heavy and RAG traffic, 1k/8k for generation-heavy) and sweeps each across concurrency. The result reads as a throughput-versus-interactivity Pareto frontier, which is the shape the tradeoff actually has.
- **Goodput, not raw tok/s.** MLPerf frames it as the maximum throughput a config sustains while still meeting SLOs, for example TTFT ≤ 2 s and TPOT ≤ 50 ms. Raw aggregate throughput rewards configs that make every user miserable, because you can always push batch depth until the aggregate climbs while every individual stream crawls. Goodput only counts requests that met the SLO, which closes that loophole.
- **Client-side percentiles.** Report p50 and p99 as measured from the client, never server-side means scraped from \`/metrics\`.

## Five ways your own rig lies to you

Methodology gets you the right question. These are the ways the answer still comes back wrong, and each one silently skewed a real measurement on our rig before we caught it.

1. **Prefix caching poisons repeated-prompt tests.** On TP=2 we watched TTFT fall from 3077 ms to 29 ms after warmup, because a fixed prompt measures the cache, not the model. Use seeded random datasets with controlled lengths.
2. **First-hit JIT compiles read as latency spikes.** On the DiffusionGemma lane, Triton compiling kernels for shapes that graph capture had missed produced multi-second stalls. Warm up with shape sweeps before measuring, or you are benchmarking the compiler.
3. **Speculative-decoding accept rate is load-dependent.** The entire dFlash story reduces to this line. Any spec-decode number has to be reported per concurrency level, because MTP's roughly 79% accept rate scales and a 16% accept rate does not.
4. **Measure the regime you actually serve.** Gateway and Prometheus attribution (\`vllm:num_requests_running\`, per-user-agent breakdowns) tell you your real ISL, OSL, and concurrency. Benchmark that regime rather than the vendor's favorite one.
5. **Unmatched configs manufacture wins.** Our -O3 gains turned out to be leaner-config artifacts. An A/B at matched context length and sequence count showed torch-compile was a wash where the unmatched comparison had claimed +10%. Config parity or it didn't happen.

The fifth one is the sneakiest. Nothing in the -O3 run was wrong: the flag was set and the number was real, yet the comparison was meaningless, since the baseline had been carrying a heavier config the whole time. That failure mode survives any amount of careful measurement, which is why the fix is procedural rather than statistical.

## The harness

All of the above is scripted in \`lab/models/speed-test-v2.sh\`, a wrapper around \`vllm bench serve\`. It runs four regimes crossed with C = 1, 4, 8, 16, and 32, uses a seeded random dataset so prefix caching cannot flatter the results, and reports client-side TTFT and TPOT at p50 and p99, aggregate tok/s, and goodput against TTFT ≤ 2 s plus TPOT ≤ 50 ms. Output is JSON, in the schema that feeds the lab's quality-vs-VRAM board, so a speed run lands next to the quality and memory numbers for the same checkpoint instead of living in a scrollback buffer.

Two policy changes came with the script. Single-stream-only numbers are now banned from model cards in the lab, without exception; a card can include the C=1 row, but never only the C=1 row. And every quant card in the NVFP4/MTP release wave cites this methodology, so the numbers on those cards were produced exactly the way this post describes.

If you want to check any of it, run the harness: \`lab/models/speed-test-v2.sh\`, four regimes, five concurrency levels, JSON out. The single-stream row is in there too — read it last.`;

async function resolveSurfaceId(payload: Payload, slug: string): Promise<string | number | null> {
  const res = await payload.find({
    collection: "surface-templates",
    where: { surface_id: { equals: slug } },
    limit: 1,
    depth: 0,
  });
  return res.docs.length > 0 ? res.docs[0].id : null;
}

export async function seedSpeedTestSingleStream(payload: Payload): Promise<void> {
  payload.logger.info("[seed-speed-test] starting");

  const blogSurfaceId = await resolveSurfaceId(payload, "blog-opening");
  if (!blogSurfaceId) {
    payload.logger.error("[seed-speed-test] blog-opening surface not found — run `pnpm seed` first");
    return;
  }

  const twitterSurfaceId = await resolveSurfaceId(payload, "twitter-single");

  const body = await markdownToLexical(payload, BODY_MD);

  // ── Idea ──
  const ideaExisting = await payload.find({
    collection: "ideas",
    where: { title: { equals: BLOG_TITLE } },
    limit: 1,
  });
  let ideaId: string | number;
  if (ideaExisting.docs.length > 0) {
    ideaId = ideaExisting.docs[0].id;
    payload.logger.info(`[seed-speed-test] idea exists: ${ideaId}`);
  } else {
    const idea = await payload.create({
      collection: "ideas",
      data: {
        title: BLOG_TITLE,
        idea_status: "promoted",
        source: "GitHub issue protoContent#386 (intake channel)",
        summary:
          "Part 1 of the eval-honesty series. dFlash spec decoding was +43% single-stream and reverted the same day once live traffic attribution showed the lane's real busy state is C=4-8 fan-out, where dFlash is up to 3x slower than the MTP baseline. Methodology the lab adopted: regime matrix (InferenceMAX ISL/OSL), goodput under SLO (MLPerf), client-side percentiles; plus five rig-level gotchas (prefix caching, JIT compiles, load-dependent accept rate, regime mismatch, unmatched configs). Harness: lab/models/speed-test-v2.sh.",
        candidate_surfaces: [blogSurfaceId],
        tags: [
          { tag: "P2-show-the-work" },
          { tag: "inference" },
          { tag: "benchmarking" },
          { tag: "speculative-decoding" },
          { tag: "eval-honesty" },
        ],
      } as never,
    });
    ideaId = idea.id;
    payload.logger.info(`[seed-speed-test] created idea: ${ideaId}`);
  }

  // ── Outline ──
  const outlineExisting = await payload.find({
    collection: "outlines",
    where: { title: { equals: BLOG_TITLE } },
    limit: 1,
  });
  let outlineId: string | number;
  if (outlineExisting.docs.length > 0) {
    outlineId = outlineExisting.docs[0].id;
    payload.logger.info(`[seed-speed-test] outline exists: ${outlineId}`);
  } else {
    const outline = await payload.create({
      collection: "outlines",
      data: {
        title: BLOG_TITLE,
        outline_status: "locked",
        idea: ideaId,
        thesis:
          "A single-stream benchmark answers a question almost no production lane asks; measure the regime you actually serve — a matrix swept across concurrency, scored on goodput under SLO, from client-side percentiles.",
        opening_move:
          "We shipped a 43% single-stream speedup and reverted it the same day, because at the lane's real busy state (C=4-8 fan-out) the faster config was 3× slower than the one it replaced.",
        beats: [
          { title: "The speedup that wasn't", notes: "Single-stream is seductive and near-useless; dFlash vs MTP concurrency table, crossover at C=4, 3x slower at C=32." },
          { title: "What the field converged on", notes: "Regime matrix (InferenceMAX ISL/OSL), goodput under SLO (MLPerf), client-side p50/p99." },
          { title: "Five ways your own rig lies to you", notes: "Prefix caching, first-hit JIT compiles, load-dependent accept rate, regime mismatch, unmatched configs." },
          { title: "The harness", notes: "speed-test-v2.sh: 4 regimes x C{1,4,8,16,32}, seeded dataset, goodput, JSON out; single-stream-only banned from model cards." },
        ],
        closing_turn:
          "Run the harness — four regimes, five concurrency levels, JSON out. The single-stream row is in there too; read it last.",
        primary_surface: blogSurfaceId,
        target_length: "~850 words (blog breakdown)",
      } as never,
    });
    outlineId = outline.id;
    payload.logger.info(`[seed-speed-test] created outline: ${outlineId}`);
  }

  // ── Draft ──
  const draftExisting = await payload.find({
    collection: "drafts",
    where: { title: { equals: BLOG_TITLE } },
    limit: 1,
  });
  let draftId: string | number;
  if (draftExisting.docs.length > 0) {
    draftId = draftExisting.docs[0].id;
    payload.logger.info(`[seed-speed-test] draft exists, skipping: ${draftId}`);
  } else {
    const draft = await payload.create({
      collection: "drafts",
      data: {
        title: BLOG_TITLE,
        draft_status: "locked",
        outline: outlineId,
        body,
        voice_spec_revision: "v5.0",
        ai_origin: "ai-draft-human-edited",
      } as never,
    });
    draftId = draft.id;
    payload.logger.info(`[seed-speed-test] created draft: ${draftId}`);
  }

  // ── Blog Cut ──
  const blogCutTitle = `${BLOG_TITLE} — blog`;
  const blogCutExisting = await payload.find({
    collection: "cuts",
    where: { title: { equals: blogCutTitle } },
    limit: 1,
  });
  let blogCutId: string | number;
  if (blogCutExisting.docs.length > 0) {
    blogCutId = blogCutExisting.docs[0].id;
    payload.logger.info(`[seed-speed-test] blog cut exists: ${blogCutId}`);
  } else {
    const blogCut = await payload.create({
      collection: "cuts",
      data: {
        title: blogCutTitle,
        cut_status: "approved",
        draft: draftId,
        surface: blogSurfaceId,
        content: "Full blog post — body rendered from draft.",
      } as never,
    });
    blogCutId = blogCut.id;
    payload.logger.info(`[seed-speed-test] created blog cut: ${blogCutId}`);
  }

  // ── Blog Publication ──
  const pubExisting = await payload.find({
    collection: "publications",
    where: { slug: { equals: BLOG_SLUG } },
    limit: 1,
  });
  if (pubExisting.docs.length > 0) {
    const doc = pubExisting.docs[0] as { id: string | number; body_markdown?: string | null };
    if (!doc.body_markdown) {
      await payload.update({ collection: "publications", id: doc.id, data: { body_markdown: BODY_MD } as never });
      payload.logger.info(`[seed-speed-test] backfilled body_markdown: ${doc.id}`);
    } else {
      payload.logger.info(`[seed-speed-test] publication exists, skipping: ${doc.id}`);
    }
  } else {
    await payload.create({
      collection: "publications",
      data: {
        title: BLOG_TITLE,
        pub_status: "published",
        cut: blogCutId,
        channel: "blog",
        slug: BLOG_SLUG,
        excerpt: EXCERPT,
        body,
        body_markdown: BODY_MD,
        scheduled_date: PUBLISHED_AT,
        published_date: PUBLISHED_AT,
      } as never,
    });
    payload.logger.info(`[seed-speed-test] created blog publication: slug=${BLOG_SLUG}`);
  }

  // ── Teaser: twitter Cut + Publication (the spoke to the deep dive) ──
  // pub_status stays "scheduled" — there's no auto-publish to X, so the operator
  // posts it by hand and flips it to "published". Copy lives on the Cut.
  if (twitterSurfaceId) {
    const teaserCutTitle = `${BLOG_TITLE} — teaser`;
    const teaserCutExisting = await payload.find({
      collection: "cuts",
      where: { title: { equals: teaserCutTitle } },
      limit: 1,
    });
    let teaserCutId: string | number;
    if (teaserCutExisting.docs.length > 0) {
      teaserCutId = teaserCutExisting.docs[0].id;
      payload.logger.info(`[seed-speed-test] teaser cut exists: ${teaserCutId}`);
    } else {
      const teaserCut = await payload.create({
        collection: "cuts",
        data: {
          title: teaserCutTitle,
          cut_status: "approved",
          draft: draftId,
          surface: twitterSurfaceId,
          content: TEASER,
        } as never,
      });
      teaserCutId = teaserCut.id;
      payload.logger.info(`[seed-speed-test] created teaser cut: ${teaserCutId}`);
    }

    const teaserPubExisting = await payload.find({
      collection: "publications",
      where: { slug: { equals: TWITTER_SLUG } },
      limit: 1,
    });
    if (teaserPubExisting.docs.length > 0) {
      payload.logger.info(`[seed-speed-test] teaser publication exists, skipping: ${teaserPubExisting.docs[0].id}`);
    } else {
      await payload.create({
        collection: "publications",
        data: {
          title: `${BLOG_TITLE} — teaser`,
          pub_status: "scheduled",
          cut: teaserCutId,
          channel: "twitter",
          slug: TWITTER_SLUG,
          scheduled_date: PUBLISHED_AT,
        } as never,
      });
      payload.logger.info(`[seed-speed-test] created teaser publication: slug=${TWITTER_SLUG}`);
    }
  } else {
    payload.logger.warn("[seed-speed-test] twitter-single surface not found — skipping teaser");
  }

  payload.logger.info("[seed-speed-test] done");
}
