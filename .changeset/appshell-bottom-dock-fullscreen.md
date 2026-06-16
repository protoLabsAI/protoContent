---
"@protolabsai/ui": minor
---

AppShell bottom dock: drag it full-screen. The bottom panel is no longer capped at a viewport fraction — it now resizes against the measured frame, so dragging the handle up first collapses the content row (pushing the side rails up as before), then, past that point, **maximizes**: the content row and the util bar both hide and the panel fills the frame. The handle stays pinned at the top — drag it back down to restore. Maximized state is internal to the AppShell; no new props.
