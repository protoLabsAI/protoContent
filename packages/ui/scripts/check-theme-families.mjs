// Audit built-in theme families against the shipping bar (src/themes/rules.ts) and
// print the key contrast ratios per variant — the tuning loop for palette work.
//
//   node scripts/check-theme-families.mjs              # every family
//   node scripts/check-theme-families.mjs Classics     # one gallery group
//   node scripts/check-theme-families.mjs nord         # one family
//
// Bundles to a private temp dir, so parallel runs don't clobber each other.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "pl-theme-check-"));
const entry = join(dir, "entry.ts");
const src = resolve(here, "../src/themes");
writeFileSync(
  entry,
  `export { THEME_FAMILIES } from ${JSON.stringify(join(src, "index.ts"))};
export { auditThemeFamily, auditThemeVariant } from ${JSON.stringify(join(src, "rules.ts"))};
export { baseFor } from ${JSON.stringify(join(src, "base.ts"))};
export { contrastRatio } from ${JSON.stringify(join(src, "color.ts"))};`,
);
const outfile = join(dir, "bundle.mjs");
buildSync({
  entryPoints: [entry],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile,
  logLevel: "error",
});
const { THEME_FAMILIES, auditThemeFamily, baseFor, contrastRatio } = await import(outfile);
rmSync(dir, { recursive: true, force: true });

const filter = process.argv[2];
const families = THEME_FAMILIES.filter((f) => !filter || f.group === filter || f.id === filter);
if (!families.length) {
  console.error(filter ? `no families match "${filter}"` : "no families registered");
  process.exit(2);
}

const c = (name) => `--pl-color-${name}`;
const COLS = [
  ["fg/bg", "fg", "bg"],
  ["muted/bg", "fg-muted", "bg"],
  ["muted/rsd", "fg-muted", "bg-raised"],
  ["faint/bg", "fg-subtle", "bg"],
  ["onAcc", "fg-on-accent", "accent"],
  ["onAccH", "fg-on-accent", "accent-hover"],
  ["accFg/bg", "accent-fg", "bg"],
  ["acc/bg", "accent", "bg"],
];
let failed = 0;
for (const f of families) {
  const issues = auditThemeFamily(f);
  console.log(`\n${issues.length ? "✗" : "✓"} ${f.name} (${f.id}, ${f.group})`);
  for (const mode of ["dark", "light"]) {
    const t = { ...baseFor(mode), ...f[mode] };
    const ratios = COLS.map(([label, fg, bg]) => `${label} ${contrastRatio(t[c(fg)], t[c(bg)])?.toFixed(2)}`);
    const minOf = (keys) => Math.min(...keys.map((k) => contrastRatio(t[k], t[c("bg")]) ?? 0)).toFixed(2);
    const status = minOf(["success", "warning", "error", "info"].map((s) => c(`status-${s}`)));
    const series = minOf([1, 2, 3, 4, 5, 6, 7, 8].map((i) => c(`chart-series${i}`)));
    console.log(`  ${mode.padEnd(5)} ${ratios.join("  ")}  status≥${status}  series≥${series}`);
  }
  for (const i of issues) console.log(`  ! ${i}`);
  if (issues.length) failed++;
}
console.log(`\n${families.length - failed}/${families.length} families pass`);
process.exit(failed ? 1 : 0);
