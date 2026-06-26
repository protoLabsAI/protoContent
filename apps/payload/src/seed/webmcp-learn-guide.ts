/**
 * Seed the WebMCP authoring-surface guide into the /learn surface (ADR 0008).
 *
 * Teaching-voice how-to — the first resident of /learn, and the public "agent
 * how-to URL" the WebMCP release kit was waiting on (bead studio-brand-2yw).
 * Body authored in Markdown, converted via markdownToLexical.
 *
 * Idempotent: skips on existing slug; never overwrites a published body.
 */

import type { Payload } from "payload";

import { markdownToLexical } from "./lib/markdown";

const SLUG = "expose-a-webmcp-authoring-surface";
const TITLE = "Expose a validated authoring surface over WebMCP";
const PUBLISHED_AT = "2026-06-24T17:00:00.000Z";

const EXCERPT =
  "Wire an agent tool through the same validation your human UI runs, so the agent can't do anything a person couldn't and its errors are your errors. ORBIS's orb editor as the worked example.";

const BODY_MD = `WebMCP lets a web page hand an agent typed, callable tools on \`navigator.modelContext\`, so the agent calls your features instead of screenshotting the page and guessing. The trap is building a second code path just for the agent, one that drifts from what your users actually run. This guide does the opposite: it wires an agent tool through the same validation and runtime your human UI already uses, so the agent can't do anything a person couldn't, and its errors are your errors.

The worked reference is the ORBIS orb editor, where an agent authors a GLSL shader through the editor's own tools. The shape is the same for a form, a document, or a config, anything with a validate-then-commit path.

## Before you start

You need an app with a real validation path: the code that runs when a user saves, that rejects bad input and explains why. And the \`@mcp-b/global\` package, which polyfills \`navigator.modelContext\` where the browser lacks native support (origin trial in Chrome 149+).

\`\`\`bash
npm install @mcp-b/global
\`\`\`

## 1. Register a tool

A tool is a name, a description, a JSON Schema for its input, and an \`execute\` handler. Register it when your editor or form mounts.

\`\`\`ts
import "@mcp-b/global"; // polyfills navigator.modelContext

navigator.modelContext.registerTool({
  name: "set_fragment_shader",
  description: "Replace the orb's fragment shader. Returns the compiler log.",
  inputSchema: {
    type: "object",
    properties: { glsl: { type: "string", description: "GLSL source" } },
    required: ["glsl"],
  },
  async execute({ glsl }) {
    // step 2
  },
});
\`\`\`

The agent reads the \`description\` and \`inputSchema\` to learn what the tool does and what to pass. Write them for a reader who can't see your UI.

## 2. Route execute through your real validation, not a new path

This is the step that matters. The handler calls the same function your save button calls. Don't re-validate, don't re-implement, don't relax a check because "it's only the agent."

\`\`\`ts
async execute({ glsl }) {
  const result = validateOrbDefinition({ ...currentOrb, fragmentShader: glsl });
  if (!result.ok) {
    return { content: [{ type: "text", text: result.log }] }; // verbatim error
  }
  applyOrb(result.orb); // the same commit the human path runs
  return { content: [{ type: "text", text: "compiled clean" }] };
}
\`\`\`

\`validateOrbDefinition\` and the commit are the functions the human editor already calls. The agent gets their exact behavior, including the real WebGL \`compileCheck\`.

## 3. Return the real error, verbatim

On failure, return the actual log: the compiler output, the schema error, what a developer would see. That string is how the agent fixes its own mistake. "Invalid input" tells it nothing; the real error lets it read the failing line, fix the swizzle, and retry.

## 4. Don't commit on failure; keep the last good state

A failed call changes nothing. The last good orb keeps rendering; the form keeps its last valid values. This falls out of step 2 for free, as long as the commit runs only after validation passes.

## 5. Verify the loop

Attach an agent (the MCP-B extension, or a browser with native support) and have it call your tool with input you know is broken. You want: nothing commits, the real error comes back, the agent retries with a fix. That round trip, bad call to real error to corrected retry, is the whole reason to expose the validated surface.

## Security

WebMCP tools run in the user's own session, scoped to the page's origin. The agent has the access the signed-in person has, nothing more, and there's no token to hand off. Keep your server-side authorization in place; the tool inherits the session, it doesn't replace your checks.

## See it live

The ORBIS orb editor is at \`orbis.protolabs.studio/editor/\`. The [blog breakdown](/blog/webmcp-authoring-surface) covers why this beats a parallel agent API.`;

export async function seedWebmcpLearnGuide(payload: Payload): Promise<void> {
  payload.logger.info("[seed-webmcp-learn-guide] starting");

  const existing = await payload.find({
    collection: "tutorials",
    where: { slug: { equals: SLUG } },
    limit: 1,
  });
  if (existing.docs.length > 0) {
    const doc = existing.docs[0] as { id: string | number; body_markdown?: string | null };
    if (!doc.body_markdown) {
      await payload.update({ collection: "tutorials", id: doc.id, data: { body_markdown: BODY_MD } as never });
      payload.logger.info(`[seed-webmcp-learn-guide] backfilled body_markdown: ${doc.id}`);
    } else {
      payload.logger.info(`[seed-webmcp-learn-guide] exists, skipping: ${doc.id}`);
    }
    return;
  }

  const body = await markdownToLexical(payload, BODY_MD);
  await payload.create({
    collection: "tutorials",
    data: {
      title: TITLE,
      slug: SLUG,
      // Held as draft — not public yet (operator decision). Flip to "published"
      // when ready (admin, or here + re-seed).
      pub_status: "draft",
      access: "free",
      difficulty: "intermediate",
      est_time: "12 min",
      series: "WebMCP",
      order: 1,
      prerequisites: "Comfortable with JavaScript/TypeScript and JSON Schema\nAn app with a validate-then-commit path (a form, an editor, a config)",
      excerpt: EXCERPT,
      body,
      body_markdown: BODY_MD,
      published_date: PUBLISHED_AT,
    } as never,
  });
  payload.logger.info(`[seed-webmcp-learn-guide] created tutorial: slug=${SLUG}`);
}
