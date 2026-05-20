"""AI endpoints — voice-aware text operations.

Slice 1 ships only `/rewrite`. `/complete` (autocomplete) and `/generate`
(slash-command generation) come in subsequent slices.
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request

from voice_core import render_system_prompt

from notes_server.llm import default_model
from notes_server.models import RewriteRequest, RewriteResponse

router = APIRouter()


_REWRITE_INSTRUCTION_SUFFIX = """

You are now in REWRITE mode. The user will provide existing text plus an
instruction for how to rewrite it. Apply the instruction while keeping the
voice rules above as hard constraints — never violate them to satisfy the
instruction. Return ONLY the rewritten text; no preamble, no explanation,
no quotes around it."""


@router.post("/rewrite", response_model=RewriteResponse)
def rewrite(request: Request, body: RewriteRequest) -> RewriteResponse:
    cfg = request.app.state.voice_config

    try:
        voice_prompt = render_system_prompt(cfg, surface_id=body.surface)
    except KeyError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e

    system = voice_prompt.rstrip() + _REWRITE_INSTRUCTION_SUFFIX
    user = f"Instruction: {body.instruction}\n\nText:\n{body.text}"

    model = body.model or default_model()
    client = request.app.state.llm_client
    output = client.chat_complete(model=model, system=system, user=user)

    return RewriteResponse(output=output, model=model, surface=body.surface)
