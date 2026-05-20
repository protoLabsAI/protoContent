"""Pydantic model for a corpus entry. Mirrors schemas/corpus/entry.schema.json."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Origin = Literal["human-written", "ai-draft", "ai-draft-human-edited", "published"]


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


class CorpusEntry(BaseModel):
    """One unit of voice training data. See schemas/corpus/entry.schema.json."""

    model_config = ConfigDict(extra="forbid")

    id: str = Field(min_length=1)
    created_at: str = Field(default_factory=_now_iso)
    surface: str | None = None
    prompt: str | None = None
    output: str = Field(min_length=1)
    outline: str | None = None
    style: str | None = None
    target_length_tokens: int | None = Field(default=None, ge=1)
    em_dash_allowed: bool | None = None
    origin: Origin
    previous_output: str | None = None
    voice_spec_revision: str | None = None
    model: str | None = None
    notes: str | None = None
    tags: list[str] = Field(default_factory=list)
