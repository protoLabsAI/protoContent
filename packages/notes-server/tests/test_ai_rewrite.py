"""AI rewrite route with a faked LLM client.

Verifies (a) voice context is rendered and passed as the system prompt,
(b) the user-supplied text + instruction reach the LLM, (c) unknown
surfaces return 404 cleanly.
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from notes_server.main import app


class _CapturingLLM:
    """Records every call and returns a canned response."""

    def __init__(self, response: str = "rewritten output"):
        self.calls: list[dict] = []
        self.response = response

    def chat_complete(self, *, model, system, user):
        self.calls.append({"model": model, "system": system, "user": user})
        return self.response


@pytest.fixture
def llm():
    return _CapturingLLM()


@pytest.fixture
def client(tmp_path, monkeypatch, llm):
    workspace_file = tmp_path / "workspace.json"
    monkeypatch.setenv("NOTES_WORKSPACE_PATH", str(workspace_file))
    with TestClient(app) as c:
        c.app.state.llm_client = llm
        yield c


def test_rewrite_uses_voice_context(client, llm):
    r = client.post(
        "/v1/ai/rewrite",
        json={
            "text": "We're excited to announce protoMaker 0.7!",
            "instruction": "Make it on-voice.",
            "surface": "twitter-single",
        },
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["output"] == "rewritten output"
    assert body["surface"] == "twitter-single"

    # The voice context made it into the system prompt — should include the
    # tagline, the surface name, and a banned-words rule we'd expect to see.
    assert len(llm.calls) == 1
    call = llm.calls[0]
    assert "We build systems that build themselves" in call["system"]
    assert "Twitter / X" in call["system"]
    assert "AI-powered" in call["system"]
    assert "REWRITE mode" in call["system"]

    # The user message carries the actual instruction + text.
    assert "Make it on-voice." in call["user"]
    assert "We're excited to announce protoMaker 0.7!" in call["user"]


def test_rewrite_without_surface(client, llm):
    r = client.post(
        "/v1/ai/rewrite",
        json={"text": "Some text.", "instruction": "Shorten."},
    )
    assert r.status_code == 200, r.text
    call = llm.calls[0]
    # No surface = no per-surface section in the system prompt.
    assert "Surface:" not in call["system"]
    # But the universal voice principles are still present.
    assert "Voice principles" in call["system"]


def test_rewrite_unknown_surface_returns_404(client):
    r = client.post(
        "/v1/ai/rewrite",
        json={"text": "x", "instruction": "y", "surface": "bogus"},
    )
    assert r.status_code == 404


def test_rewrite_explicit_model_override(client, llm):
    r = client.post(
        "/v1/ai/rewrite",
        json={"text": "x", "instruction": "y", "model": "claude-opus-4-7"},
    )
    assert r.status_code == 200
    assert llm.calls[0]["model"] == "claude-opus-4-7"
    assert r.json()["model"] == "claude-opus-4-7"
