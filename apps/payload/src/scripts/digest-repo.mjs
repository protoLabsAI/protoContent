/**
 * Repo adapter for the idea miner. Emits a universal `digest` JSON (the shape
 * every source type produces: repo here, PDF/blog/video via other adapters) to
 * stdout. Pure + dependency-free — runs on the host where the repos live.
 *
 *   node apps/payload/src/scripts/digest-repo.mjs <repo-path> [label] > digest.json
 *
 * The digest is consumed by mine-from-digest.ts (runs in the container, where
 * the gateway creds + prod DB are) to produce Ideas.
 */
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const repo = process.argv[2];
if (!repo) {
  console.error("usage: node digest-repo.mjs <repo-path> [label]");
  process.exit(1);
}
const label = process.argv[3] || path.basename(repo.replace(/\/+$/, ""));
const git = (args) => execSync(`git -C ${JSON.stringify(repo)} ${args}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();
const gitPipe = (args) => execSync(`git -C ${JSON.stringify(repo)} ${args}`, { encoding: "utf8", shell: "/bin/bash", maxBuffer: 64 * 1024 * 1024 }).trim();

const windowStart = git("log --reverse --format=%as").split("\n")[0];
const windowEnd = git("log -1 --format=%as");
const commits = Number(git("rev-list --count HEAD"));
const early = gitPipe("log --reverse --format=%s | head -30");
const recent = git("log -30 --format=%s");

const files = git("ls-files").split("\n");
const exts = {};
for (const f of files) {
  const e = path.extname(f);
  if (e) exts[e] = (exts[e] || 0) + 1;
}
const languages = Object.entries(exts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([e, c]) => `${e}:${c}`);

function excerpt(names, max) {
  for (const n of names) {
    const p = path.join(repo, n);
    if (existsSync(p)) return readFileSync(p, "utf8").slice(0, max);
  }
  return "";
}
const readme = excerpt(["README.md", "README.MD", "readme.md", "README"], 3500);
const changelog = excerpt(["CHANGELOG.md", "CHANGELOG", "HISTORY.md", "docs/CHANGELOG.md"], 2000);

const digest = {
  source_type: "repo",
  source_ref: `repo:${label}`,
  window_start: windowStart,
  window_end: windowEnd,
  title_hint: label,
  meta: { commits, languages },
  excerpts: [
    readme && { label: "README", text: readme },
    changelog && { label: "CHANGELOG", text: changelog },
    { label: "early-commits", text: early },
    { label: "recent-commits", text: recent },
  ].filter(Boolean),
};

process.stdout.write(JSON.stringify(digest, null, 2));
