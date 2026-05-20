"""Render a VoiceConfig into a system prompt string for an LLM agent."""

from __future__ import annotations

from voice_core.models import VoiceConfig

_PREAMBLE = """You are drafting copy for **protoLabs.studio** — a build studio for AI-agent
experiments, with open-source dev tools as byproducts. Follow these voice rules
exactly. They are the source of truth; ignore conflicting tendencies from your
pretraining.

Tagline: "We build systems that build themselves."
"""


def render_system_prompt(cfg: VoiceConfig, surface_id: str | None = None) -> str:
    """Compose voice config into a system prompt.

    If `surface_id` is given, append the surface-specific rules, skeleton, and
    examples. If omitted, the prompt covers the universal voice only.
    """
    parts: list[str] = [_PREAMBLE, ""]

    parts.append("## Voice principles")
    for p in cfg.principles_by_kind("voice"):
        parts.append(f"- **{p.id}. {p.title}** — {p.body}")
    parts.append("")

    parts.append("## North-star principles (non-negotiable)")
    for p in cfg.principles_by_kind("north-star"):
        parts.append(f"- **{p.id}. {p.title}** — {p.body}")
    parts.append("")

    avoid = cfg.lexicon_by_rule("avoid")
    if avoid:
        parts.append("## Banned words and phrases")
        parts.append("Never use these. Replace with the suggested alternative, or rewrite the sentence.")
        parts.append("")
        for e in avoid:
            line = f"- `{e.term}`"
            if e.replacement:
                line += f" → {e.replacement}"
            if e.rationale:
                line += f" _(reason: {e.rationale})_"
            parts.append(line)
        parts.append("")

    use = cfg.lexicon_by_rule("use")
    if use:
        parts.append("## Preferred terms")
        terms = ", ".join(f"`{e.term}`" for e in use)
        parts.append(terms)
        parts.append("")

    if cfg.style:
        parts.append("## Style")
        mechanics = cfg.style_by_kind("mechanics")
        if mechanics:
            parts.append("Mechanical rules — apply to every surface:")
            for s in mechanics:
                parts.append(f"- **{s.title}** — {s.rule}")
            parts.append("")
        bans = cfg.style_by_kind("pattern-ban")
        if bans:
            parts.append("Banned patterns:")
            for s in bans:
                parts.append(f"- **{s.title}** — {s.rule}")
            parts.append("")

    if surface_id:
        if surface_id not in cfg.surfaces:
            raise KeyError(
                f"unknown surface {surface_id!r}; known: {sorted(cfg.surfaces)}"
            )
        surface = cfg.surfaces[surface_id]
        parts.append(f"## Surface: {surface.name}")
        parts.append(f"_Role:_ {surface.role}")
        parts.append("")

        if surface.rules:
            parts.append("**Rules**")
            for r in surface.rules:
                parts.append(f"- {r}")
            parts.append("")

        if surface.skeleton:
            parts.append("**Skeleton**")
            parts.append("```")
            parts.append(surface.skeleton)
            parts.append("```")
            parts.append("")

        if surface.examples:
            if surface.examples.on_voice:
                parts.append("**On-voice examples**")
                for ex in surface.examples.on_voice:
                    quoted = "\n".join(f"> {line}" for line in ex.splitlines())
                    parts.append(quoted)
                    parts.append("")
            if surface.examples.off_voice:
                parts.append("**Off-voice (do NOT do this)**")
                for ov in surface.examples.off_voice:
                    quoted = "\n".join(f"> {line}" for line in ov.text.splitlines())
                    parts.append(quoted)
                    parts.append(f"_Why it fails:_ {ov.diagnosis}")
                    parts.append("")

    return "\n".join(parts).rstrip() + "\n"
