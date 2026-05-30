/**
 * Media adapter for the idea miner. Ingests any URL or local file through the
 * rabbit-hole job-processor (`rh ingest`) — which parses HTML/PDF and
 * transcribes audio/video server-side — then emits the universal `digest` JSON
 * that mine-from-digest.ts consumes.
 *
 *   node apps/payload/src/scripts/digest-media.mjs <url-or-file> > digest.json
 *
 * Backdate window (media has no git history): set RH_WINDOW_START / RH_WINDOW_END
 * (e.g. a video's publish date) and they ride through to the Publication.
 * Requires `rh` on PATH + ~/.config/rh/config.yaml pointing at the job-processor.
 */
import { execFileSync } from "node:child_process";

const source = process.argv[2];
if (!source) {
  console.error("usage: node digest-media.mjs <url-or-file>");
  process.exit(1);
}
const jpUrl = process.env.RH_JOB_PROCESSOR_URL || "http://localhost:8680";

// rh handles file base64 / URL serialization + polling. Capture its output.
const out = execFileSync("rh", ["ingest", source, "--wait"], {
  encoding: "utf8",
  maxBuffer: 1 << 26,
  stdio: ["ignore", "pipe", "inherit"],
});
const jobId = (out.match(/"jobId":\s*"([0-9a-f-]+)"/) || [])[1];
if (!jobId || !/"status":\s*"completed"/.test(out)) {
  console.error("rh ingest did not complete:\n" + out);
  process.exit(1);
}

const res = await fetch(`${jpUrl}/ingest/${jobId}/result`);
if (!res.ok) {
  console.error(`result fetch failed: ${res.status}`);
  process.exit(1);
}
const r = await res.json();
const text = r.result?.text ?? "";
const md = r.result?.metadata ?? {};

const digest = {
  source_type: "media",
  source_ref: source,
  window_start: process.env.RH_WINDOW_START,
  window_end: process.env.RH_WINDOW_END,
  title_hint: md.title || source,
  meta: {
    words: md.wordCount,
    extracted_via: md.extractedVia,
    media_type: md.mediaType,
    category: r.result?.category,
  },
  excerpts: [{ label: r.result?.category || "content", text: text.slice(0, 12000) }],
};

process.stdout.write(JSON.stringify(digest, null, 2));
