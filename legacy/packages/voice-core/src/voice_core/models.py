"""Pydantic models that mirror the JSON Schemas in /schemas/voice/.

When a schema changes, update the corresponding model here in the same commit.
The schemas are the language-agnostic contract; these are the Python view of it.
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

_STRICT = ConfigDict(extra="forbid")


class Principle(BaseModel):
    """One voice or north-star principle. Mirrors schemas/voice/principle.schema.json."""

    model_config = _STRICT

    id: str = Field(pattern=r"^[VP][0-9]+$")
    slug: str = Field(pattern=r"^[a-z0-9][a-z0-9-]{0,62}[a-z0-9]$")
    title: str = Field(min_length=1, max_length=80)
    body: str = Field(min_length=1)
    kind: Literal["voice", "north-star"] = "voice"
    applies_to: list[str] = Field(default_factory=list)
    status: Literal["draft", "stable", "locked"] | None = None


class LexiconEntry(BaseModel):
    """One use/avoid lexical rule. Mirrors schemas/voice/lexicon-entry.schema.json."""

    model_config = _STRICT

    rule: Literal["use", "avoid"]
    term: str = Field(min_length=1)
    replacement: str | None = None
    rationale: str | None = None
    category: str | None = None
    status: Literal["draft", "stable", "locked"] | None = None


class OffVoiceExample(BaseModel):
    model_config = _STRICT

    text: str
    diagnosis: str


class SurfaceExamples(BaseModel):
    model_config = _STRICT

    on_voice: list[str] = Field(default_factory=list)
    off_voice: list[OffVoiceExample] = Field(default_factory=list)


class SurfaceTemplate(BaseModel):
    """Per-surface drafting template. Mirrors schemas/voice/surface-template.schema.json."""

    model_config = _STRICT

    id: str = Field(pattern=r"^[a-z0-9][a-z0-9-]{0,62}[a-z0-9]$")
    name: str
    channel: str
    role: str
    tone_register: str | None = None
    length: str | None = None
    status: Literal["draft", "stable", "locked"] | None = None
    rules: list[str] = Field(default_factory=list)
    skeleton: str | None = None
    examples: SurfaceExamples | None = None


class StyleRule(BaseModel):
    """One mechanical style rule or pattern-ban. Mirrors schemas/voice/style-rule.schema.json."""

    model_config = _STRICT

    id: str = Field(pattern=r"^[a-z0-9][a-z0-9-]{0,62}[a-z0-9]$")
    title: str = Field(min_length=1, max_length=80)
    kind: Literal["mechanics", "pattern-ban"]
    rule: str = Field(min_length=1)
    example: str | None = None
    status: Literal["draft", "stable", "locked"] | None = None


class VoiceConfig(BaseModel):
    """Composite of everything voice-core loads from disk.

    Not a schema artifact — purely an in-memory aggregate the loader assembles
    from the individual spec files.
    """

    model_config = _STRICT

    principles: list[Principle]
    lexicon: list[LexiconEntry]
    surfaces: dict[str, SurfaceTemplate]
    style: list[StyleRule] = Field(default_factory=list)

    def principles_by_kind(self, kind: Literal["voice", "north-star"]) -> list[Principle]:
        return [p for p in self.principles if p.kind == kind]

    def lexicon_by_rule(self, rule: Literal["use", "avoid"]) -> list[LexiconEntry]:
        return [e for e in self.lexicon if e.rule == rule]

    def style_by_kind(self, kind: Literal["mechanics", "pattern-ban"]) -> list[StyleRule]:
        return [s for s in self.style if s.kind == kind]
