"""Load the real specs and verify shape."""

from __future__ import annotations

from voice_core import load_voice_config


def test_loads_real_specs():
    cfg = load_voice_config()

    # Principles split into voice and north-star.
    assert len(cfg.principles) >= 8
    voice = cfg.principles_by_kind("voice")
    north_star = cfg.principles_by_kind("north-star")
    assert len(voice) >= 8
    assert len(north_star) >= 6

    # Every principle has a unique id.
    ids = [p.id for p in cfg.principles]
    assert len(ids) == len(set(ids))

    # Style rules loaded — mechanics and pattern-bans.
    assert len(cfg.style) >= 5
    assert {s.kind for s in cfg.style} == {"mechanics", "pattern-ban"}

    # Lexicon has both rules.
    assert any(e.rule == "use" for e in cfg.lexicon)
    assert any(e.rule == "avoid" for e in cfg.lexicon)

    # At least one surface registered.
    assert "twitter-single" in cfg.surfaces
    twitter = cfg.surfaces["twitter-single"]
    assert twitter.channel == "twitter"
    assert twitter.examples is not None
    assert twitter.examples.on_voice
    assert twitter.examples.off_voice


def test_unknown_surface_raises():
    from voice_core.renderers.system_prompt import render_system_prompt

    cfg = load_voice_config()
    try:
        render_system_prompt(cfg, surface_id="nonexistent-surface")
    except KeyError as e:
        assert "nonexistent-surface" in str(e)
    else:
        raise AssertionError("expected KeyError for unknown surface")
