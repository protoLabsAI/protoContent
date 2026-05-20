"""Renderers convert a VoiceConfig into a downstream format.

- `system_prompt` — composes voice into a system prompt for an LLM agent (imperative).
- `markdown`     — composes voice into a human-readable document (documentary).

Both consume the same VoiceConfig; they differ in audience and tone.
"""

from voice_core.renderers.markdown import render_markdown
from voice_core.renderers.system_prompt import render_system_prompt

__all__ = ["render_markdown", "render_system_prompt"]
