import { brandCard } from "../_lib/og-card";

// Bespoke card for the /learn index. Individual guides override with their own.
export const runtime = "edge";
export const alt = "protoLabs.studio — Learn";
export { size, contentType } from "../_lib/og-card";

export default function Image() {
  return brandCard({
    tag: "learn",
    title: "Build it yourself",
    subtitle: "Hands-on guides for the patterns we run.",
  });
}
