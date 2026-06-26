import { brandCard } from "../_lib/og-card";

// Bespoke card for the /blog index. Individual posts override this with their
// own per-post card (blog/[slug]/opengraph-image.tsx).
export const runtime = "edge";
export const alt = "protoLabs.studio — Breakdowns";
export { size, contentType } from "../_lib/og-card";

export default function Image() {
  return brandCard({
    tag: "breakdowns",
    title: "Breakdowns",
    subtitle: "What we built, what broke, what we changed.",
  });
}
