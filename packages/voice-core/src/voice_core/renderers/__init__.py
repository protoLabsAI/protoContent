"""Renderers convert a VoiceConfig into a downstream format.

system_prompt — composes voice into a system prompt for an LLM agent.

Future renderers will live alongside this one — markdown, JSON for clients,
CLAUDE.md-style, etc.
"""

from voice_core.renderers.system_prompt import render_system_prompt

__all__ = ["render_system_prompt"]
