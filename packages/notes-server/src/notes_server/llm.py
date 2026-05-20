"""LLM client — OpenAI Python SDK pointed at our LiteLLM gateway.

Tailscale-protected, no auth on this server itself. The LiteLLM gateway
expects OPENAI_API_KEY; the base URL defaults to api.proto-labs.ai.
"""

from __future__ import annotations

import os
from typing import Protocol


class LLMClient(Protocol):
    """Minimal surface notes-server needs.

    Defined as a Protocol so tests can substitute a fake without depending
    on the real `openai` package's internals.
    """

    def chat_complete(
        self,
        *,
        model: str,
        system: str,
        user: str,
        max_tokens: int | None = None,
        temperature: float | None = None,
    ) -> str: ...


class OpenAIChatClient:
    """Thin wrapper over `openai.OpenAI` exposing the LLMClient surface."""

    def __init__(self, *, base_url: str | None = None, api_key: str | None = None) -> None:
        from openai import OpenAI

        self._client = OpenAI(
            base_url=base_url or os.environ.get("OPENAI_BASE_URL", "https://api.proto-labs.ai/v1"),
            api_key=api_key or os.environ.get("OPENAI_API_KEY", "missing"),
        )

    def chat_complete(
        self,
        *,
        model: str,
        system: str,
        user: str,
        max_tokens: int | None = None,
        temperature: float | None = None,
    ) -> str:
        kwargs: dict = {}
        if max_tokens is not None:
            kwargs["max_tokens"] = max_tokens
        if temperature is not None:
            kwargs["temperature"] = temperature
        resp = self._client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            **kwargs,
        )
        content = resp.choices[0].message.content
        return content or ""


def default_model() -> str:
    """Smart model — used by /ai/rewrite and /ai/generate."""
    return os.environ.get("NOTES_REWRITE_MODEL", "claude-sonnet-4-6")


def fast_model() -> str:
    """Fast model — used by /ai/complete for low-latency autocomplete."""
    return os.environ.get("NOTES_COMPLETE_MODEL", "claude-haiku-4-5-20251001")
