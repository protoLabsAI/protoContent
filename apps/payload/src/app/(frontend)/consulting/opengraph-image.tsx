import { brandCard } from "../_lib/og-card";

// Bespoke card for /consulting — the money page gets its own preview.
export const runtime = "edge";
export const alt = "protoLabs.studio — We install the patterns. You ship the work.";
export { size, contentType } from "../_lib/og-card";

export default function Image() {
  return brandCard({
    tag: "consulting",
    title: "We install the patterns. You ship the work.",
    subtitle: "Pattern transfer, not retainer work.",
  });
}
