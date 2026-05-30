export const meta = {
  name: 'topic-brief',
  description: 'Pre-draft research for /jon. Decompose a content topic → gather grounding (a light gap-research pass) → output a GTM brief skeleton: the bet, audience-fit against §3, grounded points with sources, surface + channel recommendation, and the off-brand angles to avoid. A brief, not copy — Cindi drafts from it.',
  whenToUse: '"What should we publish about X, and where?" Pass the topic as args (a string), or {topic, surface}. Output is a brief for Jon to sequence and for Cindi to draft against — it does NOT write the piece.',
  phases: [
    { title: 'Frame', detail: 'decompose the topic into the few questions a brief must answer' },
    { title: 'Ground', detail: 'parallel search for the specifics — numbers, names, our own work' },
    { title: 'Brief', detail: 'assemble the brief skeleton against the locked brand' },
  ],
}

// ── params ─────────────────────────────────────────────────────────
const topic = typeof args === 'string' ? args : args?.topic
if (!topic) throw new Error('topic-brief needs a topic (args = "..." or {topic, surface})')
const surface = (typeof args === 'object' && args?.surface) || null

const QUESTIONS = {
  type: 'object', additionalProperties: false,
  properties: {
    angle: { type: 'string', description: 'the sharpest claim/bet this topic could make — what we actually have to say' },
    questions: { type: 'array', items: { type: 'string' }, description: '3–4 questions whose answers a brief needs grounded' },
  },
  required: ['angle', 'questions'],
}

const GROUND = {
  type: 'object', additionalProperties: false,
  properties: {
    points: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          point: { type: 'string', description: 'a specific, citable point — number, name, comparison' },
          source_url: { type: 'string' },
          ours: { type: 'boolean', description: 'true if it\'s about our own work (operator confirms)' },
        },
        required: ['point', 'source_url'],
      },
    },
  },
  required: ['points'],
}

// ── Frame: what must the brief answer ──────────────────────────────
phase('Frame')
const framed = await agent(
  `You are framing a content brief for the topic: "${topic}". First, name the ANGLE — the single sharpest claim/bet this piece could make (what we actually have to say, not a summary of the topic). Then list the 3–4 questions whose answers the brief needs grounded before anyone drafts. Keep it to what makes the eventual piece specific and true.`,
  { label: 'frame', phase: 'Frame', schema: QUESTIONS },
)

// ── Ground: a light parallel research pass (gap-research, one round) ─
const grounded = await parallel(
  (framed.questions ?? []).slice(0, 4).map((q) => () =>
    agent(
      `Gather grounding for a content brief. WebSearch this question, WebFetch the 1–2 most credible results, and return specific, citable points (numbers, names, dates, comparisons) — each with its source_url. Mark ours=true for anything about protoLabs.studio's own work. Question: "${q}" (topic: "${topic}").`,
      { label: `ground:${q.slice(0, 30)}`, phase: 'Ground', schema: GROUND, agentType: 'general-purpose' },
    ),
  ),
)
const points = grounded.filter(Boolean).flatMap((g) => g.points ?? [])
log(`grounded ${points.length} points across ${framed.questions?.length ?? 0} questions`)

// ── Brief: assemble against the locked brand ───────────────────────
// Pull voice context for the surface if one was named (MCP via the brand server).
let voice = ''
if (surface) {
  voice = await agent(
    `Call mcp__studio-brand__voice_context with surface="${surface}" and return ONLY its composed system-prompt text verbatim. If the tool is unavailable, return an empty string.`,
    { label: `voice:${surface}`, phase: 'Brief' },
  ).catch(() => '')
}

phase('Brief')
const brief = await agent(
  `Write a GTM content brief for /jon — a BRIEF, not the piece. Topic: "${topic}". Proposed angle: "${framed.angle}". ${surface ? `Target surface: ${surface}.` : ''}

This is protoLabs.studio. The locked brand: tagline "We build systems that build themselves"; voice is specific-over-abstract, verbs-over-adjectives, mechanics-over-feelings, assume-competence; no techbro register, no explainer prefaces, de-center the founder, patterns-over-products. The §3 audience filter: people already operating where we operate — if you'd have to explain context/tokens, or they'd need more than quickstart+example+docs, they're not the audience. No softening for accessibility.

${voice ? `Voice context for the surface:\n${voice.slice(0, 4000)}\n\n` : ''}Grounding points gathered (cite these; "ours" = our own work, flag for operator confirmation):
${JSON.stringify(points, null, 2)}

Output the brief with these sections, terse:
1. **The bet** — the one claim the piece makes, sharpened.
2. **Audience fit** — run the three §3 tests; if it risks failing one, say how to keep it on the right side.
3. **Spine** — 3–5 grounded points the piece is built on, each tied to a source (or flagged "ours — confirm").
4. **Surface + channel** — recommended surface(s) and where to publish/sequence, with why.
5. **Avoid** — the off-brand angles, hype words, or founder-flex framings this topic will tempt a drafter into.

No preamble. This hands to Cindi to draft.`,
  { label: 'brief', phase: 'Brief' },
)

return {
  topic,
  angle: framed.angle,
  surface,
  points_count: points.length,
  brief,
}
