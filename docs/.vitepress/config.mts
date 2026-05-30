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

export default defineConfig({
  title: "protoLabs.studio",
  description: "protoContent — the brand & content system for protoLabs.studio.",
  // GitHub project Pages serve under /<repo>/; override with DOCS_BASE for a
  // custom domain (set DOCS_BASE=/ ).
  base: process.env.DOCS_BASE ?? "/protoContent/",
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
