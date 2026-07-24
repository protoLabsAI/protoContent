---
"@protolabsai/ui": minor
---

ThemePanel: import a generated palette (`{mode, overrides}` JSON) with a pre-apply preview. An operator can paste an agent-generated palette blob, click Preview to see a swatch per color override plus the four WCAG contrast badges computed over the incoming palette (incoming overrides layered on the incoming mode's base, not the live document), then explicitly Apply — which commits through the same setProperty + persistence path as a preset. Parsing never throws and surfaces a legible, associated (`aria-describedby`) and announced (`role="alert"`) inline error for malformed JSON, a wrong `mode`, a non-`--pl-` key, or a non-string value. Contrast badges remain advisory and never block Apply.
