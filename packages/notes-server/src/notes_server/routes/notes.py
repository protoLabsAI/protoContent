"""Workspace + tab CRUD routes, plus the accept-ai-draft capture endpoint."""

from __future__ import annotations

import uuid

from corpus_core import CorpusEntry, append_entry
from fastapi import APIRouter, HTTPException, Request

from notes_server.capture import voice_spec_revision
from notes_server.models import (
    AcceptAIDraftRequest,
    AcceptAIDraftResponse,
    CreateTabRequest,
    NoteTab,
    UpdateTabRequest,
    Workspace,
)
from notes_server.storage import load_workspace, save_workspace
from voice_core.loader import repo_root

router = APIRouter()


def _ws(request: Request) -> Workspace:
    """Always reload from disk so concurrent edits via filesystem stay coherent.

    For higher throughput we'd cache in app.state; this is the simplest
    correct behavior for now.
    """
    path = request.app.state.workspace_path
    return load_workspace(path)


def _save(request: Request, ws: Workspace) -> Workspace:
    return save_workspace(ws, request.app.state.workspace_path)


@router.get("/workspace", response_model=Workspace)
def get_workspace(request: Request) -> Workspace:
    return _ws(request)


@router.post("/workspace", response_model=Workspace)
def replace_workspace(request: Request, ws: Workspace) -> Workspace:
    """Replace the whole workspace. Bumps workspace_version on save."""
    return _save(request, ws)


@router.post("/tabs", response_model=NoteTab, status_code=201)
def create_tab(request: Request, body: CreateTabRequest) -> NoteTab:
    ws = _ws(request)
    tab = NoteTab(
        name=body.name,
        content=body.content,
        surface=body.surface,
        permissions=body.permissions or NoteTab.model_fields["permissions"].default_factory(),
    )
    ws.add_tab(tab)
    _save(request, ws)
    return tab


@router.get("/tabs/{tab_id}", response_model=NoteTab)
def get_tab(request: Request, tab_id: str) -> NoteTab:
    ws = _ws(request)
    tab = ws.tabs.get(tab_id)
    if tab is None:
        raise HTTPException(status_code=404, detail=f"tab {tab_id!r} not found")
    if not tab.permissions.agent_read:
        raise HTTPException(status_code=403, detail=f"tab {tab_id!r} is not agent-readable")
    return tab


@router.patch("/tabs/{tab_id}", response_model=NoteTab)
def update_tab(request: Request, tab_id: str, body: UpdateTabRequest) -> NoteTab:
    ws = _ws(request)
    tab = ws.tabs.get(tab_id)
    if tab is None:
        raise HTTPException(status_code=404, detail=f"tab {tab_id!r} not found")
    if body.name is not None:
        tab.name = body.name
    if body.content is not None:
        tab.content = body.content
        tab.metadata.character_count = len(body.content)
        tab.metadata.word_count = len(body.content.split())
    if body.surface is not None:
        tab.surface = body.surface or None
    if body.permissions is not None:
        tab.permissions = body.permissions
    from notes_server.models import _now_ms

    tab.metadata.updated_at = _now_ms()
    _save(request, ws)
    return tab


@router.delete("/tabs/{tab_id}", status_code=204)
def delete_tab(request: Request, tab_id: str) -> None:
    ws = _ws(request)
    if tab_id not in ws.tabs:
        raise HTTPException(status_code=404, detail=f"tab {tab_id!r} not found")
    del ws.tabs[tab_id]
    ws.tab_order = [t for t in ws.tab_order if t != tab_id]
    if ws.active_tab_id == tab_id:
        ws.active_tab_id = ws.tab_order[0] if ws.tab_order else None
    _save(request, ws)


@router.post("/tabs/{tab_id}/accept-ai-draft", response_model=AcceptAIDraftResponse)
def accept_ai_draft(request: Request, tab_id: str, body: AcceptAIDraftRequest) -> AcceptAIDraftResponse:
    """Pair a stashed AI draft with the human's final content; write a corpus entry.

    Flow:
      1. /v1/ai/rewrite produced an AI output + draft_id; client stashed both.
      2. The human edited the AI output (or accepted it verbatim).
      3. Client posts here with final_content + draft_id.
      4. We write the (previous_output=AI, output=human-final) pair to the
         corpus as origin=ai-draft-human-edited.
    """
    pending = request.app.state.pending_drafts.pop(body.draft_id)
    if pending is None:
        raise HTTPException(
            status_code=404,
            detail=f"draft {body.draft_id!r} not found (already accepted, expired with server restart, or never existed)",
        )

    ws = _ws(request)
    tab = ws.tabs.get(tab_id)
    if tab is None:
        # Don't drop the pending draft just because the tab is gone — put it back
        # so the client can retry with a valid tab_id.
        request.app.state.pending_drafts.stash(pending)
        raise HTTPException(status_code=404, detail=f"tab {tab_id!r} not found")

    # Update the tab content with the human's final version.
    tab.content = body.final_content
    tab.metadata.character_count = len(body.final_content)
    tab.metadata.word_count = len(body.final_content.split())
    from notes_server.models import _now_ms

    tab.metadata.updated_at = _now_ms()
    _save(request, ws)

    # Write the corpus entry.
    entry = CorpusEntry(
        id=f"corpus-{uuid.uuid4()}",
        surface=pending.surface,
        prompt=pending.instruction,
        output=body.final_content,
        origin="ai-draft-human-edited",
        previous_output=pending.ai_output,
        voice_spec_revision=voice_spec_revision(repo_root()),
        model=pending.model,
        tags=body.tags or (["ai-draft-human-edited"] + ([pending.surface] if pending.surface else [])),
    )
    path = append_entry(entry)

    return AcceptAIDraftResponse(
        tab=tab,
        corpus_entry_id=entry.id,
        corpus_entry_path=str(path),
    )
