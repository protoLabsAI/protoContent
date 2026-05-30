import { defineConfig } from "vitepress";
import { readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const DOCS_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const titleCase = (s: string) => s.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// Auto-build a sidebar group from a section's *.md (README → "Overview", first).
function sidebarFor(section: string) {
  const abs = join(DOCS_ROOT, section);
  if (!existsSync(abs)) return [];
  return readdirSync(abs)
    .filter((f) => f.endsWith(".md"))
    .sort((a, b) => (a === "README.md" ? -1 : b === "README.md" ? 1 : a.localeCompare(b)))
    .map((f) => ({
      text: f === "README.md" ? "Overview" : titleCase(f.replace(/\.md$/, "")),
      link: `/${section}/${f.replace(/\.md$/, "")}`,
    }));
}

const SECTIONS: [string, string][] = [
  ["tutorials", "Tutorials"],
  ["how-to", "How-to"],
  ["reference", "Reference"],
  ["explanation", "Explanation"],
  ["decisions", "Decisions"],
];

// GitHub project Pages serve under /<repo>/; override with DOCS_BASE for a
// custom domain (set DOCS_BASE=/ ). OG images need an absolute URL.
const BASE = process.env.DOCS_BASE ?? "/protoContent/";
const OG_IMAGE = `${process.env.DOCS_ORIGIN ?? "https://protolabsai.github.io"}${BASE}og.png`;
const DESCRIPTION =
  "The brand & content system for protoLabs.studio — voice as code, the content pipeline as collections, patterns to study and steal.";

export default defineConfig({
  title: "protoLabs.studio",
  description: DESCRIPTION,
  base: BASE,
  // Same branded shell as the marketing site: brand favicon + social/OG cards.
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: `${BASE}protolabs-icon-outline.svg` }],
    ["meta", { name: "theme-color", content: "#7c3aed" }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "protoLabs.studio" }],
    ["meta", { property: "og:title", content: "protoLabs.studio — docs" }],
    ["meta", { property: "og:description", content: DESCRIPTION }],
    ["meta", { property: "og:image", content: OG_IMAGE }],
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
    ["meta", { name: "twitter:site", content: "@protoLabsAI" }],
    ["meta", { name: "twitter:title", content: "protoLabs.studio — docs" }],
    ["meta", { name: "twitter:image", content: OG_IMAGE }],
  ],
  appearance: "force-dark",
  cleanUrls: true,
  lastUpdated: true,
  ignoreDeadLinks: true,
  srcExclude: ["archive/**", "**/node_modules/**"],
  themeConfig: {
    nav: SECTIONS.map(([s, t]) => ({ text: t, link: `/${s}/README` })),
    sidebar: Object.fromEntries(
      SECTIONS.map(([s, t]) => [`/${s}/`, [{ text: t, items: sidebarFor(s) }]]),
    ),
    socialLinks: [{ icon: "github", link: "https://github.com/protoLabsAI/protoContent" }],
    search: { provider: "local" },
    outline: { level: [2, 3] },
  },
});
