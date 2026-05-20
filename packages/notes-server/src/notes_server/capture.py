"""Pending-draft stash + corpus-write logic for the AI capture flow.

Producer side: when the human accepts/edits an AI draft, we pair the
original AI output with the human's final content and write one
corpus entry of origin=ai-draft-human-edited.

State is in-memory and ephemeral — server restart drops pending drafts.
Acceptable because:
- Drafts are accepted shortly after generation in typical use.
- The state is opt-in capture; missing entries are missing signal, not
  data corruption.
- Persistent stash would require a small DB; revisit if a real UI
  starts generating volume.
"""

from __future__ import annotations

import subprocess
import uuid
from dataclasses import dataclass
from pathlib import Path
from threading import Lock
from typing import Final


@dataclass(slots=True)
class PendingDraft:
    """An AI-generated draft awaiting accept-or-discard."""

    draft_id: str
    surface: str | None
    model: str
    instruction: str | None
    original_text: str | None
    ai_output: str


class PendingDraftStash:
    """In-memory map of draft_id → PendingDraft, with naive thread-safety."""

    def __init__(self) -> None:
        self._drafts: dict[str, PendingDraft] = {}
        self._lock = Lock()

    def stash(self, draft: PendingDraft) -> None:
        with self._lock:
            self._drafts[draft.draft_id] = draft

    def pop(self, draft_id: str) -> PendingDraft | None:
        with self._lock:
            return self._drafts.pop(draft_id, None)

    def peek(self, draft_id: str) -> PendingDraft | None:
        with self._lock:
            return self._drafts.get(draft_id)

    def __len__(self) -> int:
        return len(self._drafts)


def new_draft_id() -> str:
    return f"draft-{uuid.uuid4()}"


_REVISION_CACHE: Final[dict[str, str | None]] = {}


def voice_spec_revision(repo_root: Path) -> str | None:
    """Best-effort `git rev-parse --short HEAD` on the repo. Cached per-root."""
    key = str(repo_root)
    if key in _REVISION_CACHE:
        return _REVISION_CACHE[key]
    try:
        result = subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=repo_root,
            capture_output=True,
            text=True,
            check=True,
            timeout=2,
        )
        rev = result.stdout.strip() or None
    except (subprocess.SubprocessError, OSError, FileNotFoundError):
        rev = None
    _REVISION_CACHE[key] = rev
    return rev
