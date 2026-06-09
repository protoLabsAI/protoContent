/**
 * @protolabsai/ui — package internals. NOT part of the public export surface
 * (no `exports` map entry), so these can't be imported from outside the package.
 */

/** Join truthy class parts into a className string. */
export const cx = (...parts: Array<string | false | undefined>) => parts.filter(Boolean).join(" ");

/** Shared status tone — Badge, Callout, StatusDot, Toast, etc. Re-exported
 *  publicly from "@protolabsai/ui/primitives". */
export type Status = "neutral" | "success" | "warning" | "error" | "info";
