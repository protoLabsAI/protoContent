/**
 * Seed the WebMCP blog hub — the canonical, peer-voice breakdown (ADR 0008
 * folds the staged launch kit's blog into this one hub). Points to the live
 * ORBIS editor, the /learn how-to, and the WebMCP talk.
 *
 * Creates the chain Idea -> Outline -> Draft -> blog Cut -> Publication.
 * Body authored in Markdown via markdownToLexical. Idempotent; never
 * overwrites a published body.
 */

import type { Payload } from "payload";

import { markdownToLexical } from "./lib/markdown";

const BLOG_TITLE = "Give an agent your real authoring surface, not a toy";
const BLOG_SLUG = "webmcp-authoring-surface";
const PUBLISHED_AT = "2026-06-24T16:00:00.000Z";

const EXCERPT =
  "Every WebMCP tutorial stops at the toy tool. The hard part is exposing a real authoring surface, so the agent runs the same validation your human UI does. An agent authoring a live GLSL shader in ORBIS, and the one rule that keeps it on the human's path.";

const BODY_MD = `The orb that draws our voice companion is a GLSL shader. As of this week, an agent writes that shader itself. It declares the uniforms, wires the audio reactivity, and watches the result compile in the live preview. It authors through the same editor a person uses, over WebMCP, and we built no API for it to call. That last part is the whole point, and it's the part every WebMCP tutorial skips.

WebMCP is the new way a web page hands an agent typed, callable tools instead of making it screenshot the DOM and guess where to click. It went to a public origin trial in Chrome 149 this month, so it runs on real users now, not just behind a flag. A page registers tools on \`navigator.modelContext\`; the agent reads what the page can do and calls it directly.

Every "make your site agent-ready" guide demos the same toy, a tool that fills a form, clicks a button, or returns the page title. Useful, and not the hard part. The hard part is the question none of them answer: when the agent calls your tool, does it run the same validation and runtime your human UI runs, or a second path you now have to keep in sync? Build the second path and the agent drifts from what people actually see. Skip the validation and you've handed it a way to commit what a person never could.

Our orb editor declares all 20 of its authoring tools on WebMCP. An agent calls \`get_authoring_guide\` to learn the GLSL contract, \`add_uniform\` for a value it needs, \`set_fragment_shader\` with the code, \`add_control\` to expose a slider. Every call drives the exact editor state your mouse drives, so the preview reacts the moment a shader compiles clean.

The discipline is in what we didn't build: a separate agent API. Every shader the agent writes runs through the same \`validateOrbDefinition\` and the real WebGL \`compileCheck\` a human edit runs. A bad shader commits nothing and returns the verbatim compiler log. The last good orb keeps rendering, the agent reads the error, and it tries again. It iterates against the actual runtime, not a mock of it.

That pattern generalizes past shaders. You almost certainly already have a validated path, the code that runs when a person clicks save, the schema check and permission gate that reject bad input and say why. Expose that path as the tool. Don't write a parallel one for the agent. When the tool is your real validator, three things come free: the agent can't commit anything a human couldn't, its errors are your errors verbatim so it can fix them, and you maintain one surface instead of two that drift apart. A WebMCP tool that wraps a fresh code path is a demo. A WebMCP tool that wraps the path you already ship is infrastructure.

The security falls out the same way. WebMCP tools run in the user's own logged-in session, scoped to the origin, so the agent gets exactly the access the person sitting there has. No token handoff, no separate auth to get wrong.

Today the public editor is agent-authorable, with no backend and nothing uploaded. Next the companion drives it by voice: "give it a slow indigo pulse that brightens when I speak," and ORBIS re-authors its own face.

The editor is live at [orbis.protolabs.studio/editor/](https://orbis.protolabs.studio/editor/). The [step-by-step for exposing your own validated surface](/learn/expose-a-webmcp-authoring-surface) is in the how-to, and the [WebMCP talk](https://www.youtube.com/watch?v=ivHYOwMRayc) that frames the standard is worth the watch.`;

async function resolveSurfaceId(payload: Payload, slug: string): Promise<string | number | null> {
  const res = await payload.find({
    collection: "surface-templates",
    where: { surface_id: { equals: slug } },
    limit: 1,
    depth: 0,
  });
  return res.docs.length > 0 ? res.docs[0].id : null;
}

export async function seedWebmcpBlogHub(payload: Payload): Promise<void> {
  payload.logger.info("[seed-webmcp-blog-hub] starting");

  const blogSurfaceId = await resolveSurfaceId(payload, "blog-opening");
  if (!blogSurfaceId) {
    payload.logger.error("[seed-webmcp-blog-hub] blog-opening surface not found — run `pnpm seed` first");
    return;
  }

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
  } else {
    const idea = await payload.create({
      collection: "ideas",
      data: {
        title: BLOG_TITLE,
        idea_status: "promoted",
        source: "ORBIS #532 (agents author orbs over WebMCP) + the WebMCP origin trial (Chrome 149)",
        summary:
          "Peer-voice breakdown / hub for the WebMCP authoring work. Thesis: every WebMCP tutorial stops at the toy tool; the real discipline is exposing your validated authoring surface so the agent runs the same path as the human, not a parallel one that drifts. Worked example: ORBIS authoring a live GLSL shader. Points to the /learn how-to + the live editor.",
        candidate_surfaces: [blogSurfaceId],
        tags: [
          { tag: "P2-show-the-work" },
          { tag: "webmcp" },
          { tag: "orbis" },
          { tag: "agent-authoring" },
        ],
      } as never,
    });
    ideaId = idea.id;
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
  } else {
    const outline = await payload.create({
      collection: "outlines",
      data: {
        title: BLOG_TITLE,
        outline_status: "locked",
        idea: ideaId,
        thesis:
          "Expose the validated authoring surface you already have, not a parallel agent path. When the agent tool IS your real validator, it can't commit what a human couldn't, its errors are your errors, and you maintain one surface instead of two that drift.",
        opening_move:
          "The orb that draws our companion is a GLSL shader. An agent now writes that shader itself, through the same editor a person uses, over WebMCP, with no API we built for it to call.",
        beats: [
          { title: "WebMCP in a breath", notes: "navigator.modelContext, origin trial Chrome 149, typed tools vs screenshot." },
          { title: "The flood and the gap", notes: "Every tutorial stops at the toy tool. Same runtime as the human, or a parallel path that drifts?" },
          { title: "What ORBIS does", notes: "20-tool authoring surface; same validateOrbDefinition + WebGL compileCheck; verbatim compiler log; retry." },
          { title: "The rule (pattern to steal)", notes: "Expose the validated path you already have. Demo vs infrastructure." },
          { title: "Pointers", notes: "Editor, /learn how-to, WebMCP talk." },
        ],
        closing_turn:
          "A WebMCP tool that wraps a fresh code path is a demo. One that wraps the path you already ship is infrastructure.",
        primary_surface: blogSurfaceId,
        target_length: "~650 words (blog breakdown)",
      } as never,
    });
    outlineId = outline.id;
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
      payload.logger.info(`[seed-webmcp-blog-hub] backfilled body_markdown: ${doc.id}`);
    } else {
      payload.logger.info(`[seed-webmcp-blog-hub] publication exists, skipping: ${doc.id}`);
    }
  } else {
    await payload.create({
      collection: "publications",
      data: {
        title: BLOG_TITLE,
        // Held back — not public yet (operator decision). Flip to "published"
        // when ready (admin, or here + re-seed).
        pub_status: "scheduled",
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
    payload.logger.info(`[seed-webmcp-blog-hub] created blog publication: slug=${BLOG_SLUG}`);
  }

  payload.logger.info("[seed-webmcp-blog-hub] done");
}
