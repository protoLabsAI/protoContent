"""Renderer smoke tests — confirm key voice rules survive the round-trip into prompt."""

from __future__ import annotations

from voice_core import load_voice_config, render_system_prompt


def test_renderer_includes_principles():
    cfg = load_voice_config()
    prompt = render_system_prompt(cfg)

    # The system prompt should at minimum carry the tagline and the strongest
    # voice signals — "Show the work", the banned 'AI-powered' lexicon entry,
    # and the 'We're excited to announce' ban.
    assert "We build systems that build themselves" in prompt
    assert "Show the work" in prompt
    assert "AI-powered" in prompt
    assert "We're excited to announce" in prompt
    assert "Oxford comma" in prompt


def test_renderer_surface_specific():
    cfg = load_voice_config()
    base = render_system_prompt(cfg)
    twitter = render_system_prompt(cfg, surface_id="twitter-single")

    # Surface variant must be longer and must reference the surface name.
    assert len(twitter) > len(base)
    assert "Twitter / X" in twitter
    # Surface examples must land in the prompt.
    assert "PilotProtocol" in twitter
