"""MCP server — exposes voice + corpus as tools over stdio.

Tools (all in-process; no servers required):

- `voice_context(surface?)`   — composed system prompt for an LLM
- `voice_surfaces()`           — list of available surfaces (id/name/channel/role)
- `voice_principles(kind?)`    — V1-V9 voice + P1-P7 north-star principles
- `voice_lexicon(rule?)`       — use/avoid lexical rules
- `voice_validate_surface(id)` — confirm a surface ID is registered
- `corpus_capture(...)`        — bank a training-data entry to JSONL

AI ops (rewrite/generate/complete) are intentionally NOT MCP tools —
agents should fetch `voice_context` and call the LLM directly. notes-server
HTTP API handles the higher-level drafting + capture-pairing flow.
"""

from __future__ import annotations

import subprocess
from pathlib import Path
from typing import Any

from mcp.server.fastmcp import FastMCP

from corpus_core import CorpusEntry, append_entry
from voice_core import load_voice_config, render_system_prompt
from voice_core.loader import repo_root

mcp = FastMCP("studio-brand")


def _cfg():
    """Load voice config fresh on every call.

    Costs a few ms of file I/O but means spec edits are picked up
    immediately without restarting the MCP server. Re-evaluate if it
    becomes a hotspot.
    """
    return load_voice_config()


def _voice_spec_revision() -> str | None:
    try:
        result = subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=repo_root(),
            capture_output=True,
            text=True,
            check=True,
            timeout=2,
        )
        return result.stdout.strip() or None
    except (subprocess.SubprocessError, OSError, FileNotFoundError):
        return None


# --------------------------------------------------------------------- voice


@mcp.tool()
def voice_context(surface: str | None = None) -> str:
    """Composed system prompt for an LLM drafting protoLabs.studio content.

    Always call this BEFORE generating any on-brand content. Pass it as the
    system prompt to your LLM call. With a surface, includes surface-specific
    rules and examples; without, returns universal voice only.

    Args:
        surface: Surface ID (e.g. 'twitter-single', 'release-notes'). Optional.
                 See voice_surfaces() for the registered list.

    Returns:
        Multi-section markdown system prompt — tagline, V1-V9 voice principles,
        P1-P7 north-star principles, lexicon (use/avoid), style rules, surface specifics.
    """
    cfg = _cfg()
    if surface is not None and surface not in cfg.surfaces:
        raise ValueError(f"unknown surface {surface!r}; known: {sorted(cfg.surfaces)}")
    return render_system_prompt(cfg, surface_id=surface)


@mcp.tool()
def voice_surfaces() -> list[dict[str, str]]:
    """List all registered voice surfaces.

    Each surface is a content type (Twitter post, blog opening, release notes,
    etc.) with its own rules and examples. Use this to discover what surface
    IDs are available before calling voice_context.

    Returns:
        List of {id, name, channel, role} dicts.
    """
    cfg = _cfg()
    return [
        {"id": s.id, "name": s.name, "channel": s.channel, "role": s.role}
        for s in cfg.surfaces.values()
    ]


@mcp.tool()
def voice_principles(kind: str | None = None) -> list[dict[str, str]]:
    """List voice or north-star principles.

    Args:
        kind: 'voice' for V1-V9 voice principles, 'north-star' for P1-P7
              non-negotiables. Omit for both.

    Returns:
        List of {id, slug, title, body, kind} dicts.
    """
    cfg = _cfg()
    if kind is not None and kind not in {"voice", "north-star"}:
        raise ValueError(f"kind must be 'voice' or 'north-star', got {kind!r}")
    principles = cfg.principles if kind is None else cfg.principles_by_kind(kind)
    return [p.model_dump(exclude_none=True) for p in principles]


@mcp.tool()
def voice_lexicon(rule: str | None = None) -> list[dict[str, Any]]:
    """List the use/avoid lexicon.

    Args:
        rule: 'use' for preferred terms, 'avoid' for banned terms. Omit for both.

    Returns:
        List of {rule, term, replacement?, rationale?, category?} dicts.
    """
    cfg = _cfg()
    if rule is not None and rule not in {"use", "avoid"}:
        raise ValueError(f"rule must be 'use' or 'avoid', got {rule!r}")
    entries = cfg.lexicon if rule is None else cfg.lexicon_by_rule(rule)
    return [e.model_dump(exclude_none=True) for e in entries]


@mcp.tool()
def voice_validate_surface(surface: str) -> dict[str, Any]:
    """Confirm a surface ID is registered. Useful before drafting.

    Returns:
        {valid: bool, surface?: {id, name, channel, role}}.
    """
    cfg = _cfg()
    s = cfg.surfaces.get(surface)
    if s is None:
        return {"valid": False, "known_surfaces": sorted(cfg.surfaces)}
    return {
        "valid": True,
        "surface": {"id": s.id, "name": s.name, "channel": s.channel, "role": s.role},
    }


# --------------------------------------------------------------------- corpus


@mcp.tool()
def corpus_capture(
    output: str,
    origin: str,
    *,
    prompt: str | None = None,
    surface: str | None = None,
    previous_output: str | None = None,
    model: str | None = None,
    outline: str | None = None,
    style: str | None = None,
    target_length_tokens: int | None = None,
    em_dash_allowed: bool | None = None,
    notes: str | None = None,
    tags: list[str] | None = None,
) -> dict[str, str]:
    """Bank a piece of on-brand content as a corpus training-data entry.

    Use whenever you produce content that's on-voice — human-written, AI-drafted,
    or (most valuable) AI-drafted-then-human-edited as a preference pair.

    Args:
        output: The final text. Required.
        origin: One of 'human-written', 'ai-draft', 'ai-draft-human-edited',
                'published'. Required.
        prompt: What was asked. Optional but strongly encouraged.
        surface: Surface ID this content is for. Optional.
        previous_output: For origin='ai-draft-human-edited' — the AI draft this
                         was edited from. Forms a preference pair.
        model: Model id that produced ai-* drafts (e.g. 'claude-sonnet-4-6').
        outline: Structured outline of the output. Optional.
        style: Style label. Defaults to 'protoLabs.studio'.
        target_length_tokens: Approximate target length.
        em_dash_allowed: Did this output use em-dashes intentionally?
        notes: Free-form notes about why this was captured.
        tags: Free-form labels for slicing the corpus later.

    Returns:
        {entry_id, path}.
    """
    valid_origins = {"human-written", "ai-draft", "ai-draft-human-edited", "published"}
    if origin not in valid_origins:
        raise ValueError(f"origin must be one of {sorted(valid_origins)}, got {origin!r}")

    # If they're claiming a preference pair, make sure they brought both halves.
    if origin == "ai-draft-human-edited" and not previous_output:
        raise ValueError(
            "origin='ai-draft-human-edited' requires previous_output (the AI draft "
            "that this was edited from)"
        )

    import uuid

    entry = CorpusEntry(
        id=f"corpus-{uuid.uuid4()}",
        surface=surface,
        prompt=prompt,
        output=output,
        outline=outline,
        style=style or "protoLabs.studio",
        target_length_tokens=target_length_tokens,
        em_dash_allowed=em_dash_allowed,
        origin=origin,  # type: ignore[arg-type]
        previous_output=previous_output,
        voice_spec_revision=_voice_spec_revision(),
        model=model,
        notes=notes,
        tags=tags or [],
    )
    path = append_entry(entry)
    return {"entry_id": entry.id, "path": str(path)}


# --------------------------------------------------------------------- entry


def main() -> None:
    """Console-script entry — runs the MCP server over stdio."""
    mcp.run()


if __name__ == "__main__":
    main()
