export const meta = {
  name: 'source-gap',
  description: 'For the idea miner: given a topic, find the sources we have NOT mined yet. Map the source landscape → subtract what we already know → verify each candidate exists and is mineable → output a ranked digest list with the right adapter per source.',
  whenToUse: 'When a topic feels under-mined and you want to widen the net before drafting. Pass the topic as args (a string), or {topic, known: string[]} where known = sources already mined (repos, URLs, names). Output feeds the digest-* adapters.',
  phases: [
    { title: 'Map', detail: 'map the full source landscape for the topic' },
    { title: 'Verify', detail: 'confirm each gap source exists, is accessible, and which adapter fits' },
    { title: 'Rank', detail: 'rank by signal + emit the digest commands' },
  ],
}

// ── params ─────────────────────────────────────────────────────────
const topic = typeof args === 'string' ? args : args?.topic
if (!topic) throw new Error('source-gap needs a topic (args = "..." or {topic, known})')
const known = (typeof args === 'object' && Array.isArray(args?.known) ? args.known : []).map((s) => String(s).toLowerCase())

const LANDSCAPE = {
  type: 'object', additionalProperties: false,
  properties: {
    sources: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          name: { type: 'string', description: 'specific source — a repo (org/name), a paper, a talk, a docs site, a thread' },
          type: { type: 'string', enum: ['github-repo', 'hf-model', 'paper', 'talk-video', 'blog-docs', 'thread'] },
          why: { type: 'string', description: 'what signal this source carries for the topic' },
          locator: { type: 'string', description: 'URL, org/repo, model id, or search term to reach it' },
        },
        required: ['name', 'type', 'why', 'locator'],
      },
    },
  },
  required: ['sources'],
}

const VERIFIED = {
  type: 'object', additionalProperties: false,
  properties: {
    exists: { type: 'boolean' },
    accessible: { type: 'boolean', description: 'reachable without auth/paywall we don\'t have' },
    adapter: { type: 'string', enum: ['digest-github', 'digest-huggingface', 'digest-media', 'digest-repo', 'none'], description: 'which miner adapter fits this source' },
    command: { type: 'string', description: 'the exact digest-* invocation to mine it, or empty' },
    signal: { type: 'string', enum: ['high', 'medium', 'low'], description: 'how much on-topic, studio-relevant signal it likely yields' },
    note: { type: 'string' },
  },
  required: ['exists', 'accessible', 'adapter', 'signal'],
}

// ── Map the landscape ──────────────────────────────────────────────
phase('Map')
const mapped = await agent(
  `Map the source landscape for this content topic: "${topic}". List specific, named sources a practitioner would mine to ground claims — GitHub repos (org/name), Hugging Face models, papers, conference/YouTube talks, docs sites, notable threads. Favor primary sources and recent, high-signal ones over roundups. Give a real locator for each (URL / org/repo / model id / search term). Aim for 10–15 across types.\n\nTopic: "${topic}"`,
  { label: 'map-landscape', phase: 'Map', schema: LANDSCAPE },
)

// Subtract what we've already mined (substring match either direction).
const isKnown = (s) => {
  const hay = `${s.name} ${s.locator}`.toLowerCase()
  return known.some((k) => k && (hay.includes(k) || k.includes(s.name.toLowerCase())))
}
const candidates = (mapped.sources ?? []).filter((s) => !isKnown(s))
log(`${mapped.sources?.length ?? 0} sources mapped, ${candidates.length} are gaps (not in the ${known.length} known)`)

// ── Verify each gap source is real + mineable ──────────────────────
const verified = await pipeline(
  candidates,
  (s) =>
    agent(
      `Verify this source for the idea miner. WebSearch (and WebFetch if needed) to confirm it EXISTS and is ACCESSIBLE (no paywall/auth we lack). Then pick the adapter that fits:\n- github-repo → "digest-github" (\`--repo org/name\` or \`--org org\`)\n- hf-model → "digest-huggingface" (\`--model id\` or \`--search term\`)\n- paper / talk-video / blog-docs / thread (any URL) → "digest-media" (\`"<url>"\`)\n- a repo already on disk under ~/dev → "digest-repo" (\`~/dev/<path>\`)\nWrite the exact \`node apps/payload/src/scripts/<adapter>.mjs ...\` command. Rate signal: how much on-topic, studio-relevant material it likely yields. Source: ${JSON.stringify(s)}.`,
      { label: `verify:${(s.name || '').slice(0, 28)}`, phase: 'Verify', schema: VERIFIED, agentType: 'general-purpose' },
    ).then((v) => ({ ...s, ...v })),
)

const mineable = verified.filter(Boolean).filter((s) => s.exists && s.accessible && s.adapter !== 'none')
const rank = { high: 3, medium: 2, low: 1 }
mineable.sort((a, b) => (rank[b.signal] ?? 0) - (rank[a.signal] ?? 0))

// ── Rank + emit ────────────────────────────────────────────────────
phase('Rank')
const report = await agent(
  `Write a terse source-gap report for the topic "${topic}". The operator wants to know what to mine next. Lead with the count of mineable gap sources by signal. Then a ranked table — source, type, signal, the one-line why, and the exact digest-* command to mine it — high signal first. End with a one-line recommendation of the top 3 to run now. No preamble. If nothing new is mineable, say the topic is well-covered.\n\nMineable gap sources (ranked, JSON):\n${JSON.stringify(mineable, null, 2)}`,
  { label: 'report', phase: 'Rank' },
)

return {
  topic,
  mapped: mapped.sources?.length ?? 0,
  gaps: candidates.length,
  mineable: mineable.length,
  commands: mineable.map((s) => s.command).filter(Boolean),
  report,
}
