// Type-level test for Chip's discriminated-union props (acceptance r1). This file
// is NOT executed — it is validated by `tsc --noEmit` (the ui tsconfig includes
// `src`). Each `@ts-expect-error` asserts the line below is a *type error*: if a
// combination ever becomes legal, tsc fails with an unused-directive error, so the
// guarantee can't silently rot.
import { Chip } from "../primitives";

// ── Legal usages (must type-check) ─────────────────────────────────────────────
export const legal = (
  <>
    <Chip label="artifact-42" />
    <Chip label="artifact-42" icon={<svg />} meta="v3 · react" />
    <Chip label="Open" onClick={() => {}} />
    <Chip label="Docs" href="/docs" />
    <Chip label="backup" tone="error" status="failed" meta="09:00" />
    <Chip label="handler.ts" mono block note="throws on empty input" />
  </>
);

// ── Illegal usages (must be type errors) ───────────────────────────────────────

// onClick + href together — the element choice would be ambiguous.
export const illegalBothActions = (
  // @ts-expect-error onClick and href are mutually exclusive
  <Chip label="x" onClick={() => {}} href="/y" />
);

// note without block — a note only exists in block mode.
export const illegalOrphanNote = (
  // @ts-expect-error `note` requires `block`
  <Chip label="x" note="orphan note" />
);

// tone without status — a tone must carry a visible status word.
export const illegalToneWithoutStatus = (
  // @ts-expect-error `tone` requires `status`
  <Chip label="x" tone="error" />
);
