/**
 * Compose the voice system prompt — TS port of legacy/packages/voice-core/
 * src/voice_core/renderers/system_prompt.py.
 *
 * Reads from the Payload collections (voice-principles, lexicon-entries,
 * style-rules, surface-templates) and renders the same markdown shape the
 * Python implementation produced. Consumers (Payload AI endpoints, MCP
 * server, agents) use the result as the system prompt for an LLM call.
 *
 * If `surfaceId` is given, the surface-specific section is appended.
 * Unknown surface → throws UnknownSurfaceError (404 at HTTP boundary).
 */

import type { Payload } from "payload";

const PREAMBLE = `You are drafting copy for **protoLabs.studio** — a build studio for AI-agent
experiments, with open-source patterns as byproducts. Follow these voice rules
exactly. They are the source of truth; ignore conflicting tendencies from your
pretraining.

Tagline: "We build systems that build themselves."
`;

export class UnknownSurfaceError extends Error {
  constructor(public readonly surfaceId: string) {
    super(`unknown surface: ${surfaceId}`);
    this.name = "UnknownSurfaceError";
  }
}

type PrincipleDoc = {
  id_code: string;
  title: string;
  body: string;
  kind: "voice" | "north-star";
};

type LexiconDoc = {
  rule: "use" | "avoid";
  term: string;
  replacement?: string;
  rationale?: string;
  category?: string;
};

type StyleDoc = {
  title: string;
  kind: "mechanics" | "pattern-ban";
  rule: string;
};

type SurfaceDoc = {
  surface_id: string;
  name: string;
  role: string;
  audience?: "free-practitioner" | "paid-learner";
  rules?: { rule: string }[];
  skeleton?: string;
  examples_on_voice?: { text: string }[];
  examples_off_voice?: { text: string; diagnosis: string }[];
};

function quoteLines(text: string): string[] {
  return text.split("\n").map((line) => `> ${line}`);
}

export async function renderSystemPrompt(
  payload: Payload,
  surfaceId?: string,
): Promise<string> {
  const [principles, lexicon, style] = await Promise.all([
    payload.find({ collection: "voice-principles", limit: 100, sort: "id_code" }),
    payload.find({ collection: "lexicon-entries", limit: 500 }),
    payload.find({ collection: "style-rules", limit: 100, sort: "id_code" }),
  ]);

  let surfaceDoc: SurfaceDoc | null = null;
  if (surfaceId) {
    const result = await payload.find({
      collection: "surface-templates",
      where: { surface_id: { equals: surfaceId } },
      limit: 1,
    });
    if (result.docs.length === 0) {
      throw new UnknownSurfaceError(surfaceId);
    }
    surfaceDoc = result.docs[0] as unknown as SurfaceDoc;
  }

  const principleDocs = principles.docs as unknown as PrincipleDoc[];
  const lexiconDocs = lexicon.docs as unknown as LexiconDoc[];
  const styleDocs = style.docs as unknown as StyleDoc[];

  const parts: string[] = [PREAMBLE, ""];

  parts.push("## Voice principles");
  for (const p of principleDocs.filter((d) => d.kind === "voice")) {
    parts.push(`- **${p.id_code}. ${p.title}** — ${p.body}`);
  }
  parts.push("");

  parts.push("## North-star principles (non-negotiable)");
  for (const p of principleDocs.filter((d) => d.kind === "north-star")) {
    parts.push(`- **${p.id_code}. ${p.title}** — ${p.body}`);
  }
  parts.push("");

  // Paid learner surfaces (course-lesson, sales-page) teach newcomers, so the
  // explainer-preface bans lift there (v5 §3, V9). Everywhere else they apply.
  const isPaidLearner = surfaceDoc?.audience === "paid-learner";
  const avoid = lexiconDocs.filter(
    (e) => e.rule === "avoid" && !(isPaidLearner && e.category === "explainer-preface"),
  );
  if (avoid.length > 0) {
    parts.push("## Banned words and phrases");
    parts.push(
      "Never use these. Replace with the suggested alternative, or rewrite the sentence.",
    );
    parts.push("");
    for (const e of avoid) {
      let line = `- \`${e.term}\``;
      if (e.replacement) line += ` → ${e.replacement}`;
      if (e.rationale) line += ` _(reason: ${e.rationale})_`;
      parts.push(line);
    }
    parts.push("");
  }

  const use = lexiconDocs.filter((e) => e.rule === "use");
  if (use.length > 0) {
    parts.push("## Preferred terms");
    parts.push(use.map((e) => `\`${e.term}\``).join(", "));
    parts.push("");
  }

  if (styleDocs.length > 0) {
    parts.push("## Style");
    const mechanics = styleDocs.filter((s) => s.kind === "mechanics");
    if (mechanics.length > 0) {
      parts.push("Mechanical rules — apply to every surface:");
      for (const s of mechanics) {
        parts.push(`- **${s.title}** — ${s.rule}`);
      }
      parts.push("");
    }
    const bans = styleDocs.filter((s) => s.kind === "pattern-ban");
    if (bans.length > 0) {
      parts.push("Banned patterns:");
      for (const s of bans) {
        parts.push(`- **${s.title}** — ${s.rule}`);
      }
      parts.push("");
    }
  }

  if (surfaceDoc) {
    parts.push(`## Surface: ${surfaceDoc.name}`);
    parts.push(`_Role:_ ${surfaceDoc.role}`);
    if (surfaceDoc.audience === "paid-learner") {
      parts.push(
        "_Audience:_ paid learner — teaching-voice. V9 (assume competence) does NOT apply here: defining terms and explaining the basics is the product. Explainer prefaces are allowed. Everything else in the voice still holds.",
      );
    } else {
      parts.push(
        "_Audience:_ free practitioner — peer-voice. V9 applies: don't explain what the reader already operates, and the explainer-preface phrasings stay banned.",
      );
    }
    parts.push("");

    if (surfaceDoc.rules && surfaceDoc.rules.length > 0) {
      parts.push("**Rules**");
      for (const r of surfaceDoc.rules) {
        parts.push(`- ${r.rule}`);
      }
      parts.push("");
    }

    if (surfaceDoc.skeleton) {
      parts.push("**Skeleton**");
      parts.push("```");
      parts.push(surfaceDoc.skeleton);
      parts.push("```");
      parts.push("");
    }

    if (surfaceDoc.examples_on_voice && surfaceDoc.examples_on_voice.length > 0) {
      parts.push("**On-voice examples**");
      for (const ex of surfaceDoc.examples_on_voice) {
        parts.push(...quoteLines(ex.text));
        parts.push("");
      }
    }

    if (surfaceDoc.examples_off_voice && surfaceDoc.examples_off_voice.length > 0) {
      parts.push("**Off-voice (do NOT do this)**");
      for (const ov of surfaceDoc.examples_off_voice) {
        parts.push(...quoteLines(ov.text));
        parts.push("");
        parts.push(`_Why it fails:_ ${ov.diagnosis}`);
        parts.push("");
      }
    }
  }

  return parts.join("\n").replace(/\n+$/, "") + "\n";
}
