"""AI endpoints — voice-aware text operations.

Three endpoints:

- `/rewrite` — given existing text + an instruction, return on-voice rewrite.
  Returns `draft_id` for corpus capture via accept-ai-draft.
- `/generate` — slash-command style ("summarize", "expand", "continue writing").
  Returns `draft_id` for corpus capture.
- `/complete` — ghost-text autocomplete. Short continuation, no draft tracking
  (per-keystroke pairing is too noisy to be useful training signal).
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request

from voice_core import render_system_prompt

from notes_server.capture import PendingDraft, new_draft_id
from notes_server.llm import default_model, fast_model
from notes_server.models import (
    CompleteRequest,
    CompleteResponse,
    GenerateRequest,
    GenerateResponse,
    RewriteRequest,
    RewriteResponse,
)

router = APIRouter()


_REWRITE_INSTRUCTION_SUFFIX = """

You are now in REWRITE mode. The user will provide existing text plus an
instruction for how to rewrite it. Apply the instruction while keeping the
voice rules above as hard constraints — never violate them to satisfy the
instruction. Return ONLY the rewritten text; no preamble, no explanation,
no quotes around it."""


_GENERATE_INSTRUCTION_SUFFIX = """

You are now in GENERATE mode. The user will provide a command verb plus
context (and optionally a selection). Produce the requested output while
keeping the voice rules above as hard constraints. Return ONLY the generated
text; no preamble, no explanation, no quotes around it."""


_COMPLETE_SYSTEM = """You are an inline text autocomplete engine for protoLabs.studio
content. Match the tone, vocabulary, and rhythm of the preceding text. Continue
the user's current line by 5-15 words. Hard rules:

- Output ONLY the continuation; no preamble, no formatting, no markdown.
- Never repeat text already written.
- Never start with hype openers ("Excited to", "Thrilled to", "We're SO").
- Never use: "AI-powered", "supercharge", "unlock", "revolutionary", "next-gen",
  "cutting-edge", "10x", "transforming", "just", "simply", "easily".
- If the context is ambiguous, output nothing.
"""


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

    draft_id = new_draft_id()
    request.app.state.pending_drafts.stash(
        PendingDraft(
            draft_id=draft_id,
            surface=body.surface,
            model=model,
            instruction=body.instruction,
            original_text=body.text,
            ai_output=output,
        )
    )

    return RewriteResponse(output=output, model=model, surface=body.surface, draft_id=draft_id)


@router.post("/generate", response_model=GenerateResponse)
def generate(request: Request, body: GenerateRequest) -> GenerateResponse:
    cfg = request.app.state.voice_config

    try:
        voice_prompt = render_system_prompt(cfg, surface_id=body.surface)
    except KeyError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e

    system = voice_prompt.rstrip() + _GENERATE_INSTRUCTION_SUFFIX

    user_parts = [f"Command: {body.command}", "", f"Context:\n{body.context}"]
    if body.selection:
        user_parts.extend(["", f"Selection:\n{body.selection}"])
    user = "\n".join(user_parts)

    model = body.model or default_model()
    client = request.app.state.llm_client
    output = client.chat_complete(model=model, system=system, user=user)

    draft_id = new_draft_id()
    request.app.state.pending_drafts.stash(
        PendingDraft(
            draft_id=draft_id,
            surface=body.surface,
            model=model,
            instruction=body.command,
            original_text=body.context,
            ai_output=output,
        )
    )

    return GenerateResponse(output=output, model=model, surface=body.surface, draft_id=draft_id)


@router.post("/complete", response_model=CompleteResponse)
def complete(request: Request, body: CompleteRequest) -> CompleteResponse:
    """Ghost-text autocomplete. Latency-sensitive; uses fast_model + lean system prompt.

    No surface-specific voice context — the existing text establishes the voice
    pattern the model should match, and the lean banned-word list catches the
    most common protocol violations without paying for full V1-V9 in tokens.
    Per-completion drafts are not stashed (too noisy for corpus capture).
    """
    if not body.context and not body.current_line:
        raise HTTPException(status_code=400, detail="provide context or current_line (or both)")

    # Validate surface eagerly so callers get clean 404 even though we don't
    # use it for the system prompt today. Keeps the API consistent.
    if body.surface is not None and body.surface not in request.app.state.voice_config.surfaces:
        raise HTTPException(status_code=404, detail=f"unknown surface {body.surface!r}")

    user_parts: list[str] = []
    if body.context:
        # Cap to last ~2000 chars to keep latency low.
        user_parts.append(f"Preceding text:\n{body.context[-2000:]}")
    user_parts.append(f"Current line:\n{body.current_line}")
    user_parts.append("Continue naturally:")
    user = "\n\n".join(user_parts)

    model = body.model or fast_model()
    client = request.app.state.llm_client
    output = client.chat_complete(
        model=model,
        system=_COMPLETE_SYSTEM,
        user=user,
        max_tokens=body.max_tokens,
        temperature=0.3,
    )

    return CompleteResponse(output=output.strip(), model=model)
