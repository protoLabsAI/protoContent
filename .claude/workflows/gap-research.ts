export const meta = {
  name: 'gap-research',
  description: 'Owned deep-research with a gap-filling loop (rabbit-hole patterns, no rabbit-hole runtime). Plan → decompose → parallel search → reflect/gap-fill loop → cited report.',
  whenToUse: 'A research question that needs more than one search pass — where the first round leaves gaps and you want the agent to notice and fill them, not stop early. Pass the question as args (a string), or {question, maxRounds, breadth}.',
  phases: [
    { title: 'Plan', detail: 'decompose the question into sub-questions' },
    { title: 'Search', detail: 'parallel WebSearch+WebFetch, one agent per open sub-question' },
    { title: 'Reflect', detail: 'evaluate evidence for gaps; loop the gaps until sufficient or maxRounds' },
    { title: 'Synthesize', detail: 'merge into a cited markdown report' },
  ],
}

// ── params (from args) ─────────────────────────────────────────────
const question = typeof args === 'string' ? args : args?.question
if (!question) throw new Error('gap-research needs a question (args = "..." or {question})')
const MAX_ROUNDS = (typeof args === 'object' && args?.maxRounds) || 3
const BREADTH = (typeof args === 'object' && args?.breadth) || 4 // sub-questions per round cap
// Structural backstop: enough well-sourced sub-questions = stop, even if reflect stays greedy.
const MIN_HIGH_CONF = (typeof args === 'object' && args?.minHighConf) || 6

const FINDINGS = {
  type: 'object', additionalProperties: false,
  properties: {
    sub_question: { type: 'string' },
    findings: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          claim: { type: 'string' },
          source_url: { type: 'string' },
          snippet: { type: 'string' },
        },
        required: ['claim', 'source_url'],
      },
    },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
  },
  required: ['sub_question', 'findings', 'confidence'],
}

const REFLECT = {
  type: 'object', additionalProperties: false,
  properties: {
    sufficient: { type: 'boolean', description: 'is the evidence enough to answer the question well?' },
    gaps: { type: 'array', items: { type: 'string' }, description: 'NEW sub-questions to fill remaining gaps (empty if sufficient)' },
    notes: { type: 'string', description: 'what is missing / what is weakly sourced' },
  },
  required: ['sufficient', 'gaps', 'notes'],
}

// ── Plan: decompose ────────────────────────────────────────────────
phase('Plan')
const plan = await agent(
  `Decompose this research question into ${BREADTH} focused, independently-searchable sub-questions that together answer it. Question: "${question}". Return JSON {sub_questions: string[], angle: string} — angle = the lens that makes the eventual answer useful.`,
  {
    label: 'plan',
    phase: 'Plan',
    schema: {
      type: 'object', additionalProperties: false,
      properties: { sub_questions: { type: 'array', items: { type: 'string' } }, angle: { type: 'string' } },
      required: ['sub_questions', 'angle'],
    },
  },
)

// ── Search + Reflect loop (the gap-filling pattern) ────────────────
const asked = new Set() // dedup across rounds = inherent loop-detection
const allFindings = []
let open = plan.sub_questions.slice(0, BREADTH)
let round = 0
let lastNotes = ''

while (open.length && round < MAX_ROUNDS) {
  round++
  const fresh = open.filter((q) => !asked.has(q.toLowerCase().trim()))
  fresh.forEach((q) => asked.add(q.toLowerCase().trim()))
  if (!fresh.length) break
  log(`round ${round}: searching ${fresh.length} sub-question(s)`)

  const results = await parallel(
    fresh.map((sq) => () =>
      agent(
        `Research this sub-question with WebSearch, then WebFetch the most credible 1–3 results to confirm specifics. Sub-question: "${sq}". Parent question: "${question}". Return JSON findings: each finding a specific claim with the source_url it came from and a short snippet. Prefer primary sources, recent data, and concrete numbers/names. Mark confidence honestly.`,
        { label: `search:${sq.slice(0, 32)}`, phase: 'Search', schema: FINDINGS, agentType: 'general-purpose' },
      ),
    ),
  )
  allFindings.push(...results.filter(Boolean))

  // Structural backstop: once enough sub-questions are well-sourced, stop.
  const highConf = allFindings.filter((f) => f?.confidence === 'high').length
  if (highConf >= MIN_HIGH_CONF) { log(`${highConf} high-confidence sub-questions ≥ ${MIN_HIGH_CONF} — backstop stop`); break }

  // Coverage so reflect chases THIN/weak spots, not just new tangents.
  const coverage = allFindings
    .map((f) => `- "${f.sub_question?.slice(0, 70)}": ${f.findings?.length ?? 0} findings, confidence=${f.confidence}`)
    .join('\n') || '(none yet)'
  const askedList = [...asked].map((q, i) => `${i + 1}. ${q}`).join('\n') || '(none yet)'

  phase('Reflect')
  const reflection = await agent(
    `You are the reflection step of a research loop. The question is: "${question}". Here is all evidence gathered so far (JSON):\n${JSON.stringify(allFindings, null, 2)}\n\nCoverage by sub-question — chase the THIN and low-confidence ones first; an angle with weak sourcing matters more than an entirely new tangent:\n${coverage}\n\nAlready investigated — do NOT propose these again, and do NOT propose rephrasings/sub-cases of them:\n${askedList}\n\nEvaluate: is this enough to answer the question well, with specifics and credible sources? Identify genuinely NEW gaps, prioritizing thin/low-confidence coverage over fresh tangents — unsourced/weak claims, sub-angles not yet covered, contradictions to resolve. Return NEW sub-questions (max ${BREADTH}) that would fill the gaps; return sufficient=true with empty gaps if coverage is solid or the only remaining gaps are rephrasings of what's already investigated.`,
    { label: `reflect:r${round}`, phase: 'Reflect', schema: REFLECT },
  )
  lastNotes = reflection.notes
  if (reflection.sufficient) { log(`sufficient after round ${round}`); break }
  open = reflection.gaps.filter((g) => !asked.has(g.toLowerCase().trim())).slice(0, BREADTH)
}

// ── Synthesize ─────────────────────────────────────────────────────
phase('Synthesize')
const report = await agent(
  `Write a cited research report answering: "${question}" (angle: ${plan.angle}). Use ONLY the gathered evidence below — every non-obvious claim gets an inline [n] citation mapped to a Sources list of the source_urls. Be specific (numbers, names, dates), flag where evidence was thin, and end with a one-paragraph bottom-line. Evidence (JSON):\n${JSON.stringify(allFindings, null, 2)}\n\nReflection notes on remaining gaps: ${lastNotes}`,
  { label: 'synthesize', phase: 'Synthesize' },
)

return {
  question,
  rounds_run: round,
  sub_questions_explored: [...asked],
  findings_count: allFindings.reduce((n, f) => n + (f.findings?.length || 0), 0),
  report,
}
