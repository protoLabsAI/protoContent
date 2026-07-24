import { useCallback, useEffect, useState } from "react";
import { converter, formatHex, formatRgb, parse, wcagLuminance } from "culori";
import tokens from "@protolabsai/design/tokens.json";
import { Badge, Button } from "./primitives";
import { cx } from "./internal";

// ── Token registry, derived from @protolabsai/design so it stays in sync ────────
// Mirrors the design package's build flatten (kebab + `--pl` prefix) exactly, so
// the var names we write match the ones the tokens.css emits.
const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
function flatten(obj: Record<string, unknown>, prefix: string, acc: Record<string, string>) {
  for (const [k, v] of Object.entries(obj)) {
    const name = `${prefix}-${kebab(k)}`;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      flatten(v as Record<string, unknown>, name, acc);
    } else {
      acc[name] = String(v);
    }
  }
  return acc;
}

const T = tokens as {
  color: Record<string, unknown>;
  radius: unknown;
  borderWidth: unknown;
  light?: { color?: Record<string, unknown> };
};

/** Default (dark) values for every editable token, keyed by CSS var. */
const DARK = flatten({ color: T.color, radius: T.radius, borderWidth: T.borderWidth }, "--pl", {});
/** Light values = dark base with the design package's light overrides layered on. */
const LIGHT = { ...DARK, ...flatten({ color: T.light?.color ?? {} }, "--pl", {}) };

export type ThemeMode = "light" | "dark";

type TokenGroup = {
  label: string;
  match: (v: string) => boolean;
  /** DTCG (Copy DTCG export) mapping: the semantic path this group nests under,
   *  the prefixes stripped to derive a token's bare leaf name (first match wins,
   *  so order longest-first), and the DTCG `$type` its tokens carry. */
  dtcg: { path: string[]; strip: string[]; type: "color" | "dimension" };
};
// Colors + shape — the meaningful white-label knobs. Order = panel order.
const GROUPS: TokenGroup[] = [
  { label: "Brand", match: (v) => v.startsWith("--pl-color-brand-"), dtcg: { path: ["color", "brand"], strip: ["--pl-color-brand-"], type: "color" } },
  { label: "Accent", match: (v) => v.startsWith("--pl-color-accent") || v === "--pl-color-focus", dtcg: { path: ["color", "accent"], strip: ["--pl-color-accent-", "--pl-color-"], type: "color" } },
  { label: "Surfaces", match: (v) => v.startsWith("--pl-color-bg") || v === "--pl-color-overlay", dtcg: { path: ["color", "surfaces"], strip: ["--pl-color-"], type: "color" } },
  { label: "Text", match: (v) => v.startsWith("--pl-color-fg"), dtcg: { path: ["color", "text"], strip: ["--pl-color-"], type: "color" } },
  { label: "Status", match: (v) => v.startsWith("--pl-color-status-"), dtcg: { path: ["color", "status"], strip: ["--pl-color-status-"], type: "color" } },
  { label: "Borders", match: (v) => v.startsWith("--pl-color-border"), dtcg: { path: ["color", "borders"], strip: ["--pl-color-"], type: "color" } },
  { label: "Shape", match: (v) => v === "--pl-radius" || v === "--pl-border-width", dtcg: { path: ["dimension"], strip: ["--pl-"], type: "dimension" } },
];
const ALL_VARS = Object.keys(DARK);

const prettyLabel = (v: string) =>
  v
    .replace(/^--pl-(color-)?/, "")
    .replace(/^(brand|status|accent|bg|fg|border)-?/, "")
    .replace(/-/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase()) || v.replace(/^--pl-/, "");

// ── DTCG (W3C Design Tokens, draft) serialization — the "Copy DTCG" export ──────
// Turns the CURRENT effective theme (base tokens + live overrides) into a Tokens
// Studio–importable JSON object: role-grouped ($type-tagged) DTCG tokens with dark
// effective values at the root and light effective values under a "light" key.
export type DtcgToken = { $value: string; $type: "color" | "dimension"; $extensions?: { mode: "light" } };
export type DtcgDocument = Record<string, unknown>;

/** A token's bare DTCG leaf name — the first `strip` prefix that leaves something
 *  behind is removed (e.g. "--pl-color-brand-lavender" → "lavender"). */
const dtcgLeaf = (v: string, strip: string[]) => {
  for (const p of strip) if (v.startsWith(p) && v.length > p.length) return v.slice(p.length);
  return v.replace(/^--pl-(color-)?/, "");
};

/** Nest `token` at `path`/`leaf` inside `tree`, creating intermediate groups. */
function nest(tree: Record<string, any>, path: string[], leaf: string, token: DtcgToken) {
  let node = tree;
  for (const seg of path) node = node[seg] ??= {};
  node[leaf] = token;
}

/** Serialize the effective theme to a W3C DTCG document. `overrides` win over the
 *  base for BOTH modes (overrides[v] ?? DARK[v] for dark, ?? LIGHT[v] for light);
 *  dark tokens sit at the root, light tokens go under "light" tagged mode:light. */
export function themeToDtcg(overrides: Record<string, string> = {}): DtcgDocument {
  const dark: Record<string, any> = {};
  const light: Record<string, any> = {};
  for (const g of GROUPS) {
    for (const v of ALL_VARS.filter(g.match)) {
      const leaf = dtcgLeaf(v, g.dtcg.strip);
      const { path, type } = g.dtcg;
      nest(dark, path, leaf, { $value: overrides[v] ?? DARK[v], $type: type });
      nest(light, path, leaf, { $value: overrides[v] ?? LIGHT[v], $type: type, $extensions: { mode: "light" } });
    }
  }
  return { ...dark, light };
}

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

/** WCAG 2.x contrast ratio (1–21) between two culori-readable colors, from
 *  relative luminance: (L_hi + 0.05) / (L_lo + 0.05). A translucent fg is
 *  composited over the bg first, so the ratio describes what the eye sees.
 *  Returns null when either value doesn't parse (e.g. mid-edit in the panel). */
export function contrastRatio(fg: string, bg: string): number | null {
  const f = parse(fg);
  const b = parse(bg);
  if (!f || !b) return null;
  const under = toRgb(b);
  let over = toRgb(f);
  const a = over.alpha ?? 1;
  if (a < 1) {
    over = {
      mode: "rgb",
      r: over.r * a + under.r * (1 - a),
      g: over.g * a + under.g * (1 - a),
      b: over.b * a + under.b * (1 - a),
    };
  }
  const lf = wcagLuminance(over);
  const lb = wcagLuminance(under);
  return (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05);
}

/** WCAG 2.x pass level for a contrast ratio: AAA ≥ 7, AA ≥ 4.5 (normal text),
 *  AA-large ≥ 3 (large text / UI only), FAIL below that. */
export function wcagLevel(ratio: number): WcagLevel {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA-large";
  return "FAIL";
}

const LEVEL_TONE = { AAA: "success", AA: "success", "AA-large": "neutral", FAIL: "warning" } as const;

// ── Presets ─────────────────────────────────────────────────────────────────────
export type ThemePreset = {
  id: string;
  name: string;
  mode: ThemeMode;
  /** CSS-var → value overrides layered on the base theme. */
  overrides: Record<string, string>;
};

// Surface and accent overrides — exported so callers (e.g. protoAgent) can read
// and apply presets programmatically, not only through the ThemePanel UI.
export const BUILTIN_PRESETS: ThemePreset[] = [
  // ── Brand ──────────────────────────────────────────────────────────────────
  { id: "pl-dark",  name: "protoLabs Dark",  mode: "dark",  overrides: {} },
  { id: "pl-light", name: "protoLabs Light", mode: "light", overrides: {} },

  // ── Dark surface variants ──────────────────────────────────────────────────
  // Surfaces derived from shadcn v4 neutral palette oklch values; brand accent kept.
  {
    id: "steel",
    name: "Steel",
    mode: "dark",
    // Zinc: cool blue-gray ground (h≈286). Feels industrial and precise.
    overrides: {
      "--pl-color-bg":            "oklch(0.141 0.005 285.823)",
      "--pl-color-bg-raised":     "oklch(0.21 0.006 285.885)",
      "--pl-color-bg-subtle":     "oklch(0.274 0.006 286.033)",
      "--pl-color-bg-hover":      "oklch(0.175 0.005 285.850)",
      "--pl-color-bg-inset":      "oklch(0.105 0.004 285.800)",
      "--pl-color-fg":            "oklch(0.985 0 0)",
      "--pl-color-fg-muted":      "oklch(0.705 0.015 286.067)",
      "--pl-color-fg-subtle":     "oklch(0.552 0.016 285.938)",
      "--pl-color-border":        "oklch(1 0 0 / 10%)",
      "--pl-color-border-strong": "oklch(1 0 0 / 20%)",
    },
  },
  {
    id: "walnut",
    name: "Walnut",
    mode: "dark",
    // Stone: warm brown-gray ground (h≈49–56). Grounded, organic.
    overrides: {
      "--pl-color-bg":            "oklch(0.147 0.004 49.25)",
      "--pl-color-bg-raised":     "oklch(0.216 0.006 56.043)",
      "--pl-color-bg-subtle":     "oklch(0.268 0.007 34.298)",
      "--pl-color-bg-hover":      "oklch(0.180 0.005 50.000)",
      "--pl-color-bg-inset":      "oklch(0.108 0.003 49.000)",
      "--pl-color-fg":            "oklch(0.985 0.001 106.423)",
      "--pl-color-fg-muted":      "oklch(0.709 0.010 56.259)",
      "--pl-color-fg-subtle":     "oklch(0.553 0.013 58.071)",
      "--pl-color-border":        "oklch(1 0 0 / 10%)",
      "--pl-color-border-strong": "oklch(1 0 0 / 20%)",
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    mode: "dark",
    // Deep slate-blue ground (h≈264). More dramatic; harmonizes with brand lavender.
    overrides: {
      "--pl-color-bg":            "oklch(0.118 0.016 264)",
      "--pl-color-bg-raised":     "oklch(0.165 0.014 264)",
      "--pl-color-bg-subtle":     "oklch(0.215 0.012 264)",
      "--pl-color-bg-hover":      "oklch(0.145 0.015 264)",
      "--pl-color-bg-inset":      "oklch(0.088 0.013 264)",
      "--pl-color-fg":            "oklch(0.940 0.006 260)",
      "--pl-color-fg-muted":      "oklch(0.720 0.010 264)",
      "--pl-color-fg-subtle":     "oklch(0.550 0.009 264)",
      "--pl-color-border":        "oklch(1 0 0 / 9%)",
      "--pl-color-border-strong": "oklch(1 0 0 / 18%)",
    },
  },

  // ── Dark accent swaps (default surfaces, brand marks replaced) ─────────────
  {
    id: "amber",
    name: "Amber",
    mode: "dark",
    overrides: {
      "--pl-color-accent":       "#f59e0b",
      "--pl-color-accent-hover": "#d97706",
      "--pl-color-accent-fg":    "#fbbf24",
      "--pl-color-focus":        "#f59e0b",
      "--pl-color-fg-on-accent": "oklch(0.145 0 0)",
    },
  },
  {
    id: "teal",
    name: "Teal",
    mode: "dark",
    overrides: {
      "--pl-color-accent":       "#14b8a6",
      "--pl-color-accent-hover": "#0d9488",
      "--pl-color-accent-fg":    "#2dd4bf",
      "--pl-color-focus":        "#14b8a6",
      "--pl-color-fg-on-accent": "oklch(0.985 0 0)",
    },
  },
  {
    id: "rose",
    name: "Rose",
    mode: "dark",
    // Shadcn rose palette oklch values, mapped to pl accent tokens.
    overrides: {
      "--pl-color-accent":       "oklch(0.586 0.253 17.585)",
      "--pl-color-accent-hover": "oklch(0.645 0.246 16.439)",
      "--pl-color-accent-fg":    "oklch(0.810 0.117 11.638)",
      "--pl-color-focus":        "oklch(0.586 0.253 17.585)",
      "--pl-color-fg-on-accent": "oklch(0.985 0 0)",
    },
  },
  {
    id: "ocean",
    name: "Ocean",
    mode: "dark",
    // Sky-blue accent (h≈232). Cool contrast to the brand lavender.
    overrides: {
      "--pl-color-accent":       "oklch(0.62 0.18 232)",
      "--pl-color-accent-hover": "oklch(0.68 0.16 232)",
      "--pl-color-accent-fg":    "oklch(0.81 0.12 228)",
      "--pl-color-focus":        "oklch(0.62 0.18 232)",
      "--pl-color-fg-on-accent": "oklch(0.985 0 0)",
    },
  },

  // ── Special ────────────────────────────────────────────────────────────────
  {
    id: "claudia",
    name: "Claudia",
    mode: "dark",
    // A tribute to Claude Code desktop: warm charcoal ground, coral accent,
    // slightly warm near-white text. Ground hue ≈ h52 (warm gray-brown).
    // Coral ≈ oklch(0.65 0.14 40) — Claude's signature orange.
    overrides: {
      "--pl-color-bg":            "oklch(0.148 0.008 52)",
      "--pl-color-bg-raised":     "oklch(0.196 0.008 52)",
      "--pl-color-bg-subtle":     "oklch(0.252 0.007 50)",
      "--pl-color-bg-hover":      "oklch(0.175 0.008 52)",
      "--pl-color-bg-inset":      "oklch(0.110 0.006 50)",
      "--pl-color-fg":            "oklch(0.965 0.006 80)",
      "--pl-color-fg-muted":      "oklch(0.720 0.010 65)",
      "--pl-color-fg-subtle":     "oklch(0.548 0.008 62)",
      "--pl-color-border":        "oklch(1 0 0 / 10%)",
      "--pl-color-border-strong": "oklch(1 0 0 / 20%)",
      "--pl-color-accent":        "oklch(0.65 0.14 40)",
      "--pl-color-accent-hover":  "oklch(0.70 0.13 42)",
      "--pl-color-accent-fg":     "oklch(0.80 0.11 43)",
      "--pl-color-focus":         "oklch(0.65 0.14 40)",
      "--pl-color-fg-on-accent":  "oklch(0.145 0 0)",
      "--pl-gradient-brand":      "linear-gradient(135deg, oklch(0.72 0.13 44) 0%, oklch(0.63 0.15 39) 50%, oklch(0.54 0.16 35) 100%)",
    },
  },

  // ── Light surface variants ─────────────────────────────────────────────────
  {
    id: "stone-light",
    name: "Stone Light",
    mode: "light",
    // Warm cream ground (h≈70–75) from shadcn stone light. Brand indigo accent pops.
    overrides: {
      "--pl-color-bg":            "oklch(0.985 0.003 75)",
      "--pl-color-bg-raised":     "oklch(1 0 0)",
      "--pl-color-bg-subtle":     "oklch(0.965 0.003 70)",
      "--pl-color-bg-hover":      "oklch(0.948 0.004 72)",
      "--pl-color-bg-inset":      "oklch(0.975 0.003 76)",
      "--pl-color-fg":            "oklch(0.147 0.004 49.25)",
      "--pl-color-fg-muted":      "oklch(0.553 0.013 58.071)",
      "--pl-color-fg-subtle":     "oklch(0.680 0.011 58)",
      "--pl-color-border":        "oklch(0.923 0.003 48.717)",
      "--pl-color-border-strong": "oklch(0.850 0.005 49)",
    },
  },
];

const LS_THEME = "pl-theme";
const LS_PRESETS = "pl-theme-presets";

const root = () => document.documentElement;
const applyMode = (mode: ThemeMode) => root().setAttribute("data-theme", mode);
const applyOverrides = (overrides: Record<string, string>) => {
  for (const [k, v] of Object.entries(overrides)) root().style.setProperty(k, v);
};

function readStored(): { mode: ThemeMode; overrides: Record<string, string> } | null {
  try {
    const raw = localStorage.getItem(LS_THEME);
    return raw ? (JSON.parse(raw) as { mode: ThemeMode; overrides: Record<string, string> }) : null;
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

/** Live theme editor — maps every color + shape token to a control, repaints the
 *  document in real time as you drag a picker, toggles light/dark, and saves named
 *  presets (localStorage) you can switch back to. White-label control surface. */
export function ThemePanel({
  className,
  presets: extraPresets = [],
}: {
  className?: string;
  /** Extra read-only presets to offer alongside the built-ins. */
  presets?: ThemePreset[];
}) {
  const [mode, setMode] = useState<ThemeMode>("dark");
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [userPresets, setUserPresets] = useState<ThemePreset[]>([]);
  const [presetName, setPresetName] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    const t = readStored();
    if (t) {
      setMode(t.mode);
      setOverrides(t.overrides);
      applyMode(t.mode);
      applyOverrides(t.overrides);
    } else {
      const cur = root().getAttribute("data-theme");
      setMode(cur === "light" ? "light" : "dark");
    }
    try {
      const p = localStorage.getItem(LS_PRESETS);
      if (p) setUserPresets(JSON.parse(p) as ThemePreset[]);
    } catch {
      /* ignore */
    }
  }, []);

  const persist = useCallback((m: ThemeMode, o: Record<string, string>) => {
    try {
      localStorage.setItem(LS_THEME, JSON.stringify({ mode: m, overrides: o }));
    } catch {
      /* ignore */
    }
  }, []);

  const baseFor = (cssVar: string) => (mode === "light" ? LIGHT : DARK)[cssVar];
  const valueOf = (cssVar: string) => overrides[cssVar] ?? baseFor(cssVar);

  const setVar = (cssVar: string, value: string) => {
    root().style.setProperty(cssVar, value);
    setOverrides((prev) => {
      const next = { ...prev, [cssVar]: value };
      persist(mode, next);
      return next;
    });
  };

  const changeMode = (m: ThemeMode) => {
    setMode(m);
    applyMode(m);
    persist(m, overrides);
  };

  const reset = () => {
    for (const k of Object.keys(overrides)) root().style.removeProperty(k);
    setOverrides({});
    persist(mode, {});
  };

  const applyPreset = (id: string) => {
    if (!id) return;
    const p = [...BUILTIN_PRESETS, ...extraPresets, ...userPresets].find((x) => x.id === id);
    if (!p) return;
    for (const k of Object.keys(overrides)) root().style.removeProperty(k);
    setMode(p.mode);
    applyMode(p.mode);
    applyOverrides(p.overrides);
    setOverrides(p.overrides);
    persist(p.mode, p.overrides);
  };

  const savePreset = () => {
    const name = presetName.trim();
    if (!name) return;
    const p: ThemePreset = { id: `user-${name.toLowerCase().replace(/\s+/g, "-")}`, name, mode, overrides };
    const next = [...userPresets.filter((x) => x.id !== p.id), p];
    setUserPresets(next);
    setPresetName("");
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
  const exportJson = () => copy(JSON.stringify({ mode, overrides }, null, 2), "json");
  // Full effective theme (base + overrides, both modes) — meaningful even when
  // clean, so unlike CSS/JSON (which emit only the override diff) it isn't gated.
  const exportDtcg = () => copy(JSON.stringify(themeToDtcg(overrides), null, 2), "dtcg");

  const dirty = Object.keys(overrides).length;
  const allPresets = [...BUILTIN_PRESETS, ...extraPresets, ...userPresets];

  return (
    <div className={cx("pl-theme-panel", className)}>
      <div className="pl-theme-panel__bar">
        <span className="pl-theme-panel__title">Theme</span>
        <div className="pl-segmented" role="group" aria-label="Color scheme">
          {(["dark", "light"] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={cx("pl-segmented__btn", mode === m && "pl-segmented__btn--active")}
              aria-pressed={mode === m}
              onClick={() => changeMode(m)}
            >
              {m}
            </button>
          ))}
        </div>
        <span className="pl-theme-panel__spacer" />
        <Button size="sm" variant="ghost" onClick={reset} disabled={!dirty}>
          Reset{dirty ? ` (${dirty})` : ""}
        </Button>
      </div>

      <div className="pl-theme-panel__presets">
        <select
          className="pl-input pl-select pl-theme-panel__preset-select"
          aria-label="Apply preset"
          value=""
          onChange={(e) => applyPreset(e.target.value)}
        >
          <option value="">Apply preset…</option>
          {allPresets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <input
          className="pl-input pl-theme-panel__preset-name"
          placeholder="Save current as…"
          value={presetName}
          onChange={(e) => setPresetName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && savePreset()}
        />
        <Button size="sm" onClick={savePreset} disabled={!presetName.trim()}>
          Save
        </Button>
        <span className="pl-theme-panel__spacer" />
        <Button size="sm" variant="ghost" onClick={exportCss} disabled={!dirty}>
          {copied === "css" ? "Copied" : "Copy CSS"}
        </Button>
        <Button size="sm" variant="ghost" onClick={exportJson} disabled={!dirty}>
          {copied === "json" ? "Copied" : "Copy JSON"}
        </Button>
        <Button size="sm" variant="ghost" onClick={exportDtcg}>
          {copied === "dtcg" ? "Copied" : "Copy DTCG"}
        </Button>
      </div>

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
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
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
    </div>
  );
}
