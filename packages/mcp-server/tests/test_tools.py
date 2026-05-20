"""Test the underlying tool functions directly.

FastMCP's stdio transport is awkward to drive from a unit test; we just
hit the Python functions and trust the decorator routing.
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from studio_brand_mcp.server import (
    corpus_capture,
    voice_context,
    voice_lexicon,
    voice_principles,
    voice_surfaces,
    voice_validate_surface,
)


# --- voice tools ---


def test_voice_context_universal():
    out = voice_context()
    assert "We build systems that build themselves" in out
    assert "V1. Specific over abstract" in out
    assert "P6. De-center the founder" in out


def test_voice_context_with_surface():
    out = voice_context(surface="twitter-single")
    assert "Twitter / X" in out
    assert "PilotProtocol" in out


def test_voice_context_unknown_surface():
    with pytest.raises(ValueError, match="unknown surface"):
        voice_context(surface="bogus")


def test_voice_surfaces():
    surfaces = voice_surfaces()
    ids = {s["id"] for s in surfaces}
    assert "twitter-single" in ids
    assert "release-notes" in ids
    assert "readme-hero" in ids
    # Each surface has the expected shape.
    for s in surfaces:
        assert {"id", "name", "channel", "role"}.issubset(s.keys())


def test_voice_principles_all():
    ps = voice_principles()
    kinds = {p["kind"] for p in ps}
    assert {"voice", "north-star"} == kinds


def test_voice_principles_filtered():
    voice_only = voice_principles(kind="voice")
    assert all(p["kind"] == "voice" for p in voice_only)
    assert len(voice_only) >= 8


def test_voice_principles_bad_kind():
    with pytest.raises(ValueError):
        voice_principles(kind="bogus")


def test_voice_lexicon_avoid():
    avoid = voice_lexicon(rule="avoid")
    terms = {e["term"] for e in avoid}
    assert "AI-powered" in terms
    assert "supercharge" in terms


def test_voice_lexicon_bad_rule():
    with pytest.raises(ValueError):
        voice_lexicon(rule="bogus")


def test_voice_validate_surface_ok():
    r = voice_validate_surface("twitter-single")
    assert r["valid"] is True
    assert r["surface"]["channel"] == "twitter"


def test_voice_validate_surface_unknown():
    r = voice_validate_surface("nope")
    assert r["valid"] is False
    assert "twitter-single" in r["known_surfaces"]


# --- corpus capture ---


def test_corpus_capture_minimal(tmp_path: Path, monkeypatch):
    monkeypatch.setenv("STUDIO_BRAND_CORPUS_DIR", str(tmp_path))
    result = corpus_capture(output="protoMaker 0.7 ships.", origin="human-written")
    assert result["entry_id"].startswith("corpus-")
    path = Path(result["path"])
    assert path.exists()

    # The file contains exactly one JSON line.
    lines = path.read_text().splitlines()
    assert len(lines) == 1
    entry = json.loads(lines[0])
    assert entry["origin"] == "human-written"
    assert entry["output"] == "protoMaker 0.7 ships."
    assert entry["style"] == "protoLabs.studio"  # default applied


def test_corpus_capture_preference_pair(tmp_path: Path, monkeypatch):
    monkeypatch.setenv("STUDIO_BRAND_CORPUS_DIR", str(tmp_path))
    result = corpus_capture(
        output="protoMaker 0.7 ships. 14m → 9m median.",
        origin="ai-draft-human-edited",
        previous_output="🚀 We're SO excited!",
        surface="twitter-single",
        model="claude-sonnet-4-6",
        tags=["release-note"],
    )
    path = Path(result["path"])
    entry = json.loads(path.read_text().strip())
    assert entry["origin"] == "ai-draft-human-edited"
    assert entry["previous_output"] == "🚀 We're SO excited!"
    assert "release-note" in entry["tags"]


def test_corpus_capture_pair_requires_previous_output(tmp_path: Path, monkeypatch):
    monkeypatch.setenv("STUDIO_BRAND_CORPUS_DIR", str(tmp_path))
    with pytest.raises(ValueError, match="previous_output"):
        corpus_capture(output="x", origin="ai-draft-human-edited")


def test_corpus_capture_bad_origin(tmp_path: Path, monkeypatch):
    monkeypatch.setenv("STUDIO_BRAND_CORPUS_DIR", str(tmp_path))
    with pytest.raises(ValueError, match="origin must be"):
        corpus_capture(output="x", origin="bogus")
