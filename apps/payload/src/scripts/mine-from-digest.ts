/**
 * Universal idea miner. Reads a `digest` JSON (from any source adapter — repo,
 * PDF, blog, video transcript) and turns it into candidate Ideas in the live
 * pipeline, framed on-brand via the composed voice. Routes through the gateway.
 *
 *   tsx src/scripts/mine-from-digest.ts <digest.json> [--max N] [--dry]
 *
 * Idempotent by title. The source window is carried in `source` so the eventual
 * Publication can backdate to when the work actually happened.
 */
import { readFileSync } from "node:fs";

type DigestExcerpt = { label: string; text: string };
type Digest = {
  source_type: string;
  source_ref: string;
  window_start?: string;
  window_end?: string;
  title_hint: string;
  meta?: Record<string, unknown>;
  excerpts: DigestExcerpt[];
};
type MinedIdea = {
  title: string;
  summary: string;
  angle: string;
  surfaces?: string[];
  tags?: string[];
};

function textToLexical(text: string) {
  return {
    root: {
      type: "root",
      format: "",
      indent: 0,
      direction: "ltr",
      version: 1,
      children: text.split("\n\n").map((para) => ({
        type: "paragraph",
        format: "",
        indent: 0,
        direction: "ltr",
        textFormat: 0,
        version: 1,
        children: [{ type: "text", format: 0, style: "", mode: "normal", detail: 0, text: para, version: 1 }],
      })),
    },
  };
}

async function run() {
  const args = process.argv.slice(2);
  const digestPath = args.find((a) => !a.startsWith("--"));
  if (!digestPath) {
    console.error("usage: tsx mine-from-digest.ts <digest.json> [--max N] [--dry]");
    process.exit(1);
  }
  const max = args.includes("--max") ? Number(args[args.indexOf("--max") + 1]) : 6;
  const dry = args.includes("--dry");
  const digest: Digest = JSON.parse(readFileSync(digestPath, "utf8"));

  const { getPayload } = await import("payload");
  const { default: config } = await import("@payload-config");
  const { chatComplete, defaultModel } = await import("../lib/llm/client");
  const { renderSystemPrompt } = await import("../lib/voice/renderSystemPrompt");
  const payload = await getPayload({ config });

  const voice = await renderSystemPrompt(payload);
  const system =
    voice.replace(/\n+$/, "") +
    `\n\n---\nTASK: Mine the SOURCE below into candidate blog-post IDEAS for protoLabs.studio — ideas, not drafts. Each is a sharp, specific angle grounded in the source, for practitioners who already operate here (no intro-to, no hype, patterns over products). Return ONLY a JSON array, no prose around it. Each item: {"title": a sharp claim, never a question; "summary": 1-2 sentences; "angle": why it's worth a post; "surfaces": subset of ["blog-opening","twitter-thread","youtube-intro","reddit-submission"]; "tags": 2-4 short kebab tags}. At most ${max} ideas. Titles must carry no AI tells (no "delve", no "the thing nobody tells you", no colon-label signposts).`;

  const user =
    `SOURCE: ${digest.source_ref}\n` +
    `Active window: ${digest.window_start ?? "?"} → ${digest.window_end ?? "?"}\n` +
    `Meta: ${JSON.stringify(digest.meta ?? {})}\n\n` +
    digest.excerpts.map((e) => `## ${e.label}\n${e.text}`).join("\n\n");

  const raw = await chatComplete({ model: defaultModel(), system, user });
  const match = raw.match(/\[[\s\S]*\]/);
  if (!match) {
    console.error("no JSON array in model output:\n" + raw.slice(0, 600));
    process.exit(1);
  }
  const ideas: MinedIdea[] = JSON.parse(match[0]);
  const window = digest.window_start && digest.window_end ? `${digest.window_start}..${digest.window_end}` : "unknown";

  console.log(`${digest.source_ref}: model returned ${ideas.length} ideas (window ${window})${dry ? " [DRY]" : ""}`);
  let created = 0;
  let skipped = 0;
  for (const idea of ideas) {
    if (!idea.title) continue;
    const exists = await payload.find({ collection: "ideas", where: { title: { equals: idea.title } }, limit: 1 });
    if (exists.docs.length > 0) {
      skipped++;
      console.log(`  = ${idea.title} (exists)`);
      continue;
    }
    if (dry) {
      console.log(`  ~ ${idea.title}`);
      continue;
    }
    const surfaceIds = idea.surfaces?.length
      ? (await payload.find({ collection: "surface-templates", where: { surface_id: { in: idea.surfaces } }, limit: 20 })).docs.map((d) => d.id)
      : [];
    await payload.create({
      collection: "ideas",
      data: {
        title: idea.title,
        idea_status: "raw",
        source: `${digest.source_ref} @ ${window}`,
        summary: idea.summary,
        raw_notes: textToLexical(
          `Angle: ${idea.angle}\n\nMined from ${digest.source_ref} (active ${window}). Backdate target: ${digest.window_end ?? "?"}.`,
        ),
        candidate_surfaces: surfaceIds,
        tags: [...(idea.tags ?? []), digest.title_hint, "mined"].map((t) => ({ tag: String(t) })),
      } as never,
    });
    created++;
    console.log(`  + ${idea.title}`);
  }
  console.log(`done: ${created} created, ${skipped} skipped${dry ? " (dry run)" : ""}`);
  process.exit(0);
}

run().catch((e) => {
  console.error("FAILED:", e instanceof Error ? e.message : e);
  process.exit(1);
});
