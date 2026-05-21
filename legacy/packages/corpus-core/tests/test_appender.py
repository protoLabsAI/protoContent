"""Smoke tests for corpus-core."""

from __future__ import annotations

import json
from pathlib import Path

from corpus_core import CorpusEntry, append_entry, entries_path_for


def test_round_trip(tmp_path: Path):
    entry = CorpusEntry(
        id="t1",
        output="protoMaker 0.7 ships.",
        origin="ai-draft-human-edited",
        previous_output="🚀 We're SO excited!",
        surface="twitter-single",
        voice_spec_revision="abc1234",
        model="claude-sonnet-4-6",
        tags=["release-note", "preference-pair"],
    )
    path = append_entry(entry, corpus_dir=tmp_path)

    # Path grouped by voice_spec_revision.
    assert path == tmp_path / "abc1234" / "entries.jsonl"
    assert path.exists()

    # One line of JSON containing the entry.
    lines = path.read_text().splitlines()
    assert len(lines) == 1
    data = json.loads(lines[0])
    assert data["id"] == "t1"
    assert data["origin"] == "ai-draft-human-edited"
    assert data["previous_output"] == "🚀 We're SO excited!"
    assert data["voice_spec_revision"] == "abc1234"


def test_append_multiple_entries_same_bucket(tmp_path: Path):
    e1 = CorpusEntry(id="a", output="one", origin="human-written", voice_spec_revision="rev")
    e2 = CorpusEntry(id="b", output="two", origin="human-written", voice_spec_revision="rev")
    append_entry(e1, corpus_dir=tmp_path)
    append_entry(e2, corpus_dir=tmp_path)

    path = entries_path_for("rev", corpus_dir=tmp_path)
    lines = path.read_text().splitlines()
    assert len(lines) == 2
    ids = [json.loads(line)["id"] for line in lines]
    assert ids == ["a", "b"]


def test_unknown_revision_bucket(tmp_path: Path):
    entry = CorpusEntry(id="t", output="x", origin="human-written")
    path = append_entry(entry, corpus_dir=tmp_path)
    assert path.parent.name == "unknown"
