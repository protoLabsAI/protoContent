"""Load/save the notes workspace JSON file.

Default location: `<repo_root>/corpus/drafts/workspace.json`. Override via
NOTES_WORKSPACE_PATH for tests or alternative deployments.
"""

from __future__ import annotations

import json
import os
from pathlib import Path

from voice_core.loader import repo_root

from notes_server.models import Workspace


def workspace_path() -> Path:
    override = os.environ.get("NOTES_WORKSPACE_PATH")
    if override:
        return Path(override)
    return repo_root() / "corpus" / "drafts" / "workspace.json"


def load_workspace(path: Path | None = None) -> Workspace:
    p = path or workspace_path()
    if not p.exists():
        return Workspace()
    return Workspace.model_validate(json.loads(p.read_text()))


def save_workspace(ws: Workspace, path: Path | None = None) -> Workspace:
    """Increment workspace_version and persist. Returns the saved workspace."""
    ws.touch()
    p = path or workspace_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(ws.model_dump_json(indent=2))
    return ws
