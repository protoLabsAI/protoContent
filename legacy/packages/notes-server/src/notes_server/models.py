"""Pydantic models mirroring schemas/notes/*.schema.json."""

from __future__ import annotations

import time
import uuid

from pydantic import BaseModel, ConfigDict, Field

_STRICT = ConfigDict(extra="forbid")


def _now_ms() -> int:
    return int(time.time() * 1000)


class TabPermissions(BaseModel):
    model_config = _STRICT

    agent_read: bool = True
    agent_write: bool = True


class TabMetadata(BaseModel):
    model_config = _STRICT

    created_at: int = Field(default_factory=_now_ms)
    updated_at: int = Field(default_factory=_now_ms)
    word_count: int | None = None
    character_count: int | None = None


class NoteTab(BaseModel):
    model_config = _STRICT

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    content: str = ""
    surface: str | None = None
    permissions: TabPermissions = Field(default_factory=TabPermissions)
    metadata: TabMetadata = Field(default_factory=TabMetadata)


class Workspace(BaseModel):
    model_config = _STRICT

    version: int = 1
    workspace_version: int = 0
    active_tab_id: str | None = None
    tab_order: list[str] = Field(default_factory=list)
    tabs: dict[str, NoteTab] = Field(default_factory=dict)

    def touch(self) -> None:
        self.workspace_version += 1

    def add_tab(self, tab: NoteTab) -> None:
        self.tabs[tab.id] = tab
        if tab.id not in self.tab_order:
            self.tab_order.append(tab.id)
        if self.active_tab_id is None:
            self.active_tab_id = tab.id


# --- request / response shapes for routes ---


class CreateTabRequest(BaseModel):
    model_config = _STRICT

    name: str
    content: str = ""
    surface: str | None = None
    permissions: TabPermissions | None = None


class UpdateTabRequest(BaseModel):
    model_config = _STRICT

    name: str | None = None
    content: str | None = None
    surface: str | None = None
    permissions: TabPermissions | None = None


class RewriteRequest(BaseModel):
    model_config = _STRICT

    text: str = Field(min_length=1)
    instruction: str = Field(min_length=1, description="What to do with the text — 'shorten', 'fix grammar', 'rewrite to be more specific', etc.")
    surface: str | None = Field(default=None, description="Voice surface ID. If set, the surface's voice context is prepended to the system prompt.")
    model: str | None = Field(default=None, description="Override the default model. If null, server uses NOTES_REWRITE_MODEL env var.")


class RewriteResponse(BaseModel):
    model_config = _STRICT

    output: str
    model: str
    surface: str | None = None
    draft_id: str = Field(description="Stash key — pass to POST /v1/notes/tabs/{id}/accept-ai-draft to bank this output as a corpus entry once the human finalizes it.")


class AcceptAIDraftRequest(BaseModel):
    model_config = _STRICT

    draft_id: str
    final_content: str = Field(min_length=1, description="The human's final version of the content. Paired with the stashed AI draft to form an ai-draft-human-edited corpus entry.")
    tags: list[str] = Field(default_factory=list)


class AcceptAIDraftResponse(BaseModel):
    model_config = _STRICT

    tab: NoteTab
    corpus_entry_id: str
    corpus_entry_path: str


class CompleteRequest(BaseModel):
    """Ghost-text style autocomplete — returns a short continuation."""

    model_config = _STRICT

    context: str = Field(default="", description="Preceding text to continue from.")
    current_line: str = Field(default="", description="The line currently being typed.")
    surface: str | None = None
    max_tokens: int = Field(default=60, ge=1, le=200)
    model: str | None = None


class CompleteResponse(BaseModel):
    model_config = _STRICT

    output: str
    model: str


class GenerateRequest(BaseModel):
    """Slash-command style generation — 'summarize', 'expand', 'continue writing', etc."""

    model_config = _STRICT

    command: str = Field(min_length=1, description="The action verb — 'summarize', 'expand', 'continue writing', 'fix grammar', etc.")
    context: str = Field(min_length=1, description="What to generate from.")
    selection: str | None = Field(default=None, description="Optional selected text the command operates on (if subset of context).")
    surface: str | None = None
    model: str | None = None


class GenerateResponse(BaseModel):
    model_config = _STRICT

    output: str
    model: str
    surface: str | None = None
    draft_id: str
