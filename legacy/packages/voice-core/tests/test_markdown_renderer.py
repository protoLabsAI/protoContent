"""Smoke tests for the markdown renderer."""

from __future__ import annotations

import pytest

from voice_core import load_voice_config, render_markdown


def test_markdown_includes_principles_and_lexicon():
    cfg = load_voice_config()
    md = render_markdown(cfg)

    # Tagline & key sections present.
    assert "We build systems that build themselves" in md
    assert "## Voice principles" in md
    assert "## North-star principles" in md
    assert "## Lexicon — avoid" in md
    assert "## Lexicon — use" in md

    # Specific principle and lexicon entries land.
    assert "V1. Specific over abstract" in md
    assert "P6. De-center the founder" in md
    assert "AI-powered" in md
    assert "supercharge" in md
    assert "Oxford comma" in md


def test_markdown_surface_specific():
    cfg = load_voice_config()
    base = render_markdown(cfg)
    twitter = render_markdown(cfg, surface_id="twitter-single")

    assert "## Surface — Twitter / X — single post" in twitter
    assert "PilotProtocol" in twitter
    # Off-voice section lands with a diagnosis.
    assert "Why it fails" in twitter
    # Base render lists *all* surfaces at the top level.
    assert "## Surfaces" in base
    assert "Twitter / X — single post" in base


def test_markdown_unknown_surface_raises():
    cfg = load_voice_config()
    with pytest.raises(KeyError):
        render_markdown(cfg, surface_id="nope")
