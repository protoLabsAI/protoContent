"""Spec-driven brand voice for protoLabs.studio.

Loads voice specs from disk, validates them against JSON Schemas, and renders
them into formats consumers can use (system prompts, markdown summaries, etc.).
"""

from voice_core.loader import load_voice_config, repo_root, specs_root
from voice_core.models import LexiconEntry, OffVoiceExample, Principle, SurfaceExamples, SurfaceTemplate, VoiceConfig
from voice_core.renderers.markdown import render_markdown
from voice_core.renderers.system_prompt import render_system_prompt

__all__ = [
    "LexiconEntry",
    "OffVoiceExample",
    "Principle",
    "SurfaceExamples",
    "SurfaceTemplate",
    "VoiceConfig",
    "load_voice_config",
    "render_markdown",
    "render_system_prompt",
    "repo_root",
    "specs_root",
]
