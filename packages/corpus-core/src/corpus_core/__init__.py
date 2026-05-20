"""Voice training-data corpus.

A tiny package — Pydantic model mirroring schemas/corpus/entry.schema.json
plus a JSONL appender. Any tool that produces on-brand content should be
able to bank an entry via this lib.
"""

from corpus_core.appender import append_entry, default_corpus_dir, entries_path_for
from corpus_core.models import CorpusEntry, Origin

__all__ = [
    "CorpusEntry",
    "Origin",
    "append_entry",
    "default_corpus_dir",
    "entries_path_for",
]
