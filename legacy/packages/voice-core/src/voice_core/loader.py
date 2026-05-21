"""Load voice specs from disk into Pydantic models.

By default looks for /specs/voice/ at the repo root. Override via
STUDIO_BRAND_SPECS_ROOT env var for tests or alternative deployments.
"""

from __future__ import annotations

import json
import os
from pathlib import Path

from voice_core.models import LexiconEntry, Principle, StyleRule, SurfaceTemplate, VoiceConfig


def repo_root() -> Path:
    """Best-effort: walk up from this file until we find /specs and /schemas.

    Falls back to CWD if not found, which mostly matters for unit tests with
    STUDIO_BRAND_SPECS_ROOT pointing at a fixture dir.
    """
    here = Path(__file__).resolve()
    for parent in [here, *here.parents]:
        if (parent / "specs").is_dir() and (parent / "schemas").is_dir():
            return parent
    return Path.cwd()


def specs_root() -> Path:
    override = os.environ.get("STUDIO_BRAND_SPECS_ROOT")
    if override:
        return Path(override)
    return repo_root() / "specs"


def load_voice_config(root: Path | None = None) -> VoiceConfig:
    """Read everything under specs/voice/ and return a VoiceConfig."""
    base = (root or specs_root()) / "voice"
    if not base.is_dir():
        raise FileNotFoundError(f"specs/voice not found at {base}")

    principles_path = base / "principles.json"
    principles = [Principle.model_validate(p) for p in json.loads(principles_path.read_text())]

    lexicon_path = base / "lexicon.json"
    lexicon = [LexiconEntry.model_validate(e) for e in json.loads(lexicon_path.read_text())]

    surfaces_dir = base / "surfaces"
    surfaces: dict[str, SurfaceTemplate] = {}
    if surfaces_dir.is_dir():
        for path in sorted(surfaces_dir.glob("*.json")):
            surface = SurfaceTemplate.model_validate(json.loads(path.read_text()))
            if surface.id in surfaces:
                raise ValueError(f"duplicate surface id {surface.id!r} in {path}")
            surfaces[surface.id] = surface

    style_path = base / "style.json"
    style = (
        [StyleRule.model_validate(s) for s in json.loads(style_path.read_text())]
        if style_path.exists()
        else []
    )

    return VoiceConfig(principles=principles, lexicon=lexicon, surfaces=surfaces, style=style)
