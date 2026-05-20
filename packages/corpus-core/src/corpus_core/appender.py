"""Append a corpus entry to a JSONL file, atomically.

Entries are grouped by voice_spec_revision when one is provided — that way
all entries written against the same voice config cluster together, making
it easy to slice the corpus later by "what voice was in force when this
was captured."
"""

from __future__ import annotations

import os
from pathlib import Path

from corpus_core.models import CorpusEntry


def _repo_root() -> Path:
    """Walk up from this file until we find a dir containing both /specs and /schemas."""
    here = Path(__file__).resolve()
    for parent in [here, *here.parents]:
        if (parent / "specs").is_dir() and (parent / "schemas").is_dir():
            return parent
    return Path.cwd()


def default_corpus_dir() -> Path:
    override = os.environ.get("STUDIO_BRAND_CORPUS_DIR")
    if override:
        return Path(override)
    return _repo_root() / "corpus" / "data"


def entries_path_for(voice_spec_revision: str | None, corpus_dir: Path | None = None) -> Path:
    """Return the JSONL path for entries written against the given revision."""
    base = corpus_dir or default_corpus_dir()
    bucket = voice_spec_revision if voice_spec_revision else "unknown"
    return base / bucket / "entries.jsonl"


def append_entry(entry: CorpusEntry, corpus_dir: Path | None = None) -> Path:
    """Append one entry as a single JSON line. Returns the path written to.

    Creates parent dirs if needed. Uses 'a' mode — safe for concurrent appends
    on POSIX up to a line boundary; for high-concurrency producers we'd add
    a real lock, but notes-server is single-process today.
    """
    path = entries_path_for(entry.voice_spec_revision, corpus_dir)
    path.parent.mkdir(parents=True, exist_ok=True)
    line = entry.model_dump_json()
    with path.open("a", encoding="utf-8") as f:
        f.write(line + "\n")
    return path
