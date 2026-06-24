/**
 * Seed the "agent-first web / provenance" breakdown into the content pipeline.
 *
 * A breakdown of "Towards an Agent-First Web" (arXiv 2606.19116). Thesis:
 * everyone argues about agent access; the fight that decides whether the
 * agent-first web is worth reading is provenance, and it's the one part a
 * principles paper can't ship.
 *
 * Creates the chain Idea -> Outline -> Draft -> blog Cut -> Publication.
 * published_date is fixed to 2026-06-18 — the day after the paper went up
 * (submitted 2026-06-17) — not the seed run date.
 *
 * The body is authored in Markdown and converted to Lexical via
 * markdownToLexical (see seed/lib/markdown). Write prose, not node trees.
 * Idempotent: skips any record whose title (or slug for the publication)
 * already exists; a published body is the source of truth and is never
 * overwritten by a re-seed.
 */

import type { Payload } from "payload";

import { markdownToLexical } from "./lib/markdown";

// Day after the paper (2026-06-17). Fixed so a re-seed doesn't drift the date.
const PUBLISHED_AT = "2026-06-18T15:00:00.000Z";

const BLOG_TITLE = "We tag where our content came from. The web can't.";
const BLOG_SLUG = "agent-first-web-provenance";

const EXCERPT =
  "Everyone's arguing about agent access. The fight that decides whether the agent-first web is worth reading is provenance, and it's the one part a principles paper can't ship.";

// Teaser — the spoke that drives to the deep dive. One claim + the link.
const TWITTER_SLUG = `${BLOG_SLUG}-twitter`;
const TEASER = `Every post we publish records where it came from: human-written, or model-drafted then human-edited. A new paper wants that tag on every page of the web, signed and verifiable. Why that fight won't resolve like the access one:
https://protolabs.studio/blog/agent-first-web-provenance`;

const BODY_MD = `Every post we publish carries a field for where it came from: written by a human, or drafted by a model and edited by one of us. It costs one column on a database row, because we own both ends of the loop — the model that writes and the model that trains on what it wrote. "Towards an Agent-First Web" ([arXiv 2606.19116](https://arxiv.org/abs/2606.19116)) wants that same tag on every page of the web, signed and checkable against a public key. That's the gap between a database field and a 30-year coordination problem.

The paper redesigns the web for agents across three layers: access, economics, and content. Ten principles. Nine are about who gets in and who pays. The tenth is provenance, the only one that decides whether an agent-first web is worth reading, and the only one nobody can force.

Provenance is there to stop what the paper calls epistemic recursion. A model trains on the web, agents write pages, the next model trains on those pages, and each pass drifts further from anything a human checked. Run it long enough and the web stops recording what people found out and starts recording what models said models said. A source, or a hall of mirrors that quotes itself. Provenance is what tells them apart: where a claim came from, not whether it reads as plausible.

The paper's fix is clean. Content carries provenance as a signed structural field; every transform (human edit, model synthesis, aggregation) extends the chain, verifiable against a public-key registry; a supervision tier from L0 (fully model-generated) to L3 (human-authored) rides along so an agent can weight its trust. A page would arrive knowing who made it, what touched it, and how much a human was in the loop.

We run the small version already. Our content corpus tags every entry with an origin: human-written, ai-draft, ai-draft-human-edited, or published. It keeps the model's draft beside the human's edit as a preference pair, and records which model wrote it. That's L0-to-L3 in miniature, and it works for one reason: our loop is closed. One publisher, one trainer, both of them us, no second party to convince. The web is the opposite. Millions of publishers, no shared trust, and every reason to lie about provenance the moment it gates money.

So the hard part is a coordination problem the paper treats as a design problem. Web-scale provenance needs a trusted key registry, every publisher signing, every agent verifying, and every transform recorded honestly, all at once. Miss one link and the chain is decorative. The web has lost this fight before. HTTPS took over a decade to become the default, and only got there when Let's Encrypt made certificates free and automatic in 2015, a forcing function rather than a principle. The closest live analog, C2PA, signs the origin of images with Adobe, Google, Microsoft, OpenAI, and Sony behind it, and adoption is still partial and media-only. Nothing like it exists for text.

The access layer, the nine principles everyone will argue about, has a forcing function. Cloudflare already rewrites robots.txt at its edge: search allowed, AI training disallowed, named crawlers blocked. We watched it this week, our app serving its own rules and Cloudflare stacking its block on top. One company in front of a large slice of the web changes the access rules in an afternoon. Provenance has no Cloudflare, because it needs every publisher and every agent to opt in together.

Read the paper for its vocabulary, not its roadmap. The access rules will standardize, because a gatekeeper benefits from standardizing them. Provenance, the layer that decides whether the agent-first web is a source or a mirror, will keep waiting on an agreement the web has never reached. We'll keep tagging our corpus, because we can. The web can't, and ten principles don't change who has to say yes.`;

async function resolveSurfaceId(payload: Payload, slug: string): Promise<string | number | null> {
  const res = await payload.find({
    collection: "surface-templates",
    where: { surface_id: { equals: slug } },
    limit: 1,
    depth: 0,
  });
  return res.docs.length > 0 ? res.docs[0].id : null;
}

export async function seedAgentFirstWeb(payload: Payload): Promise<void> {
  payload.logger.info("[seed-agent-first-web] starting");

  const blogSurfaceId = await resolveSurfaceId(payload, "blog-opening");
  if (!blogSurfaceId) {
    payload.logger.error("[seed-agent-first-web] blog-opening surface not found — run `pnpm seed` first");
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
    payload.logger.info(`[seed-agent-first-web] idea exists: ${ideaId}`);
  } else {
    const idea = await payload.create({
      collection: "ideas",
      data: {
        title: BLOG_TITLE,
        idea_status: "promoted",
        source: 'paper:"Towards an Agent-First Web" (arXiv 2606.19116, Bandara et al., 2026-06-17)',
        summary:
          "Breakdown of the agent-first-web paper. Thesis: nine of its ten principles are about access and money; the tenth, provenance, is the only one that matters and the one a principles paper can't ship. Receipts: our four-value corpus origin enum (L0-L3 in miniature), Cloudflare Content-Signal robots.txt as the access-layer forcing function provenance lacks, C2PA as the partial, media-only analog.",
        candidate_surfaces: [blogSurfaceId],
        tags: [
          { tag: "P2-show-the-work" },
          { tag: "agent-first-web" },
          { tag: "provenance" },
          { tag: "epistemic-recursion" },
          { tag: "paper-breakdown" },
        ],
      } as never,
    });
    ideaId = idea.id;
    payload.logger.info(`[seed-agent-first-web] created idea: ${ideaId}`);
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
    payload.logger.info(`[seed-agent-first-web] outline exists: ${outlineId}`);
  } else {
    const outline = await payload.create({
      collection: "outlines",
      data: {
        title: BLOG_TITLE,
        outline_status: "locked",
        idea: ideaId,
        thesis:
          "The agent-first web's access rules will get standardized because a gatekeeper benefits from standardizing them; its provenance layer — the one that decides whether the web is a source or a mirror — won't, because it needs every publisher and every agent to opt in together.",
        opening_move:
          "Every post we publish carries a field for where it came from. A new paper wants that tag on every page of the web, signed and verifiable. That's the gap between a database field and a 30-year coordination problem.",
        beats: [
          { title: "Ten principles, one that matters", notes: "Three layers, nine about access/money, the tenth is provenance." },
          { title: "Epistemic recursion", notes: "AI output -> training input -> AI output. Source vs hall of mirrors." },
          { title: "The fix, stated precisely", notes: "ATML provenance field, cryptographic chains, L0-L3 supervision tiers." },
          { title: "We already run the primitive", notes: "Corpus origin enum + preference pair. Closed loop is why ours works and theirs won't." },
          { title: "Why it won't ship", notes: "Coordination problem. HTTPS/Let's Encrypt, C2PA (media-only, partial). Access has Cloudflare; provenance has no forcing function." },
          { title: "Verdict", notes: "Read it as vocabulary, not a roadmap." },
        ],
        closing_turn:
          "We'll keep tagging our corpus, because we can. The web can't, and ten principles don't change who has to say yes.",
        primary_surface: blogSurfaceId,
        target_length: "~640 words (blog breakdown)",
      } as never,
    });
    outlineId = outline.id;
    payload.logger.info(`[seed-agent-first-web] created outline: ${outlineId}`);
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
    payload.logger.info(`[seed-agent-first-web] draft exists, skipping: ${draftId}`);
  } else {
    const draft = await payload.create({
      collection: "drafts",
      data: {
        title: BLOG_TITLE,
        draft_status: "locked",
        outline: outlineId,
        body,
        voice_spec_revision: "v5.0",
        // Operator-directed revision (two tightening passes) + approval; not a
        // line-by-line human rewrite. ai-draft-human-edited is the honest tag.
        ai_origin: "ai-draft-human-edited",
      } as never,
    });
    draftId = draft.id;
    payload.logger.info(`[seed-agent-first-web] created draft: ${draftId}`);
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
    payload.logger.info(`[seed-agent-first-web] blog cut exists: ${blogCutId}`);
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
    payload.logger.info(`[seed-agent-first-web] created blog cut: ${blogCutId}`);
  }

  // ── Blog Publication ──
  const pubExisting = await payload.find({
    collection: "publications",
    where: { slug: { equals: BLOG_SLUG } },
    limit: 1,
  });
  if (pubExisting.docs.length > 0) {
    // Backfill the Markdown source onto the already-published record (renders via
    // the DS Markdown renderer) without touching the live Lexical body.
    const doc = pubExisting.docs[0] as { id: string | number; body_markdown?: string | null };
    if (!doc.body_markdown) {
      await payload.update({ collection: "publications", id: doc.id, data: { body_markdown: BODY_MD } as never });
      payload.logger.info(`[seed-agent-first-web] backfilled body_markdown: ${doc.id}`);
    } else {
      payload.logger.info(`[seed-agent-first-web] publication exists, skipping: ${doc.id}`);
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
    payload.logger.info(`[seed-agent-first-web] created blog publication: slug=${BLOG_SLUG}`);
  }

  // ── Teaser: twitter Cut + Publication (the spoke to the deep dive) ──
  // pub_status stays "scheduled" — there's no auto-publish to X yet (Postiz is
  // tracked on studio-brand-gef), so the operator posts it by hand and flips
  // it to "published". The copy lives on the Cut; edit it in the admin.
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
      payload.logger.info(`[seed-agent-first-web] teaser cut exists: ${teaserCutId}`);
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
      payload.logger.info(`[seed-agent-first-web] created teaser cut: ${teaserCutId}`);
    }

    const teaserPubExisting = await payload.find({
      collection: "publications",
      where: { slug: { equals: TWITTER_SLUG } },
      limit: 1,
    });
    if (teaserPubExisting.docs.length > 0) {
      payload.logger.info(
        `[seed-agent-first-web] teaser publication exists, skipping: ${teaserPubExisting.docs[0].id}`,
      );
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
      payload.logger.info(`[seed-agent-first-web] created teaser publication: slug=${TWITTER_SLUG}`);
    }
  } else {
    payload.logger.warn("[seed-agent-first-web] twitter-single surface not found — skipping teaser");
  }

  payload.logger.info("[seed-agent-first-web] done");
}
