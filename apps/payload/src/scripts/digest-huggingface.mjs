/**
 * Hugging Face source adapter for the idea miner (adapted from protoResearcher's
 * huggingface tool). Emits the universal `digest` JSON → mine-from-digest.ts.
 * Public data, no auth.
 *
 *   node digest-huggingface.mjs --search "quantization" [--type models|datasets] [--sort downloads|likes|created|lastModified]
 *   node digest-huggingface.mjs --model Qwen/Qwen3-8B     # a model card → digest
 */
const API = "https://huggingface.co/api";

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
}

async function hf(path, params = {}) {
  const url = new URL(`${API}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { "User-Agent": "protocontent-miner" } });
  if (!res.ok) {
    console.error(`hf ${path} -> ${res.status}`);
    process.exit(1);
  }
  return res.json();
}

const emit = (d) => process.stdout.write(JSON.stringify(d, null, 2));

async function searchDigest(query, type, sort) {
  const coll = type === "datasets" ? "datasets" : "models";
  // sort=trending is a web-only concept; the API takes downloads|likes|created|lastModified.
  const apiSort = sort === "trending" ? "downloads" : sort;
  const items = await hf(`/${coll}`, { search: query, sort: apiSort, direction: -1, limit: 20 });
  const lines = (items || []).map((x) => {
    const tag = x.pipeline_tag ? ` [${x.pipeline_tag}]` : "";
    return `- ${x.id}${tag} — ↓${x.downloads ?? 0} ♥${x.likes ?? 0}${x.createdAt ? ` · ${x.createdAt.slice(0, 10)}` : ""}`;
  });
  emit({
    source_type: "huggingface",
    source_ref: `hf-search:${coll}:${query}`,
    title_hint: `Hugging Face ${coll}: "${query}"`,
    meta: { query, type: coll, sort, count: items?.length },
    excerpts: [{ label: `top-${coll}`, text: lines.join("\n") }],
  });
}

async function modelDigest(id) {
  const m = await hf(`/models/${id}`);
  let card = "";
  try {
    const r = await fetch(`https://huggingface.co/${id}/raw/main/README.md`, { headers: { "User-Agent": "protocontent-miner" } });
    if (r.ok) card = (await r.text()).slice(0, 6000);
  } catch {
    /* card optional */
  }
  emit({
    source_type: "huggingface",
    source_ref: `hf:${id}`,
    window_start: m.createdAt?.slice(0, 10),
    window_end: m.lastModified?.slice(0, 10),
    title_hint: id,
    meta: { downloads: m.downloads, likes: m.likes, pipeline_tag: m.pipeline_tag, tags: m.tags?.slice(0, 12) },
    excerpts: [
      { label: "about", text: `${id} [${m.pipeline_tag || "?"}] — ↓${m.downloads ?? 0} ♥${m.likes ?? 0}\ntags: ${(m.tags || []).slice(0, 12).join(", ")}` },
      ...(card ? [{ label: "model-card", text: card }] : []),
    ],
  });
}

const model = arg("model");
const search = arg("search");
if (model) await modelDigest(model);
else if (search) await searchDigest(search, arg("type", "models"), arg("sort", "downloads"));
else {
  console.error('usage: digest-huggingface.mjs (--model org/name | --search "q" [--type models|datasets] [--sort trending|downloads|created])');
  process.exit(1);
}
