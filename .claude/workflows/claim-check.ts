export const meta = {
  name: 'claim-check',
  description: 'Fact-check a draft\'s specific claims. Extract every falsifiable claim → verify each adversarially → flag the unsupported / contradicted ones. Enforces V1 (specific over abstract) + P2 (honesty about limits) before a draft ships.',
  whenToUse: 'Before promoting a Draft toward Publish. Pass the draft prose as args (a string), or {text, title}. Surfaces claims that read sharp but have no source, and external facts that are wrong — the two ways a confident draft lies.',
  phases: [
    { title: 'Extract', detail: 'pull every falsifiable claim out of the draft' },
    { title: 'Verify', detail: 'one adversarial agent per external claim; internal claims routed to operator' },
    { title: 'Report', detail: 'verdicts + the must-fix list' },
  ],
}

// ── params ─────────────────────────────────────────────────────────
const text = typeof args === 'string' ? args : args?.text
const title = (typeof args === 'object' && args?.title) || 'untitled draft'
if (!text) throw new Error('claim-check needs draft prose (args = "..." or {text})')

const CLAIMS = {
  type: 'object', additionalProperties: false,
  properties: {
    claims: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          claim: { type: 'string', description: 'the falsifiable assertion, quoted or tightly paraphrased' },
          kind: { type: 'string', enum: ['external', 'internal'], description: 'external = checkable against the public web; internal = about our own work/metrics, only the operator can confirm' },
          specifics: { type: 'string', description: 'the number/name/date/comparative that makes it falsifiable' },
        },
        required: ['claim', 'kind', 'specifics'],
      },
    },
  },
  required: ['claims'],
}

const VERDICT = {
  type: 'object', additionalProperties: false,
  properties: {
    verdict: { type: 'string', enum: ['supported', 'unsupported', 'contradicted', 'needs-operator'] },
    evidence: { type: 'string', description: 'what the search found — the supporting/refuting fact' },
    source_url: { type: 'string', description: 'best source, or empty if none found' },
    fix: { type: 'string', description: 'if not supported: soften, source, or cut — concrete suggestion' },
  },
  required: ['verdict', 'evidence', 'fix'],
}

// ── Extract claims ─────────────────────────────────────────────────
phase('Extract')
const extracted = await agent(
  `Extract every falsifiable claim from this draft. A falsifiable claim asserts a specific number, name, date, comparison, or causal effect that could be checked and found wrong — NOT opinions, framing, or vague statements. For each, decide kind: "external" if it's about the world (a tool, a benchmark, an industry fact) and checkable on the public web; "internal" if it's about OUR own work, metrics, or process (only the operator can confirm). Capture the specifics that make it falsifiable.\n\nDraft "${title}":\n"""\n${text.slice(0, 16000)}\n"""`,
  { label: 'extract-claims', phase: 'Extract', schema: CLAIMS },
)
const claims = extracted.claims ?? []
log(`${claims.length} falsifiable claims (${claims.filter((c) => c.kind === 'external').length} external, ${claims.filter((c) => c.kind === 'internal').length} internal)`)

// ── Verify — external claims get the web; internal claims route to operator ──
// Pipeline so each claim reports the moment its check finishes; internal ones
// short-circuit without a search.
const checked = await pipeline(
  claims,
  (c) =>
    c.kind === 'internal'
      ? Promise.resolve({ ...c, verdict: 'needs-operator', evidence: 'Claim about our own work — not web-checkable.', source_url: '', fix: 'Operator confirms the number/fact, or soften to what is publicly demonstrable.' })
      : agent(
          `Adversarially fact-check this claim. Default to "unsupported" unless you find a credible source that affirms it; mark "contradicted" if a credible source refutes it. WebSearch, then WebFetch the 1–2 most credible results to confirm. Claim: "${c.claim}" (specifics: ${c.specifics}). Return the verdict, the evidence you found, the best source_url, and — if not cleanly supported — a concrete fix (source it / soften it / cut it).`,
          { label: `verify:${(c.claim || '').slice(0, 32)}`, phase: 'Verify', schema: VERDICT, agentType: 'general-purpose' },
        ).then((v) => ({ ...c, ...v })),
)

const results = checked.filter(Boolean)
const mustFix = results.filter((r) => r.verdict === 'unsupported' || r.verdict === 'contradicted')
const operator = results.filter((r) => r.verdict === 'needs-operator')

// ── Report ─────────────────────────────────────────────────────────
phase('Report')
const report = await agent(
  `Write a terse claim-check report for the draft "${title}". Audience: the operator deciding whether it ships. Lead with the verdict count. Then THREE sections: (1) Must fix — claims that are unsupported or contradicted, each with the evidence and the suggested fix; (2) Operator confirms — internal claims about our own work that need a human nod; (3) Clear — supported claims, one line each. Be specific, no hedging, no preamble. If the must-fix list is empty, say the draft's external claims hold up.\n\nVerdicts (JSON):\n${JSON.stringify(results, null, 2)}`,
  { label: 'report', phase: 'Report' },
)

return {
  title,
  claims_total: results.length,
  must_fix: mustFix.length,
  needs_operator: operator.length,
  clear: results.filter((r) => r.verdict === 'supported').length,
  report,
}
