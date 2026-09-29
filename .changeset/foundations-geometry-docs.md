---
"@protolabsai/ui": patch
---

ui/Foundations story + design docs: document the radius scale (`--pl-radius`, `--pl-radius-md`/`-lg`/`-xl`/`-pill`) and spacing half-steps (`--pl-space-0_5`/`-1_5`/`-2_5`) in `docs/reference/visual-identity.md` and `docs/reference/foundation.md`, and render the full 11-step spacing ladder plus a radius swatch per token in the Foundations/Geometry Storybook story (xl marked large-overlays-only). Docs + Storybook story only — no component API, styles, or token output change; the `@protolabsai/ui` bump reflects the changed committed story file, matching the precedent set by the Button raw-`<button>` docs changeset.
