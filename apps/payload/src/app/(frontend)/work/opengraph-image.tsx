import { brandCard } from "../_lib/og-card";

// Bespoke card for /work — falls through to the studio card only if removed.
export const runtime = "edge";
export const alt = "protoLabs.studio — The tools, and what we build with them.";
export { size, contentType } from "../_lib/og-card";

export default function Image() {
  return brandCard({
    tag: "work",
    title: "The tools, and what we build with them.",
    subtitle: "Patterns to study and steal — open and forkable.",
  });
}
