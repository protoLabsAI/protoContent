/**
 * Seed the A2A fleet migration blog post into the content pipeline.
 *
 * Creates the full pipeline chain: Idea -> Outline -> Draft -> Cuts -> Publications.
 * First published blog post for protoLabs.studio.
 *
 * Idempotent: skips creating records that already exist (by title, or slug for
 * publications), but refreshes the draft + publication body on every run so content
 * fixes (e.g. linked references) land without deleting the record first.
 */

import { createHash } from "node:crypto";

import type { Payload } from "payload";

// ─────────────────────────────────────────────────────────────────────────────
// Reference → link
// ─────────────────────────────────────────────────────────────────────────────
// The fleet repos are public, so inline references in the prose (ws#751,
// protoAgent#476, ADR-0006 …) become real GitHub links. `ws` = protoWorkstacean.

const REPO_BY_KEY: Record<string, string> = {
  ws: "protoWorkstacean",
  protoAgent: "protoAgent",
  ORBIS: "ORBIS",
  roxy: "roxy",
  protoPen: "protoPen",
};

const ADR_URLS: Record<string, string> = {
  "ADR-0006":
    "https://github.com/protoLabsAI/protoWorkstacean/blob/main/docs/decisions/0006-a2a-1.0-canonical-sdks-and-protolabs-conventions-layer.md",
  "ADR-0007":
    "https://github.com/protoLabsAI/protoWorkstacean/blob/main/docs/decisions/0007-workstacean-as-fleet-a2a-gateway.md",
};

// ADR-0006 | ws#751 | protoAgent#476 | ORBIS#354 | roxy#17 | protoPen#143
const REF_RE = /(ADR-\d{4}|(?:ws|protoAgent|ORBIS|roxy|protoPen)#\d+)/g;

function refUrl(ref: string): string | null {
  if (ref.startsWith("ADR-")) {
    return ADR_URLS[ref] ?? "https://github.com/protoLabsAI/protoWorkstacean/tree/main/docs/decisions";
  }
  const [key, num] = ref.split("#");
  const repo = REPO_BY_KEY[key];
  // /issues/N redirects to /pull/N when the number is a PR, so it works for both.
  return repo ? `https://github.com/protoLabsAI/${repo}/issues/${num}` : null;
}

function textNode(text: string) {
  return { type: "text", format: 0, style: "", mode: "normal", detail: 0, text, version: 1 };
}

// Payload Lexical LinkNode (custom URL, v3). `id` is a 24-char hex, derived from the
// URL so re-seeds are deterministic.
function linkNode(text: string, url: string) {
  return {
    type: "link",
    fields: { linkType: "custom", url, newTab: true },
    id: createHash("md5").update(url).digest("hex").slice(0, 24),
    format: "",
    indent: 0,
    direction: "ltr",
    version: 3,
    children: [textNode(text)],
  };
}

// Split a paragraph into inline children, turning any known reference into a link.
// REF_RE only matches the specific ref shapes, so plain prose (e.g. bare "ORBIS")
// is untouched.
function inlineChildren(text: string): unknown[] {
  const out: unknown[] = [];
  let last = 0;
  for (const m of text.matchAll(REF_RE)) {
    const ref = m[0];
    const url = refUrl(ref);
    if (url == null || m.index == null) continue;
    if (m.index > last) out.push(textNode(text.slice(last, m.index)));
    out.push(linkNode(ref, url));
    last = m.index + ref.length;
  }
  if (last < text.length) out.push(textNode(text.slice(last)));
  return out.length > 0 ? out : [textNode(text)];
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function richTextParagraphs(...texts: string[]) {
  return {
    root: {
      type: "root",
      format: "",
      indent: 0,
      direction: "ltr",
      version: 1,
      children: texts.map((p) => ({
        type: "paragraph",
        format: "",
        indent: 0,
        direction: "ltr",
        textFormat: 0,
        textStyle: "",
        version: 1,
        children: inlineChildren(p),
      })),
    },
  };
}

function richTextBody(sections: { heading?: string; paragraphs: string[] }[]) {
  const children: unknown[] = [];
  for (const section of sections) {
    if (section.heading) {
      children.push({
        type: "heading",
        format: "",
        indent: 0,
        direction: "ltr",
        level: 2,
        version: 1,
        children: [
          {
            type: "text",
            format: 0,
            style: "",
            mode: "normal",
            detail: 0,
            text: section.heading,
            version: 1,
          },
        ],
      });
    }
    for (const p of section.paragraphs) {
      children.push({
        type: "paragraph",
        format: "",
        indent: 0,
        direction: "ltr",
        textFormat: 0,
        textStyle: "",
        version: 1,
        children: inlineChildren(p),
      });
    }
  }
  return {
    root: {
      type: "root",
      format: "",
      indent: 0,
      direction: "ltr",
      version: 1,
      children,
    },
  };
}

async function resolveSurfaceId(payload: Payload, slug: string): Promise<string | number | null> {
  const res = await payload.find({
    collection: "surface-templates",
    where: { surface_id: { equals: slug } },
    limit: 1,
    depth: 0,
  });
  if (res.docs.length > 0) return res.docs[0].id;
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Content
// ─────────────────────────────────────────────────────────────────────────────

const BLOG_TITLE = "Migrating a polyglot agent fleet to A2A 1.0";

const BLOG_BODY_SECTIONS: { heading?: string; paragraphs: string[] }[] = [
  {
    paragraphs: [
      "A2A 1.0.1 shipped May 28, 2026. Our fleet — one TypeScript hub fronting six Python agents — was running 0.3 in production. The migration deleted 6,000 lines of hand-rolled protocol handlers and caught three bugs our test suite had missed.",
    ],
  },
  {
    heading: "The fleet on 0.3",
    paragraphs: [
      "protoWorkstacean sits at the top — TypeScript, Payload-based, the orchestration layer. Below it: protoAgent (task execution), ORBIS (knowledge retrieval), roxy (content operations), protoPen (security research), and two more. Seven agents, two languages, one protocol version.",
      "All communication ran through A2A 0.3. The hub dispatched tasks, the agents reported status, the protocol carried the telemetry. It worked — until 1.0 dropped.",
      "Breaking changes from 0.3 to 1.0: agent.json replaced by agent-card.json URI, combined notification configs, enum format alignment across the board, the final field removed, extendedAgentCard folded into AgentCapabilities, OAuth 2.0 modernization, /v1/ URL prefixes stripped, and the application protocol separated from transport mappings. The upstream release notes list the changes; they don't tell you what breaks when six agents are talking to each other mid-migration.",
    ],
  },
  {
    heading: "Delete the hand-rolled layer",
    paragraphs: [
      "Before the migration, the fleet ran custom protocol handlers — hand-rolled request/response parsing, custom notification dispatch, manual card generation. That layer existed because 0.3 SDKs were thin. By 1.0, both @a2a-js/sdk (TypeScript) and a2a-sdk (Python, async-first) had matured.",
      "ADR-0006 in protoWorkstacean made the call: adopt the canonical SDKs, delete the hand-rolled handlers, and build a thin conventions layer on top. The conventions layer — protolabs-a2a — ships shared patterns (card generation, task lifecycle hooks, fleet telemetry) without re-implementing the protocol. MIT-licensed, patterns to study and steal, not a product to adopt.",
      "Result: 6,000 LOC of custom handlers deleted (ws#751). The fleet runs the SDKs plus ~400 LOC of conventions. When the SDK updates, the fleet updates. When the spec changes, the SDK absorbs the diff.",
    ],
  },
  {
    heading: "The breaking changes that bit us",
    paragraphs: [
      "Not every spec change hits the same way. Three caused real pain during the migration.",
      "Member-discriminated Parts. The 0.3 Parts structure used a discriminator field. 1.0 aligns with the canonical enum format — every Part type carries its own discriminator. In TypeScript, ts-proto generates the shape correctly and content.$case disambiguates at runtime. In Python, the SDK handles it, but our hand-rolled handlers had assumed the old shape. Deleting those handlers (above) fixed it — but the false alarm cost a morning. The in-memory shape (ts-proto's discriminated union) looked different from the wire format (flattened proto3-JSON), but the wire was byte-identical across SDKs. Confusion, not a bug.",
      "The TASK_STATE_* enums shifted. 0.3 used snake_case; 1.0 aligns to the spec's canonical format. Every agent's task dispatch had to update. Straightforward find-and-replace in TypeScript. In Python, the a2a-sdk's async task loop caught the mismatch at type-check time — the typed SDK saved a runtime failure here.",
      "The worldstate-delta MIME type was missing its -v1 suffix. Our conventions layer declared worldstate-delta-v1; the wire emitted worldstate-delta. The agent accepted it without error — the MIME parser was permissive — but downstream consumers expecting the versioned suffix failed silently. Caught in smoke tests, not unit tests.",
    ],
  },
  {
    heading: "Custom extensions as first-class",
    paragraphs: [
      "The fleet needed to carry telemetry — cost, confidence, worldstate deltas, tool calls — through the protocol. A2A 1.0's AgentExtension mechanism made this first-class.",
      "Four extensions registered across the fleet: cost-v1 (per-task token cost), confidence-v1 (model self-assessment), worldstate-delta-v1 (state changes between task steps), and tool-call-v1 (raw tool invocation records). Fleet telemetry rides the protocol instead of a side channel. One less infrastructure dependency.",
    ],
  },
  {
    heading: "The hub as an A2A gateway",
    paragraphs: [
      "ADR-0007 documents the architecture: protoWorkstacean fronts every agent through a single endpoint. In-process agents (content ops, task dispatch) and remote agents (protoAgent, ORBIS) share the same gateway. Per-agent cards keep the boundaries clean — each agent publishes its own agent-card.json, the hub routes to the right backend.",
      "Multi-tenancy on a single endpoint. One URL, seven agents, per-agent cards, per-agent routing. The gateway pattern generalizes — any fleet that wants a single ingress point can steal it.",
    ],
  },
  {
    heading: "Rollout reality",
    paragraphs: [
      "The 0.3-to-1.0 migration was a flag-day cutover. No roll-forward path existed — 0.3 and 1.0 agents couldn't interoperate during a rolling upgrade. The interop gap was tracked upstream; the fleet cut over in one deploy.",
      "Smoke tests caught real bugs. Path-403: the gateway was rejecting valid agent-card.json requests because the route handler still expected the old agent.json path. Extension mismatch: one agent declared four extensions but emitted two — the smoke test compared declared vs emitted and flagged the gap before it hit production.",
      "Lesson: smoke tests that verify declared vs emitted are worth the build time. Unit tests verify your code; smoke tests verify your contract.",
    ],
  },
  {
    heading: "The deeper lessons",
    paragraphs: [
      "Declared doesn't mean emitted. An agent can declare an extension in its card and fail to emit it in practice. The mismatch is silent until a downstream consumer depends on it. Verify the contract end-to-end, not just at the declaration point.",
      "Structured-output enforcement is genuinely hard. protoAgent#476 documents the issue: the model ignores response_format: json_schema when the prompt doesn't constrain it enough. The fix isn't a flag — it's prompt structure. The model needs the schema baked into the system prompt, not just the API call.",
      "Deterministic gates beat LLM gates. ws#757: we replaced an LLM-based routing decision with a deterministic rule engine. Same accuracy, zero hallucination risk, 10ms instead of 800. If the decision can be encoded as rules, encode it. Don't put a model where a switch statement does the job.",
      "The migration wasn't hard because the spec changed. It was hard because the spec changed across two languages, two SDKs, and six agents that had to keep talking to each other while we changed the contract. The patterns that matter: canonical SDKs over hand-rolled handlers, a thin conventions layer that ships shared behavior without re-implementing the protocol, and smoke tests that verify the contract between what you declare and what you emit.",
    ],
  },
];

const TWITTER_THREAD_CONTENT = `[1/] A2A 1.0.1 shipped. Our fleet — 1× TypeScript hub, 6× Python agents — was running 0.3 in production. The migration deleted 6,000 lines of hand-rolled handlers and caught 3 bugs our test suite missed.

[2/] Before: custom protocol handlers, manual card generation, notification dispatch written from scratch. After: canonical SDKs (@a2a-js/sdk, a2a-sdk) + ~400 LOC of shared conventions. When the SDK updates, the fleet updates.

[3/] Breaking changes that bit us: member-discriminated Parts (false alarm — wire was fine, in-memory shape confused us), TASK_STATE_* enum shifts (caught at type-check in Python, find-and-replace in TS), worldstate-delta MIME missing -v1 suffix (silent failure, caught in smoke tests).

[4/] Smoke tests that verify declared vs emitted caught real bugs. One agent declared 4 extensions, emitted 2. Unit tests pass. Smoke tests fail. The contract is the wire, not the declaration.

[5/] Deeper lessons: structured-output enforcement is genuinely hard (model ignores response_format without prompt constraints), deterministic gates beat LLM gates (same accuracy, zero hallucination, 10ms vs 800ms). If it can be rules, make it rules.

[6/] The patterns: canonical SDKs, thin conventions layer, smoke tests that verify the wire. protoLabs.studio`;

// ─────────────────────────────────────────────────────────────────────────────
// Exported seed function
// ─────────────────────────────────────────────────────────────────────────────

export async function seedA2AMigration(payload: Payload): Promise<void> {
  payload.logger.info("[seed-a2a-migration] starting");

  const blogSurfaceId = await resolveSurfaceId(payload, "blog-opening");
  const twitterSurfaceId = await resolveSurfaceId(payload, "twitter-thread");

  if (!blogSurfaceId) {
    payload.logger.error("[seed-a2a-migration] blog-opening surface not found");
    return;
  }
  if (!twitterSurfaceId) {
    payload.logger.error("[seed-a2a-migration] twitter-thread surface not found");
    return;
  }

  // ── Idea ──
  const ideaExisting = await payload.find({
    collection: "ideas",
    where: { title: { equals: BLOG_TITLE } },
    limit: 1,
  });
  let ideaId: string | number;
  if (ideaExisting.docs.length > 0) {
    ideaId = ideaExisting.docs[0].id;
    payload.logger.info(`[seed-a2a-migration] idea exists: ${ideaId}`);
  } else {
    const idea = await payload.create({
      collection: "ideas",
      data: {
        title: BLOG_TITLE,
        idea_status: "promoted",
        source: "fleet:a2a-migration (protoWorkstacean ADR-0006, ADR-0007, ws#751, protoAgent#453, protoAgent#476, ws#757)",
        summary:
          "War-story on migrating protoLabs fleet from A2A 0.3 to 1.0 — TypeScript hub + 6 Python agents, cross-SDK, in production. 6,000 LOC deleted, 3 bugs caught.",
        raw_notes: richTextParagraphs(
          "Source artifacts: protoWorkstacean ADR-0006 (canonical SDKs), ADR-0007 (fleet gateway), spike findings on A2A 1.0. Migration PRs: ws#751 (hub), protoAgent#453, ORBIS#354, roxy#17, protoPen#143. Conventions layer: protoLabsAI/protolabs-a2a v0.1.0. Deeper lessons: protoAgent#476 (structured-output), ws#757 (deterministic gates).",
        ),
        candidate_surfaces: [blogSurfaceId, twitterSurfaceId],
        tags: [
          { tag: "P2-show-the-work" },
          { tag: "a2a" },
          { tag: "migration" },
          { tag: "protocol" },
          { tag: "fleet" },
          { tag: "polyglot" },
        ],
      } as never,
    });
    ideaId = idea.id;
    payload.logger.info(`[seed-a2a-migration] created idea: ${ideaId}`);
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
    payload.logger.info(`[seed-a2a-migration] outline exists: ${outlineId}`);
  } else {
    const outline = await payload.create({
      collection: "outlines",
      data: {
        title: BLOG_TITLE,
        outline_status: "locked",
        idea: ideaId,
        thesis:
          "A polyglot A2A fleet migration isn't a spec diff — it's a protocol contract rewrite across two languages, two SDKs, and six agents. Here's what broke, what we deleted, and what we learned.",
        opening_move:
          "A2A 1.0 dropped. Our fleet — one TypeScript hub fronting six Python agents — was running 0.3 in production. The migration deleted 6,000 lines of hand-rolled handlers and caught three bugs our test suite missed.",
        beats: [
          { title: "The fleet on 0.3", notes: "Setup: 1x TS hub, 6x Python agents, why we were on 0.3, what 1.0 changed" },
          { title: "Delete the hand-rolled layer", notes: "Canonical SDKs + thin protolabs-a2a conventions. LOC count, what we lost, what we gained. ADR-0006." },
          { title: "The breaking changes that bit us", notes: "Parts discriminator, TASK_STATE enums, worldstate-delta MIME. In-memory vs wire confusion. False alarm vs real bug." },
          { title: "Custom extensions as first-class", notes: "cost-v1, confidence-v1, worldstate-delta-v1, tool-call-v1 as AgentExtensions. Fleet telemetry on the protocol." },
          { title: "The hub as an A2A gateway", notes: "Multi-tenancy: one endpoint, every agent. Per-agent cards. ADR-0007." },
          { title: "Rollout reality", notes: "Flag-day cutover, 0.3/1.0 interop gap, smoke tests (path-403, declared vs emitted extensions)." },
          { title: "The deeper lessons", notes: "Declared != emitted. Structured-output enforcement (protoAgent#476). Deterministic gates beat LLM gates (ws#757). Patterns that matter." },
        ],
        closing_turn:
          "The migration wasn't hard because the spec changed. It was hard because the spec changed across two languages, two SDKs, and six agents that had to keep talking to each other while we changed the contract. The patterns — canonical SDKs, thin conventions layer, smoke tests that verify declared vs emitted — are the ones that matter.",
        primary_surface: blogSurfaceId,
        secondary_surfaces: [twitterSurfaceId],
        target_length: "2,500-4,000 words (blog), 6 tweets (thread)",
      } as never,
    });
    outlineId = outline.id;
    payload.logger.info(`[seed-a2a-migration] created outline: ${outlineId}`);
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
    // Refresh the body so a re-seed picks up content fixes (e.g. linked references).
    await payload.update({
      collection: "drafts",
      id: draftId,
      data: { body: richTextBody(BLOG_BODY_SECTIONS) } as never,
    });
    payload.logger.info(`[seed-a2a-migration] draft exists — body refreshed: ${draftId}`);
  } else {
    const draftBody = richTextBody(BLOG_BODY_SECTIONS);
    const draft = await payload.create({
      collection: "drafts",
      data: {
        title: BLOG_TITLE,
        draft_status: "locked",
        outline: outlineId,
        body: draftBody,
        voice_spec_revision: "v5.0",
        ai_origin: "ai-draft-human-edited",
      } as never,
    });
    draftId = draft.id;
    payload.logger.info(`[seed-a2a-migration] created draft: ${draftId}`);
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
    payload.logger.info(`[seed-a2a-migration] blog cut exists: ${blogCutId}`);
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
    payload.logger.info(`[seed-a2a-migration] created blog cut: ${blogCutId}`);
  }

  // ── Twitter Cut ──
  const twitterCutTitle = `${BLOG_TITLE} — twitter thread`;
  const twitterCutExisting = await payload.find({
    collection: "cuts",
    where: { title: { equals: twitterCutTitle } },
    limit: 1,
  });
  let twitterCutId: string | number;
  if (twitterCutExisting.docs.length > 0) {
    twitterCutId = twitterCutExisting.docs[0].id;
    payload.logger.info(`[seed-a2a-migration] twitter cut exists: ${twitterCutId}`);
  } else {
    const twitterCut = await payload.create({
      collection: "cuts",
      data: {
        title: twitterCutTitle,
        cut_status: "approved",
        draft: draftId,
        surface: twitterSurfaceId,
        content: TWITTER_THREAD_CONTENT,
      } as never,
    });
    twitterCutId = twitterCut.id;
    payload.logger.info(`[seed-a2a-migration] created twitter cut: ${twitterCutId}`);
  }

  // ── Blog Publication ──
  const blogSlug = "a2a-fleet-migration-03-to-10";
  const blogPubExisting = await payload.find({
    collection: "publications",
    where: { slug: { equals: blogSlug } },
    limit: 1,
  });
  if (blogPubExisting.docs.length > 0) {
    // Refresh the published body so a re-seed pushes content fixes (e.g. linked refs).
    await payload.update({
      collection: "publications",
      id: blogPubExisting.docs[0].id,
      data: { body: richTextBody(BLOG_BODY_SECTIONS) } as never,
    });
    payload.logger.info(
      `[seed-a2a-migration] blog publication exists — body refreshed: ${blogPubExisting.docs[0].id}`,
    );
  } else {
    const now = new Date().toISOString();
    const draftBody = richTextBody(BLOG_BODY_SECTIONS);
    await payload.create({
      collection: "publications",
      data: {
        title: BLOG_TITLE,
        pub_status: "published",
        cut: blogCutId,
        channel: "blog",
        slug: blogSlug,
        excerpt:
          "Migrating a polyglot agent fleet from A2A 0.3 to 1.0 — 6,000 lines deleted, 3 bugs caught, patterns extracted.",
        body: draftBody,
        scheduled_date: now,
        published_date: now,
      } as never,
    });
    payload.logger.info(`[seed-a2a-migration] created blog publication: slug=${blogSlug}`);
  }

  // ── Twitter Publication ──
  const twitterSlug = `${blogSlug}-twitter`;
  const twitterPubExisting = await payload.find({
    collection: "publications",
    where: { slug: { equals: twitterSlug } },
    limit: 1,
  });
  if (twitterPubExisting.docs.length > 0) {
    payload.logger.info(`[seed-a2a-migration] twitter publication exists: ${twitterPubExisting.docs[0].id}`);
  } else {
    const now = new Date().toISOString();
    await payload.create({
      collection: "publications",
      data: {
        title: `${BLOG_TITLE} — thread`,
        pub_status: "scheduled",
        cut: twitterCutId,
        channel: "twitter",
        slug: twitterSlug,
        scheduled_date: now,
      } as never,
    });
    payload.logger.info(`[seed-a2a-migration] created twitter publication: slug=${twitterSlug}`);
  }

  payload.logger.info("[seed-a2a-migration] done");
}
