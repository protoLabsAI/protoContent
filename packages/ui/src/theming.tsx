import { useCallback, useEffect, useId, useRef, useState } from "react";
import { converter, formatHex, formatRgb, parse } from "culori";
import { Badge, Button } from "./primitives";
import { cx } from "./internal";
import { DARK, LIGHT, baseFor, type ThemeMode } from "./themes/base";
import { contrastRatio } from "./themes/color";
import { THEME_FAMILIES, THEME_FAMILY_GROUPS } from "./themes/index";
import { FAMILY_VALUES_0_61 } from "./themes/legacy";
import type { ThemeFamily, ThemeFamilyGroup, ThemePreset } from "./themes/types";

export type { ThemeFamily, ThemeFamilyGroup, ThemeMode, ThemePreset };
export { THEME_FAMILIES, THEME_FAMILY_GROUPS, contrastRatio };
export { auditThemeFamily, auditThemeVariant, type ThemeIssue } from "./themes/rules";

type TokenGroup = { label: string; match: (v: string) => boolean };
// Colors + shape — the meaningful white-label knobs. Order = panel order.
const GROUPS: TokenGroup[] = [
  { label: "Brand", match: (v) => v.startsWith("--pl-color-brand-") },
  { label: "Accent", match: (v) => v.startsWith("--pl-color-accent") || v === "--pl-color-focus" },
  { label: "Surfaces", match: (v) => v.startsWith("--pl-color-bg") || v === "--pl-color-overlay" },
  { label: "Text", match: (v) => v.startsWith("--pl-color-fg") },
  { label: "Status", match: (v) => v.startsWith("--pl-color-status-") },
  { label: "Borders", match: (v) => v.startsWith("--pl-color-border") },
  { label: "Shape", match: (v) => v === "--pl-radius" || v === "--pl-border-width" },
];
const ALL_VARS = Object.keys(DARK);

// ── DTCG export — panel group → token-tree path + var-name prefix to strip so
// tokens get bare names: `--pl-color-brand-lavender-light` → color.brand.lavenderLight.
const DTCG_GROUPS: Record<string, { path: string[]; strip: string }> = {
  Brand: { path: ["color", "brand"], strip: "color-brand-" },
  Accent: { path: ["color", "accent"], strip: "color-" },
  Surfaces: { path: ["color", "surfaces"], strip: "color-" },
  Text: { path: ["color", "text"], strip: "color-" },
  Status: { path: ["color", "status"], strip: "color-status-" },
  Borders: { path: ["color", "borders"], strip: "color-" },
  Shape: { path: ["dimension"], strip: "" },
};
const camelize = (s: string) => s.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
type DtcgToken = { $value: string; $type: "color" | "dimension"; $extensions?: { mode: "light" } };

const prettyLabel = (v: string) =>
  v
    .replace(/^--pl-(color-)?/, "")
    .replace(/^(brand|status|accent|bg|fg|border)-?/, "")
    .replace(/-/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase()) || v.replace(/^--pl-/, "");

// ── Color format handling — every color token is pickable; a pick is written
// back in the token's OWN format (hex / rgb(a) / hsl / oklch / oklab), alpha kept.
const toRgb = converter("rgb");
const toHsl = converter("hsl");
const toOklch = converter("oklch");
const toOklab = converter("oklab");
const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/** A token value culori can read as a color (vs a length like radius/border-width). */
const isColor = (val: string) => !!parse(val);

/** Hex for the native `<input type="color">` (drops alpha, sRGB-clamped — display only). */
function toSwatchHex(val: string): string {
  const c = parse(val);
  return c ? formatHex(c) : "#000000";
}

function formatOf(val: string): "hex" | "rgb" | "hsl" | "oklch" | "oklab" | "other" {
  const v = val.trim().toLowerCase();
  if (v.startsWith("#")) return "hex";
  if (v.startsWith("rgb")) return "rgb";
  if (v.startsWith("hsl")) return "hsl";
  if (v.startsWith("oklch")) return "oklch";
  if (v.startsWith("oklab")) return "oklab";
  return "other";
}

/** Reproject a freshly-picked hex into `original`'s color format, preserving its alpha. */
function reformat(pickedHex: string, original: string): string {
  const picked = parse(pickedHex);
  if (!picked) return pickedHex;
  const alpha = parse(original)?.alpha;
  const hasA = alpha != null && alpha < 1;
  const aTail = hasA ? ` / ${alpha}` : "";
  switch (formatOf(original)) {
    case "rgb":
      return formatRgb({ ...toRgb(picked), alpha: hasA ? alpha : undefined });
    case "hsl": {
      const h = toHsl(picked);
      return `hsl(${round(h.h ?? 0, 1)} ${round((h.s ?? 0) * 100, 1)}% ${round((h.l ?? 0) * 100, 1)}%${aTail})`;
    }
    case "oklch": {
      const o = toOklch(picked);
      return `oklch(${round(o.l ?? 0, 4)} ${round(o.c ?? 0, 4)} ${round(o.h ?? 0, 2)}${aTail})`;
    }
    case "oklab": {
      const o = toOklab(picked);
      return `oklab(${round(o.l ?? 0, 4)} ${round(o.a ?? 0, 4)} ${round(o.b ?? 0, 4)}${aTail})`;
    }
    default:
      return formatHex(picked);
  }
}

// ── WCAG contrast guardrails — advisory badges, never a gate on a pick ─────────
export type WcagLevel = "AAA" | "AA" | "AA-large" | "FAIL";

/** The text/surface pairings the panel watches live — the combinations body text
 *  actually renders in. `fg`/`bg` are --pl vars resolved against the edit state. */
export const CONTRAST_PAIRS = [
  { id: "fg-bg",        label: "fg/bg",     name: "Foreground on background",        fg: "--pl-color-fg",           bg: "--pl-color-bg" },
  { id: "fg-muted-bg",  label: "muted/bg",  name: "Muted foreground on background",  fg: "--pl-color-fg-muted",     bg: "--pl-color-bg" },
  { id: "fg-on-accent", label: "fg/accent", name: "Foreground on accent",            fg: "--pl-color-fg-on-accent", bg: "--pl-color-accent" },
  { id: "fg-bg-raised", label: "fg/raised", name: "Foreground on raised background", fg: "--pl-color-fg",           bg: "--pl-color-bg-raised" },
] as const;

/** WCAG 2.x pass level for a contrast ratio: AAA ≥ 7, AA ≥ 4.5 (normal text),
 *  AA-large ≥ 3 (large text / UI only), FAIL below that. */
export function wcagLevel(ratio: number): WcagLevel {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA-large";
  return "FAIL";
}

const LEVEL_TONE = { AAA: "success", AA: "success", "AA-large": "neutral", FAIL: "warning" } as const;

// ── Import — parse + validate a pasted palette blob ────────────────────────────
/** The blob shape the panel's `exportJson` emits and `theme_palette` produces:
 *  `{ mode, overrides }` where every override key is a `--pl-*` CSS var. */
export type ImportedPalette = {
  mode: ThemeMode;
  overrides: Record<string, string>;
  /** The theme family the overrides came from (what Copy JSON emits for a family look). */
  preset?: string;
  /** The tokens edited on top of that family. */
  edits?: string[];
};
export type ImportResult = { ok: true; value: ImportedPalette } | { ok: false; error: string };

/** Parse + validate a pasted `{mode, overrides}` palette WITHOUT ever throwing.
 *  Valid iff it parses to a plain object; `mode` is exactly "light" | "dark";
 *  `overrides` is a plain object; and every entry has a `--pl-` key + string value.
 *  Optional `preset` (a string) and `edits` (an array of `--pl-` names) round-trip a
 *  family look from Copy JSON. Any failure returns a legible message describing what's wrong. */
export function parseImportedPalette(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "Not valid JSON — check for a stray comma, quote, or trailing character." };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: 'Expected a JSON object shaped like { "mode": …, "overrides": … }.' };
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.mode !== "light" && obj.mode !== "dark") {
    return { ok: false, error: '"mode" must be exactly "light" or "dark".' };
  }
  const ov = obj.overrides;
  if (!ov || typeof ov !== "object" || Array.isArray(ov)) {
    return { ok: false, error: '"overrides" must be an object of --pl-* values.' };
  }
  for (const [k, v] of Object.entries(ov as Record<string, unknown>)) {
    if (!/^--pl-/.test(k)) return { ok: false, error: `Override key "${k}" must start with --pl-.` };
    if (typeof v !== "string") return { ok: false, error: `Override "${k}" must be a string value.` };
  }
  const value: ImportedPalette = { mode: obj.mode, overrides: ov as Record<string, string> };
  if (obj.preset !== undefined) {
    if (typeof obj.preset !== "string") return { ok: false, error: '"preset" must be a string (a theme family id).' };
    value.preset = obj.preset;
  }
  if (obj.edits !== undefined) {
    if (!Array.isArray(obj.edits) || !obj.edits.every((e) => typeof e === "string" && /^--pl-/.test(e))) {
      return { ok: false, error: '"edits" must be an array of --pl-* token names.' };
    }
    value.edits = obj.edits as string[];
  }
  return { ok: true, value };
}

// ── Presets ─────────────────────────────────────────────────────────────────────
/** Ids the single-mode presets shipped with before families — kept on the variant
 *  each one became, so `BUILTIN_PRESETS.find((p) => p.id === "steel")` still resolves. */
const LEGACY_PRESET_IDS: Record<string, string> = {
  "protolabs-dark": "pl-dark",
  "protolabs-light": "pl-light",
  "steel-dark": "steel",
  "walnut-dark": "walnut",
  "walnut-light": "stone-light",
  "midnight-dark": "midnight",
  "amber-dark": "amber",
  "teal-dark": "teal",
  "rose-dark": "rose",
  "ocean-dark": "ocean",
  "claudia-dark": "claudia",
};

/** Every built-in family flattened to single-mode presets — the pre-family shape,
 *  kept for callers that read presets programmatically. Variants that existed as
 *  presets keep their old id; the rest are `<family>-dark` / `<family>-light`.
 *  Prefer `THEME_FAMILIES`. */
export const BUILTIN_PRESETS: ThemePreset[] = THEME_FAMILIES.flatMap((f) =>
  (["dark", "light"] as const).map((mode) => ({
    id: LEGACY_PRESET_IDS[`${f.id}-${mode}`] ?? `${f.id}-${mode}`,
    name: `${f.name} ${mode === "dark" ? "Dark" : "Light"}`,
    mode,
    overrides: f[mode],
    family: f.id,
    edits: [],
  })),
);

/** The `{mode, overrides, preset}` blob for one family variant — what the panel
 *  persists when a family is applied. Hosts that store a theme per agent/user can
 *  write this directly. Null for an unknown family id. */
export function themeFamilyBlob(
  id: string,
  mode: ThemeMode,
  families: ThemeFamily[] = THEME_FAMILIES,
): StoredTheme | null {
  const f = families.find((x) => x.id === id);
  return f ? { mode, overrides: { ...f[mode] }, preset: f.id, edits: [] } : null;
}

const LS_THEME = "pl-theme";
const LS_PRESETS = "pl-theme-presets";

/** The persisted theme. Hosts that only read `mode` + `overrides` keep working unchanged.
 *  - `preset`: the theme FAMILY the overrides came from, so the toggle can move within it.
 *  - `edits`: the tokens the user changed on top of that family (carried across the toggle).
 *    Absent only on 0.61.0 blobs, whose edits are recovered against the 0.61.0 palette.
 *  - `saved`: the saved or host preset currently applied (marks its gallery tile). */
export type StoredTheme = {
  mode: ThemeMode;
  overrides: Record<string, string>;
  preset?: string;
  edits?: string[];
  saved?: string;
};

const root = () => document.documentElement;
const applyMode = (mode: ThemeMode) => root().setAttribute("data-theme", mode);
const applyOverrides = (overrides: Record<string, string>) => {
  for (const [k, v] of Object.entries(overrides)) root().style.setProperty(k, v);
};
/** Remove every inline --pl-* token from the document — including ones a host painted
 *  after the panel mounted — so switching looks never leaves stale colors behind. */
const clearOverrides = () => {
  const style = root().style;
  for (let i = style.length - 1; i >= 0; i--) if (style[i].startsWith("--pl-")) style.removeProperty(style[i]);
};

function readStored(): StoredTheme | null {
  try {
    const raw = localStorage.getItem(LS_THEME);
    return raw ? (JSON.parse(raw) as StoredTheme) : null;
  } catch {
    return null;
  }
}

/** Apply the persisted theme (mode + overrides). Call once on app boot — ideally
 *  before first paint — so a user's saved theme survives reloads without a flash. */
export function applyStoredTheme() {
  const t = readStored();
  if (!t) return;
  applyMode(t.mode);
  applyOverrides(t.overrides);
}

/** The tokens the user edited on top of a family variant — what was RECORDED. Edits are not
 *  re-derived by diffing against the family: a family's palette can change between releases,
 *  and a stale variant value misread as an edit would be carried into the other mode (a
 *  dark-tuned text color on a light ground). */
function editKeys(overrides: Record<string, string>, edits: string[]) {
  return edits.filter((k) => k in overrides);
}

/** Recover the edits of a 0.61.0 blob (it had no `edits` list): a token is an edit only when
 *  it matches neither the family's current value nor the value 0.61.0 shipped for it. */
function legacyEdits(family: ThemeFamily, mode: ThemeMode, overrides: Record<string, string>) {
  const shipped = FAMILY_VALUES_0_61[family.id]?.[mode] ?? {};
  return Object.keys(overrides).filter((k) => overrides[k] !== family[mode][k] && overrides[k] !== shipped[k]);
}
const pick = (o: Record<string, string>, keys: string[]) => Object.fromEntries(keys.map((k) => [k, o[k]]));

/** The colors a gallery tile previews, resolved onto the variant's own base. */
function tileColors(mode: ThemeMode, overrides: Record<string, string>) {
  const t = { ...baseFor(mode), ...overrides };
  const c = (name: string) => t[`--pl-color-${name}`];
  return {
    bg: c("bg"),
    raised: c("bg-raised"),
    border: c("border-strong"),
    fg: c("fg"),
    muted: c("fg-muted"),
    accent: c("accent"),
    status: ["success", "warning", "error", "info"].map((s) => c(`status-${s}`)),
  };
}

function ThemeTile({
  name,
  title,
  mode,
  overrides,
  active,
  edited,
  onApply,
  dataAttr,
}: {
  name: string;
  title: string;
  mode: ThemeMode;
  overrides: Record<string, string>;
  active: boolean;
  edited: boolean;
  onApply: () => void;
  dataAttr: Record<string, string>;
}) {
  const t = tileColors(mode, overrides);
  return (
    <button
      type="button"
      className={cx("pl-theme-tile", active && "pl-theme-tile--active")}
      aria-pressed={active}
      title={title}
      onClick={onApply}
      {...dataAttr}
    >
      <span className="pl-theme-tile__preview" style={{ background: t.bg, borderColor: t.border }} aria-hidden>
        <span className="pl-theme-tile__card" style={{ background: t.raised }}>
          <span className="pl-theme-tile__line" style={{ background: t.fg }} />
          <span className="pl-theme-tile__line pl-theme-tile__line--short" style={{ background: t.muted }} />
        </span>
        <span className="pl-theme-tile__foot">
          <span className="pl-theme-tile__accent" style={{ background: t.accent }} />
          <span className="pl-theme-tile__dots">
            {t.status.map((color, i) => (
              <span key={i} className="pl-theme-tile__dot" style={{ background: color }} />
            ))}
          </span>
        </span>
      </span>
      <span className="pl-theme-tile__name">
        {name}
        {edited && <span className="pl-theme-tile__edited"> · edited</span>}
      </span>
    </button>
  );
}

/** Live theme editor — a gallery of theme families (each authored for light AND
 *  dark), plus every color + shape token mapped to a control that repaints the
 *  document in real time. Toggles light/dark within the active family, and saves
 *  named presets (localStorage) you can switch back to. White-label control surface. */
export function ThemePanel({
  className,
  presets: extraPresets = [],
  families: extraFamilies = [],
  onChange,
}: {
  className?: string;
  /** Extra read-only single-mode presets, listed under "Saved" with the user's own. */
  presets?: ThemePreset[];
  /** Extra theme families, listed after the built-ins in their group. */
  families?: ThemeFamily[];
  /** Fires after each change the panel saves, with the blob it saved; not on mount.
   *  The blob is the one written to `localStorage["pl-theme"]` (it fires even when that
   *  write fails), so a host can compare it against its own saved theme. */
  onChange?: (theme: StoredTheme) => void;
}) {
  // The latest `onChange`, so `persist` stays stable and never calls a stale callback.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [mode, setMode] = useState<ThemeMode>("dark");
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  // The active theme family (drives the toggle), the tokens edited on top of it, and the
  // saved/host preset currently applied (marks its tile).
  const [preset, setPreset] = useState<string | null>(null);
  const [edits, setEdits] = useState<string[]>([]);
  const [saved, setSaved] = useState<string | null>(null);
  const [view, setView] = useState<"presets" | "customize">("presets");
  const [userPresets, setUserPresets] = useState<ThemePreset[]>([]);
  const [presetName, setPresetName] = useState("");
  const [copied, setCopied] = useState("");
  // Import affordance: paste → Preview (validate, no mutation) → Apply (commit).
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const [importPreview, setImportPreview] = useState<ImportedPalette | null>(null);
  const importErrorId = useId();

  const allFamilies = [...THEME_FAMILIES, ...extraFamilies];
  const findFamily = (id: string | null | undefined) => (id ? allFamilies.find((f) => f.id === id) : undefined);

  useEffect(() => {
    const t = readStored();
    if (t) {
      setMode(t.mode);
      setOverrides(t.overrides);
      // 0.61 stamped a saved preset's own id into `preset`; carry that over as `saved`.
      const family = findFamily(t.preset);
      setPreset(family ? family.id : null);
      setEdits(family ? (t.edits ?? legacyEdits(family, t.mode, t.overrides)) : []);
      setSaved(t.saved ?? (t.preset && !family ? t.preset : null));
      applyMode(t.mode);
      applyOverrides(t.overrides);
    } else {
      // No stored theme: follow what's painted — an explicit data-theme, else the OS
      // preference tokens.css resolves against — so a light-OS user's first family pick
      // applies its light variant.
      const cur = root().getAttribute("data-theme");
      const prefersLight =
        typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: light)").matches;
      setMode(cur === "light" || (cur !== "dark" && prefersLight) ? "light" : "dark");
    }
    try {
      const p = localStorage.getItem(LS_PRESETS);
      if (p) setUserPresets(JSON.parse(p) as ThemePreset[]);
    } catch {
      /* ignore */
    }
  }, []);

  type Look = { mode: ThemeMode; overrides: Record<string, string>; preset: string | null; edits: string[]; saved: string | null };

  const persist = useCallback((look: Look) => {
    const blob: StoredTheme = { mode: look.mode, overrides: look.overrides };
    if (look.preset) {
      blob.preset = look.preset;
      blob.edits = look.edits;
    }
    if (look.saved) blob.saved = look.saved;
    try {
      localStorage.setItem(LS_THEME, JSON.stringify(blob));
    } catch {
      /* ignore */
    }
    onChangeRef.current?.(blob);
  }, []);

  const baseOf = (cssVar: string) => (mode === "light" ? LIGHT : DARK)[cssVar];
  const valueOf = (cssVar: string) => overrides[cssVar] ?? baseOf(cssVar);

  /** Swap the document + state to a new look in one step. */
  const commit = (look: Look) => {
    clearOverrides();
    setMode(look.mode);
    applyMode(look.mode);
    applyOverrides(look.overrides);
    setOverrides(look.overrides);
    setPreset(look.preset);
    setEdits(look.edits);
    setSaved(look.saved);
    persist(look);
  };

  const setVar = (cssVar: string, value: string) => {
    root().style.setProperty(cssVar, value);
    const next = { ...overrides, [cssVar]: value };
    const family = findFamily(preset);
    // Within a family, record the token as an edit — or drop it when set back to the
    // family's own value. A manual edit means the look is no longer the saved preset.
    let nextEdits: string[] = [];
    if (family) {
      const keys = editKeys(overrides, edits).filter((k) => k !== cssVar);
      nextEdits = family[mode][cssVar] === value ? keys : [...keys, cssVar];
    }
    setOverrides(next);
    setEdits(nextEdits);
    setSaved(null);
    persist({ mode, overrides: next, preset, edits: nextEdits, saved: null });
  };

  // Within a family, the toggle moves to the family's other variant and carries the
  // user's own edits across; without one, the overrides stay and only the base flips.
  const changeMode = (m: ThemeMode) => {
    if (m === mode) return;
    const family = findFamily(preset);
    if (family) {
      const keys = editKeys(overrides, edits);
      commit({ mode: m, overrides: { ...family[m], ...pick(overrides, keys) }, preset: family.id, edits: keys, saved: null });
    } else {
      setMode(m);
      applyMode(m);
      setSaved(null);
      persist({ mode: m, overrides, preset, edits, saved: null });
    }
  };

  const reset = () => commit({ mode, overrides: {}, preset: null, edits: [], saved: null });

  const applyFamily = (family: ThemeFamily) =>
    commit({ mode, overrides: { ...family[mode] }, preset: family.id, edits: [], saved: null });
  // A saved or host preset is identified by `saved` only; it moves with the toggle when it
  // records the family it came from — its own id is never mistaken for a family id.
  const applyPreset = (p: ThemePreset) => {
    const family = findFamily(p.family);
    commit({
      mode: p.mode,
      overrides: { ...p.overrides },
      preset: family ? family.id : null,
      edits: family ? (p.edits ?? []) : [],
      saved: p.id,
    });
  };

  // Reset the import surface without touching the document or persistence.
  const closeImport = () => {
    setImportOpen(false);
    setImportText("");
    setImportError("");
    setImportPreview(null);
  };
  const toggleImport = () => (importOpen ? closeImport() : setImportOpen(true));

  // Validate the pasted blob; on success show a preview (no mutation), on failure
  // surface a legible inline error and clear any prior preview.
  const previewImport = () => {
    const res = parseImportedPalette(importText);
    if (!res.ok) {
      setImportError(res.error);
      setImportPreview(null);
      return;
    }
    setImportError("");
    setImportPreview(res.value);
  };

  // Commit the previewed palette through the SAME path as a preset — so an
  // imported palette is indistinguishable from a preset/manual edit. A family look
  // exported by Copy JSON keeps its family (when this panel knows it) and its edits.
  const applyImport = () => {
    if (!importPreview) return;
    const family = findFamily(importPreview.preset);
    commit({
      mode: importPreview.mode,
      overrides: importPreview.overrides,
      preset: family ? family.id : null,
      edits: family ? (importPreview.edits ?? []) : [],
      saved: null,
    });
    closeImport();
  };

  const activeFamily = findFamily(preset);
  const activeEdits = activeFamily ? editKeys(overrides, edits) : [];

  const savePreset = () => {
    const name = presetName.trim();
    if (!name) return;
    const p: ThemePreset = { id: `user-${name.toLowerCase().replace(/\s+/g, "-")}`, name, mode, overrides };
    if (activeFamily) {
      p.family = activeFamily.id;
      p.edits = activeEdits;
    }
    const next = [...userPresets.filter((x) => x.id !== p.id), p];
    setUserPresets(next);
    setPresetName("");
    setSaved(p.id);
    persist({ mode, overrides, preset, edits: activeEdits, saved: p.id });
    try {
      localStorage.setItem(LS_PRESETS, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const copy = (text: string, what: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(""), 1400);
  };
  const exportCss = () => {
    const body = Object.entries(overrides)
      .map(([k, v]) => `  ${k}: ${v};`)
      .join("\n");
    copy(`:root {\n${body}\n}`, "css");
  };
  const exportJson = () => {
    const blob: ImportedPalette = { mode, overrides };
    if (activeFamily) {
      blob.preset = activeFamily.id;
      blob.edits = activeEdits;
    }
    copy(JSON.stringify(blob, null, 2), "json");
  };
  /** The overrides in effect for mode `m`: the current ones for the current mode; for the
   *  other mode, what the toggle would produce (the family's variant plus the user's edits). */
  const overridesFor = (m: ThemeMode) =>
    m === mode || !activeFamily ? overrides : { ...activeFamily[m], ...pick(overrides, activeEdits) };
  const exportDTCG = () => {
    // W3C DTCG (draft) tree of the effective theme — dark at root, light mirrored under
    // "light" and tagged via $extensions. With a family active each mode takes that
    // family's own variant; otherwise the overrides win over the base in BOTH modes.
    // Vars outside the panel groups (charts…) are not exported.
    const tree = (m: ThemeMode) => {
      const base = m === "light" ? LIGHT : DARK;
      const ov = overridesFor(m);
      const out: Record<string, unknown> = {};
      for (const cssVar of ALL_VARS) {
        const group = GROUPS.find((g) => g.match(cssVar));
        const dtcg = group && DTCG_GROUPS[group.label];
        if (!dtcg) continue;
        const bare = cssVar.replace(/^--pl-/, "");
        const name = camelize(bare.startsWith(dtcg.strip) ? bare.slice(dtcg.strip.length) : bare);
        const value = ov[cssVar] ?? base[cssVar];
        const token: DtcgToken = { $value: value, $type: isColor(value) ? "color" : "dimension" };
        if (m === "light") token.$extensions = { mode: "light" };
        let node = out;
        for (const key of dtcg.path) node = (node[key] ??= {}) as Record<string, unknown>;
        node[name] = token;
      }
      return out;
    };
    copy(JSON.stringify({ ...tree("dark"), light: tree("light") }, null, 2), "dtcg");
  };

  const dirty = Object.keys(overrides).length;
  const edited = activeEdits.length > 0;
  const savedPresets = [...extraPresets, ...userPresets];
  const segmented = <T extends string>(label: string, options: readonly T[], value: T, onPick: (v: T) => void) => (
    <div className="pl-segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          className={cx("pl-segmented__btn", value === o && "pl-segmented__btn--active")}
          aria-pressed={value === o}
          onClick={() => onPick(o)}
        >
          {o}
        </button>
      ))}
    </div>
  );

  return (
    <div className={cx("pl-theme-panel", className)}>
      <div className="pl-theme-panel__bar">
        <span className="pl-theme-panel__title">Theme</span>
        {segmented("Color scheme", ["dark", "light"] as const, mode, changeMode)}
        <span className="pl-theme-panel__spacer" />
        <Button size="sm" variant="ghost" onClick={reset} disabled={!dirty && !preset}>
          Reset{dirty ? ` (${dirty})` : ""}
        </Button>
      </div>

      <div className="pl-theme-panel__presets">
        {segmented("Panel view", ["presets", "customize"] as const, view, setView)}
        <span className="pl-theme-panel__spacer" />
        <Button size="sm" variant="ghost" onClick={exportCss} disabled={!dirty}>
          {copied === "css" ? "Copied" : "Copy CSS"}
        </Button>
        <Button size="sm" variant="ghost" onClick={exportJson} disabled={!dirty}>
          {copied === "json" ? "Copied" : "Copy JSON"}
        </Button>
        <Button size="sm" variant="ghost" onClick={exportDTCG}>
          {copied === "dtcg" ? "Copied" : "Copy DTCG"}
        </Button>
        <Button size="sm" variant="ghost" onClick={toggleImport} aria-expanded={importOpen}>
          Import
        </Button>
      </div>
      {importOpen && (
        <div className="pl-theme-import">
          <textarea
            className="pl-input pl-theme-import__textarea"
            aria-label="Palette JSON to import"
            aria-describedby={importError ? importErrorId : undefined}
            aria-invalid={importError ? true : undefined}
            placeholder={'Paste a generated palette: {"mode":"dark","overrides":{ … }}'}
            spellCheck={false}
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              setImportError("");
              setImportPreview(null);
            }}
          />
          <div className="pl-theme-import__actions">
            <Button size="sm" onClick={previewImport} disabled={!importText.trim()}>
              Preview
            </Button>
            <Button size="sm" onClick={applyImport} disabled={!importPreview}>
              Apply
            </Button>
            <Button size="sm" variant="ghost" onClick={closeImport}>
              Cancel
            </Button>
          </div>
          {importError && (
            <p id={importErrorId} className="pl-theme-import__error" role="alert" aria-live="polite">
              {importError}
            </p>
          )}
          {importPreview &&
            (() => {
              // Resolve contrast pairs from the INCOMING palette — incoming overrides
              // layered on the incoming mode's base, NOT the live document's vars.
              const base = importPreview.mode === "light" ? LIGHT : DARK;
              const resolve = (cssVar: string) => importPreview.overrides[cssVar] ?? base[cssVar];
              const colorOverrides = Object.entries(importPreview.overrides).filter(([, v]) => isColor(v));
              return (
                <div className="pl-theme-import__preview">
                  <ul className="pl-theme-import__swatches" aria-label="Imported color overrides">
                    {colorOverrides.map(([k, v]) => (
                      <li
                        key={k}
                        data-import-swatch={k}
                        className="pl-theme-import__swatch"
                        style={{ background: toSwatchHex(v) }}
                        title={`${k}: ${v}`}
                        aria-label={`${k}: ${v}`}
                      />
                    ))}
                  </ul>
                  <ul className="pl-theme-import__badges" aria-label="WCAG contrast checks for the imported palette (advisory)">
                    {CONTRAST_PAIRS.map((p) => {
                      const ratio = contrastRatio(resolve(p.fg), resolve(p.bg));
                      const level = ratio == null ? null : wcagLevel(ratio);
                      return (
                        <li
                          key={p.id}
                          data-import-pair={p.id}
                          className={cx("pl-theme-import__badge", level === "FAIL" && "pl-theme-contrast--fail")}
                          aria-label={`${p.name}: ${
                            ratio == null ? "contrast not computable" : `contrast ${ratio.toFixed(2)} to 1`
                          } — ${level ?? "no rating"}`}
                        >
                          <span className="pl-theme-import__badge-label" aria-hidden>
                            {p.label}
                          </span>
                          <span aria-hidden>
                            <Badge status={level ? LEVEL_TONE[level] : "neutral"}>
                              {level ? `${level} ${ratio!.toFixed(2)}:1` : "—"}
                            </Badge>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })()}
        </div>
      )}

      {/* Advisory WCAG readout for the pairs body text renders in — informs the
          pick, never blocks it. Layout is inline because styles/theming.css is
          flattened into the committed dist/plugin-kit.css bundle; the badges
          reuse .pl-badge so the warn tone tracks the active theme's tokens. */}
      <div
        className="pl-theme-panel__contrast"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "var(--pl-space-2)",
          padding: "var(--pl-space-2) var(--pl-space-3)",
          borderBottom: "var(--pl-border-width) solid var(--pl-color-border)",
        }}
      >
        <span className="pl-theme-panel__title" aria-hidden>
          Contrast
        </span>
        <ul
          aria-label="WCAG contrast checks (advisory)"
          style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--pl-space-2)", margin: 0, padding: 0, listStyle: "none" }}
        >
          {CONTRAST_PAIRS.map((p) => {
            const ratio = contrastRatio(valueOf(p.fg), valueOf(p.bg));
            const level = ratio == null ? null : wcagLevel(ratio);
            return (
              <li
                key={p.id}
                data-pair={p.id}
                className={cx("pl-theme-contrast", level === "FAIL" && "pl-theme-contrast--fail")}
                title={`${p.fg} on ${p.bg}`}
                aria-label={`${p.name}: ${ratio == null ? "contrast not computable" : `contrast ${ratio.toFixed(2)} to 1`}, ${level ?? "no rating"}`}
                style={{ display: "inline-flex", alignItems: "center", gap: "var(--pl-space-1_5)" }}
              >
                <span aria-hidden style={{ fontSize: 12, color: "var(--pl-color-fg-muted)" }}>
                  {p.label}
                </span>
                <span aria-hidden>
                  <Badge status={level ? LEVEL_TONE[level] : "neutral"}>{level ? `${level} ${ratio!.toFixed(2)}:1` : "—"}</Badge>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {view === "presets" ? (
        <div className="pl-theme-panel__groups pl-theme-gallery">
          {[...THEME_FAMILY_GROUPS].map((group) => {
            const list = allFamilies.filter((f) => f.group === group);
            if (!list.length) return null;
            return (
              <section key={group} className="pl-theme-gallery__group" aria-label={`${group} themes`}>
                <h3 className="pl-theme-group__legend">{group}</h3>
                <div className="pl-theme-gallery__grid">
                  {list.map((f) => (
                    <ThemeTile
                      key={f.id}
                      name={f.name}
                      title={f.blurb}
                      mode={mode}
                      overrides={f[mode]}
                      active={preset === f.id && !saved}
                      edited={preset === f.id && !saved && edited}
                      onApply={() => applyFamily(f)}
                      dataAttr={{ "data-family": f.id }}
                    />
                  ))}
                </div>
              </section>
            );
          })}
          <section className="pl-theme-gallery__group" aria-label="Saved themes">
            <h3 className="pl-theme-group__legend">Saved</h3>
            {savedPresets.length > 0 && (
              <div className="pl-theme-gallery__grid">
                {savedPresets.map((p) => (
                  <ThemeTile
                    key={p.id}
                    name={p.name}
                    title={`${p.name} (${p.mode})`}
                    mode={p.mode}
                    overrides={p.overrides}
                    active={saved === p.id}
                    edited={false}
                    onApply={() => applyPreset(p)}
                    dataAttr={{ "data-preset": p.id }}
                  />
                ))}
              </div>
            )}
            <div className="pl-theme-gallery__save">
              <input
                className="pl-input pl-theme-panel__preset-name"
                aria-label="Preset name"
                placeholder="Save current as…"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && savePreset()}
              />
              <Button size="sm" onClick={savePreset} disabled={!presetName.trim()}>
                Save
              </Button>
            </div>
          </section>
        </div>
      ) : (
        <div className="pl-theme-panel__groups">
          {GROUPS.map((g) => {
            const vars = ALL_VARS.filter(g.match);
            if (!vars.length) return null;
            return (
              <fieldset key={g.label} className="pl-theme-group">
                <legend className="pl-theme-group__legend">{g.label}</legend>
                {vars.map((v) => {
                  const val = valueOf(v);
                  const color = isColor(val);
                  const changed = v in overrides;
                  return (
                    <label key={v} className={cx("pl-theme-row", changed && "pl-theme-row--changed")}>
                      {color ? (
                        <input
                          type="color"
                          className="pl-theme-row__swatch"
                          value={toSwatchHex(val)}
                          onInput={(e) => setVar(v, reformat((e.target as HTMLInputElement).value, val))}
                          aria-label={prettyLabel(v)}
                        />
                      ) : (
                        <span className="pl-theme-row__swatch pl-theme-row__swatch--none" aria-hidden />
                      )}
                      <span className="pl-theme-row__label" title={v}>
                        {prettyLabel(v)}
                      </span>
                      <input
                        className="pl-theme-row__value"
                        value={val}
                        spellCheck={false}
                        onChange={(e) => setVar(v, e.target.value)}
                      />
                    </label>
                  );
                })}
              </fieldset>
            );
          })}
        </div>
      )}
    </div>
  );
}
