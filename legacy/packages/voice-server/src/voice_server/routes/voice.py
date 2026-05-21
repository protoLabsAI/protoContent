"""Voice routes — expose principles, lexicon, surfaces, and the composed context prompt."""

from __future__ import annotations

from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import PlainTextResponse

from voice_core import LexiconEntry, Principle, SurfaceTemplate, VoiceConfig, render_system_prompt

router = APIRouter()


def _cfg(request: Request) -> VoiceConfig:
    return request.app.state.voice_config


@router.get("/principles", response_model=list[Principle])
def list_principles(
    request: Request,
    kind: Annotated[Literal["voice", "north-star"] | None, Query()] = None,
) -> list[Principle]:
    cfg = _cfg(request)
    if kind is None:
        return cfg.principles
    return cfg.principles_by_kind(kind)


@router.get("/lexicon", response_model=list[LexiconEntry])
def list_lexicon(
    request: Request,
    rule: Annotated[Literal["use", "avoid"] | None, Query()] = None,
) -> list[LexiconEntry]:
    cfg = _cfg(request)
    if rule is None:
        return cfg.lexicon
    return cfg.lexicon_by_rule(rule)


@router.get("/surfaces", response_model=list[dict])
def list_surfaces(request: Request) -> list[dict]:
    """Surface index — id + name + channel + role for each registered surface."""
    cfg = _cfg(request)
    return [
        {"id": s.id, "name": s.name, "channel": s.channel, "role": s.role}
        for s in cfg.surfaces.values()
    ]


@router.get("/surfaces/{surface_id}", response_model=SurfaceTemplate)
def get_surface(request: Request, surface_id: str) -> SurfaceTemplate:
    cfg = _cfg(request)
    surface = cfg.surfaces.get(surface_id)
    if surface is None:
        raise HTTPException(status_code=404, detail=f"surface {surface_id!r} not found")
    return surface


@router.get(
    "/context",
    response_class=PlainTextResponse,
    responses={200: {"content": {"text/plain": {}}}},
)
def get_context(
    request: Request,
    surface: Annotated[str | None, Query()] = None,
) -> str:
    """Composed system prompt — what an agent loads to write in the studio voice.

    If `surface` is omitted, the prompt covers universal voice only. With
    `surface=<id>`, the prompt also carries the surface-specific rules and examples.
    """
    cfg = _cfg(request)
    try:
        return render_system_prompt(cfg, surface_id=surface)
    except KeyError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.get("/config", response_model=VoiceConfig)
def get_full_config(request: Request) -> VoiceConfig:
    """Whole voice config in one payload. Useful for offline / cached consumers."""
    return _cfg(request)
