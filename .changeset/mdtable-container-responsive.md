---
"@protolabsai/ui": patch
---

`Markdown`: make tables container-responsive and own the code-block axis.

- **Tables** are now mobile-first and query their **container** (`table-wrapper` gets `container-type: inline-size`), so a table adapts to the width of the *column* it renders in — compact in a narrow chat panel, roomier in a wide doc viewer — rather than the viewport. Font/padding step up at 30rem and 48rem; the inner scroller still keeps wide tables scrolling, never clipped.
- **Code blocks** now set `display: flex; flex-direction: column` themselves. streamdown emits `flex flex-col`, but a consumer's Tailwind build may only generate `flex` — without `flex-col` the block fell back to flex-row (header beside the code, overflowing narrow panels). The DS no longer depends on the consumer generating `flex-col`.

Lets protoAgent drop its interim console-side overrides (protoLabsAI/protoAgent#1616, #1618) once it bumps. Closes #382.
