/**
 * Media adapter for the idea miner. Emits the universal `digest` JSON that
 * mine-from-digest.ts consumes, from any URL or local file.
 *
 *   node apps/payload/src/scripts/digest-media.mjs <url-or-file> > digest.json
 *
 * Routing:
 *   - YouTube URLs   → yt-dlp pulls auto-captions + metadata (dated to upload).
 *                      The job-processor treats a youtube.com page as HTML, so
 *                      we transcribe via captions instead. Needs yt-dlp on PATH.
 *   - everything else → rabbit-hole `rh ingest` (HTML/PDF parse, audio/video
 *                      transcription server-side). Needs `rh` on PATH +
 *                      ~/.config/rh/config.yaml → the job-processor.
 *
 * Backdate window (media has no git history): YouTube uses the upload date;
 * otherwise set RH_WINDOW_START / RH_WINDOW_END. Both ride through to the
 * eventual Publication. NOTE: for EXTERNAL sources (a talk, someone's article)
 * the window is provenance, not a backdate — those are current responses, dated
 * at publish time by the operator.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";

const source = process.argv[2];
if (!source) {
  console.error("usage: node digest-media.mjs <url-or-file>");
  process.exit(1);
}
const jpUrl = process.env.RH_JOB_PROCESSOR_URL || "http://localhost:8680";
const isYouTube = /(?:youtube\.com\/watch|youtu\.be\/|youtube\.com\/shorts\/)/.test(source);

function emit(digest) {
  process.stdout.write(JSON.stringify(digest, null, 2));
}

function cleanVtt(vtt) {
  const out = [];
  let prev = null;
  for (const raw of vtt.split(/\r?\n/)) {
    if (/^(WEBVTT|Kind:|Language:|NOTE)/.test(raw) || raw.includes("-->") || /^\d+$/.test(raw.trim()) || !raw.trim()) continue;
    let t = raw.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    t = t.replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&").replace(/^>+\s*/, "");
    if (t && t !== prev) {
      out.push(t);
      prev = t;
    }
  }
  return out.join(" ");
}

function youtubeDigest() {
  const meta = execFileSync("yt-dlp", ["--skip-download", "--print", "%(title)s\t%(upload_date)s\t%(uploader)s\t%(id)s\t%(duration_string)s", source], {
    encoding: "utf8",
  }).trim().split("\t");
  const [title, upload, uploader, id, duration] = meta;
  const ymd = upload && upload.length === 8 ? `${upload.slice(0, 4)}-${upload.slice(4, 6)}-${upload.slice(6, 8)}` : undefined;
  const base = `/tmp/rh-yt-${id}`;

  try {
    execFileSync("yt-dlp", ["--skip-download", "--write-auto-subs", "--write-subs", "--sub-langs", "en.*,en", "--sub-format", "vtt", "-o", base, source], { stdio: "ignore" });
  } catch {
    /* no subs — handled below */
  }
  const vttFile = readdirSync("/tmp").map((f) => `/tmp/${f}`).find((f) => f.startsWith(base) && f.endsWith(".vtt"));
  const transcript = vttFile ? cleanVtt(readFileSync(vttFile, "utf8")) : "";

  if (transcript.length < 400) {
    console.error(`digest-media: no usable captions for ${source}. Download the audio (yt-dlp -f bestaudio -o a.m4a "${source}") and run digest-media on the file (rh transcribes it).`);
    process.exit(1);
  }

  return {
    source_type: "media",
    source_ref: source,
    window_start: process.env.RH_WINDOW_START ?? ymd,
    window_end: process.env.RH_WINDOW_END ?? ymd,
    title_hint: title || source,
    meta: { source: "youtube", uploader, duration, chars: transcript.length },
    excerpts: [{ label: "transcript", text: transcript.slice(0, 12000) }],
  };
}

async function rhDigest() {
  const out = execFileSync("rh", ["ingest", source, "--wait"], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "inherit"] });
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
  return {
    source_type: "media",
    source_ref: source,
    window_start: process.env.RH_WINDOW_START,
    window_end: process.env.RH_WINDOW_END,
    title_hint: md.title || source,
    meta: { words: md.wordCount, extracted_via: md.extractedVia, media_type: md.mediaType, category: r.result?.category },
    excerpts: [{ label: r.result?.category || "content", text: text.slice(0, 12000) }],
  };
}

emit(isYouTube ? youtubeDigest() : await rhDigest());
