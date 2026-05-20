"""Render a VoiceConfig as a human-readable markdown document.

This is the companion to `system_prompt` — same data, different audience.
`system_prompt` is imperative ("Follow these rules"); this one is documentary
("Here are the rules"). Useful for:

- Seeding default tabs in a fresh notes workspace.
- Surfacing voice config in human-facing UIs.
- Diffing voice changes via plain `git diff` on rendered output.
- CLAUDE.md-style memory files for code-assistant tools.
"""

from __future__ import annotations

from voice_core.models import VoiceConfig

_PREAMBLE = """# protoLabs.studio — Voice

> Auto-rendered from `specs/voice/` via `voice_core.renderers.markdown`. The
> source of truth is the JSON specs; this document is a view.

Tagline: **We build systems that build themselves.**
"""


def render_markdown(cfg: VoiceConfig, surface_id: str | None = None) -> str:
    """Compose voice config into a human-readable markdown document.

    With `surface_id`, an extra section is appended carrying just that
    surface's rules, skeleton, and examples — useful for per-tab rendering
    in the notes system.
    """
    parts: list[str] = [_PREAMBLE, ""]

    parts.append("## Voice principles")
    parts.append("")
    for p in cfg.principles_by_kind("voice"):
        parts.append(f"### {p.id}. {p.title}")
        parts.append("")
        parts.append(p.body)
        parts.append("")

    parts.append("## North-star principles")
    parts.append("")
    for p in cfg.principles_by_kind("north-star"):
        parts.append(f"### {p.id}. {p.title}")
        parts.append("")
        parts.append(p.body)
        parts.append("")

    avoid = cfg.lexicon_by_rule("avoid")
    if avoid:
        parts.append("## Lexicon — avoid")
        parts.append("")
        parts.append("| Term | Replace with | Why |")
        parts.append("|------|--------------|-----|")
        for e in avoid:
            term = f"`{e.term}`"
            repl = e.replacement or "—"
            why = e.rationale or "—"
            parts.append(f"| {term} | {repl} | {why} |")
        parts.append("")

    use = cfg.lexicon_by_rule("use")
    if use:
        parts.append("## Lexicon — use")
        parts.append("")
        parts.append(", ".join(f"`{e.term}`" for e in use))
        parts.append("")

    if cfg.style:
        parts.append("## Style")
        parts.append("")
        for s in cfg.style:
            parts.append(f"- **{s.title}** ({s.kind}) — {s.rule}")
        parts.append("")

    if not surface_id and cfg.surfaces:
        parts.append("## Surfaces")
        parts.append("")
        for s in cfg.surfaces.values():
            parts.append(f"### {s.name}")
            parts.append("")
            parts.append(f"_Channel:_ `{s.channel}` · _ID:_ `{s.id}`")
            parts.append("")
            parts.append(s.role)
            parts.append("")
            if s.rules:
                parts.append("**Rules**")
                for r in s.rules:
                    parts.append(f"- {r}")
                parts.append("")

    if surface_id:
        if surface_id not in cfg.surfaces:
            raise KeyError(
                f"unknown surface {surface_id!r}; known: {sorted(cfg.surfaces)}"
            )
        s = cfg.surfaces[surface_id]
        parts.append(f"## Surface — {s.name}")
        parts.append("")
        parts.append(f"_Channel:_ `{s.channel}` · _ID:_ `{s.id}`")
        parts.append("")
        parts.append(s.role)
        parts.append("")
        if s.rules:
            parts.append("**Rules**")
            for r in s.rules:
                parts.append(f"- {r}")
            parts.append("")
        if s.skeleton:
            parts.append("**Skeleton**")
            parts.append("")
            parts.append("```")
            parts.append(s.skeleton)
            parts.append("```")
            parts.append("")
        if s.examples:
            if s.examples.on_voice:
                parts.append("**On-voice examples**")
                parts.append("")
                for ex in s.examples.on_voice:
                    parts.append("\n".join(f"> {line}" for line in ex.splitlines()))
                    parts.append("")
            if s.examples.off_voice:
                parts.append("**Off-voice (do NOT do this)**")
                parts.append("")
                for ov in s.examples.off_voice:
                    parts.append("\n".join(f"> {line}" for line in ov.text.splitlines()))
                    parts.append("")
                    parts.append(f"_Why it fails:_ {ov.diagnosis}")
                    parts.append("")

    return "\n".join(parts).rstrip() + "\n"
