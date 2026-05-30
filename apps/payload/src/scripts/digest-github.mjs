/**
 * GitHub source adapter for the idea miner (adapted from protoResearcher's
 * github_trending tool). Emits the universal `digest` JSON to stdout, so it
 * rides the same seam as digest-repo/digest-media → mine-from-digest.ts.
 *
 * Unlike digest-repo (which needs the repo cloned on disk), this reaches GitHub
 * over the API — for repos/orgs we haven't cloned and for "what shipped" signal.
 *
 *   node digest-github.mjs --repo protoLabsAI/protoVoice        > d.json   # repo + latest release
 *   node digest-github.mjs --org protoLabsAI [--since 14d]      > d.json   # our recent releases (show-the-work)
 *   node digest-github.mjs --search "MoE inference" [--min-stars 200]  > d.json   # external discovery
 *
 * Uses GITHUB_TOKEN / GH_TOKEN from env if present (higher rate limit); works
 * unauthenticated otherwise.
 */
const API = "https://api.github.com";
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
}
const has = (name) => process.argv.includes(`--${name}`);

async function gh(path, params = {}) {
  const url = new URL(`${API}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "protocontent-miner",
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (!res.ok) {
    console.error(`github ${path} -> ${res.status} ${res.statusText}`);
    process.exit(1);
  }
  return res.json();
}

function sinceDays(spec) {
  const m = /^(\d+)\s*d?$/.exec(spec || "");
  const days = m ? Number(m[1]) : 14;
  const d = new Date(Date.now() - days * 86400_000);
  return d.toISOString().slice(0, 10);
}

function emit(d) {
  process.stdout.write(JSON.stringify(d, null, 2));
}

async function repoDigest(full) {
  const r = await gh(`/repos/${full}`);
  const releases = await gh(`/repos/${full}/releases`, { per_page: 5 }).catch(() => []);
  const commits = await gh(`/repos/${full}/commits`, { per_page: 20 }).catch(() => []);
  const excerpts = [
    { label: "about", text: `${r.full_name} — ${r.description || ""}\nlang: ${r.language || "?"} · ★${r.stargazers_count} · updated ${r.pushed_at?.slice(0, 10)}\ntopics: ${(r.topics || []).join(", ")}` },
  ];
  if (Array.isArray(releases) && releases.length)
    excerpts.push({ label: "releases", text: releases.slice(0, 5).map((x) => `## ${x.tag_name} (${x.published_at?.slice(0, 10)})\n${(x.body || "").slice(0, 800)}`).join("\n\n") });
  if (Array.isArray(commits) && commits.length)
    excerpts.push({ label: "recent-commits", text: commits.map((c) => c.commit?.message?.split("\n")[0]).filter(Boolean).slice(0, 20).join("\n") });
  emit({
    source_type: "github",
    source_ref: `gh:${r.full_name}`,
    window_start: r.created_at?.slice(0, 10),
    window_end: r.pushed_at?.slice(0, 10),
    title_hint: r.full_name,
    meta: { stars: r.stargazers_count, language: r.language, topics: r.topics },
    excerpts,
  });
}

async function orgDigest(org, since) {
  const repos = await gh(`/orgs/${org}/repos`, { per_page: 100, sort: "pushed", type: "public" });
  const recent = repos.filter((r) => r.pushed_at?.slice(0, 10) >= since && !r.fork);
  const lines = [];
  for (const r of recent.slice(0, 25)) {
    const rel = await gh(`/repos/${org}/${r.name}/releases`, { per_page: 1 }).catch(() => []);
    const tag = Array.isArray(rel) && rel[0] ? ` · latest ${rel[0].tag_name}` : "";
    lines.push(`- ${r.name} (pushed ${r.pushed_at.slice(0, 10)}${tag}) — ${r.description || ""}`);
  }
  emit({
    source_type: "github",
    source_ref: `gh-org:${org}`,
    window_start: since,
    window_end: new Date().toISOString().slice(0, 10),
    title_hint: `${org} — recent activity since ${since}`,
    meta: { org, active_repos: recent.length },
    excerpts: [{ label: "recent-repo-activity", text: lines.join("\n") }],
  });
}

async function searchDigest(query, minStars) {
  const q = `${query} stars:>=${minStars}`;
  const r = await gh(`/search/repositories`, { q, sort: "stars", order: "desc", per_page: 15 });
  const lines = (r.items || []).map((x) => `- ${x.full_name} (★${x.stargazers_count}, ${x.language || "?"}) — ${x.description || ""}`);
  emit({
    source_type: "github",
    source_ref: `gh-search:${query}`,
    title_hint: `GitHub: "${query}"`,
    meta: { query, min_stars: minStars, count: r.items?.length },
    excerpts: [{ label: "top-repos", text: lines.join("\n") }],
  });
}

const repo = arg("repo");
const org = arg("org");
const search = arg("search");
if (repo) await repoDigest(repo);
else if (org) await orgDigest(org, sinceDays(arg("since", "14d")));
else if (search) await searchDigest(search, Number(arg("min-stars", "150")));
else {
  console.error("usage: digest-github.mjs (--repo o/n | --org <org> [--since 14d] | --search \"q\" [--min-stars 150])");
  process.exit(1);
}
