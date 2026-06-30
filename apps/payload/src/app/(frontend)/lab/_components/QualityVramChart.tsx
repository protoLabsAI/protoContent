/**
 * Quality-vs-VRAM scatter — the lab's signature viz (issue #368). The aggregators
 * chart quality vs price; on one rig the axis that matters is quality vs VRAM, so
 * "size is not destiny" reads straight off the plot. Pure SVG, server-rendered,
 * design-token colors. Glyph encodes tier: daily-driver ●, candidate ◆, parked △.
 */

export type ChartPoint = {
  slug: string;
  name: string;
  vram_gb: number;
  score: number;
  tier: "daily-driver" | "candidate" | "parked";
  node: "ava" | "protolab";
};

const W = 760;
const H = 400;
const M = { top: 24, right: 24, bottom: 52, left: 60 };
const PLOT_W = W - M.left - M.right;
const PLOT_H = H - M.top - M.bottom;

// Fixed domains keep the band honest across re-seeds; widen if data moves past them.
const X_MIN = 0;
const X_MAX = 40;
const Y_MIN = 0.6;
const Y_MAX = 0.85;
const X_TICKS = [4, 12, 19, 35];
const Y_TICKS = [0.65, 0.7, 0.75, 0.8, 0.85];

const sx = (v: number) => M.left + ((v - X_MIN) / (X_MAX - X_MIN)) * PLOT_W;
const sy = (v: number) => M.top + (1 - (v - Y_MIN) / (Y_MAX - Y_MIN)) * PLOT_H;

// Color encodes node (which rig); glyph encodes tier. Cross-node y-values are
// not head-to-head (different judge/trials) — the caption says so.
const nodeColor = (node: ChartPoint["node"]) =>
  node === "ava" ? "var(--pl-color-accent)" : "var(--pl-color-status-success)";

function Glyph({ tier, node, x, y }: { tier: ChartPoint["tier"]; node: ChartPoint["node"]; x: number; y: number }) {
  const color = nodeColor(node);
  const fill = tier === "parked" ? "var(--pl-color-bg)" : color;
  if (tier === "candidate") {
    const r = 6;
    return <path d={`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`} fill={fill} stroke={color} strokeWidth={1.5} />;
  }
  if (tier === "parked") {
    const r = 6.5;
    return <path d={`M${x} ${y - r}L${x + r} ${y + r}L${x - r} ${y + r}Z`} fill={fill} stroke={color} strokeWidth={1.5} />;
  }
  return <circle cx={x} cy={y} r={5.5} fill={fill} stroke={color} strokeWidth={1.5} />;
}

export function QualityVramChart({ points }: { points: ChartPoint[] }) {
  const plotted = points.filter((p) => Number.isFinite(p.vram_gb) && Number.isFinite(p.score));

  return (
    <figure className="pl-lab-chart" style={{ margin: 0 }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="claw-eval score versus VRAM footprint, one point per model variant"
        style={{ maxWidth: "100%", height: "auto", fontSize: 12 }}
      >
        {/* y gridlines + labels */}
        {Y_TICKS.map((t) => (
          <g key={`y${t}`}>
            <line x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} stroke="var(--pl-color-border)" strokeWidth={1} />
            <text x={M.left - 10} y={sy(t)} textAnchor="end" dominantBaseline="middle" fill="var(--pl-color-fg-muted)">
              {t.toFixed(2)}
            </text>
          </g>
        ))}
        {/* x ticks + labels */}
        {X_TICKS.map((t) => (
          <g key={`x${t}`}>
            <line x1={sx(t)} x2={sx(t)} y1={M.top} y2={H - M.bottom} stroke="var(--pl-color-border)" strokeWidth={1} strokeDasharray="2 4" />
            <text x={sx(t)} y={H - M.bottom + 18} textAnchor="middle" fill="var(--pl-color-fg-muted)">
              {t}
            </text>
          </g>
        ))}
        {/* axis titles */}
        <text x={M.left} y={H - 8} fill="var(--pl-color-fg-muted)">VRAM (GB) →</text>
        <text x={M.left - 48} y={M.top - 8} fill="var(--pl-color-fg-muted)">claw-eval</text>

        {/* points + labels */}
        {plotted.map((p) => {
          const x = sx(p.vram_gb);
          const y = sy(p.score);
          const labelRight = x < W - M.right - 120;
          return (
            <g key={p.slug}>
              <Glyph tier={p.tier} node={p.node} x={x} y={y} />
              <text
                x={labelRight ? x + 10 : x - 10}
                y={y - 8}
                textAnchor={labelRight ? "start" : "end"}
                fill="var(--pl-color-fg)"
              >
                {p.name} · {p.score.toFixed(2)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption style={{ color: "var(--pl-color-fg-muted)", fontSize: 13, marginTop: "0.5rem" }}>
        Color = node (<span style={{ color: "var(--pl-color-accent)" }}>ava / A6000</span>,{" "}
        <span style={{ color: "var(--pl-color-status-success)" }}>protoLab / Blackwell</span>);
        glyph = ● daily driver · ◆ candidate · △ parked. Higher-left is more quality per gigabyte.
        Read <em>within</em> a node — cross-node scores use different judges and trial counts, so they are directional, not head-to-head.
      </figcaption>
    </figure>
  );
}
