"""Tests for /v1/ai/generate and /v1/ai/complete."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from notes_server.main import app


class _CapturingLLM:
    def __init__(self, response: str = "model output"):
        self.calls: list[dict] = []
        self.response = response

    def chat_complete(self, *, model, system, user, max_tokens=None, temperature=None):
        self.calls.append({
            "model": model,
            "system": system,
            "user": user,
            "max_tokens": max_tokens,
            "temperature": temperature,
        })
        return self.response


@pytest.fixture
def llm():
    return _CapturingLLM()


@pytest.fixture
def client(tmp_path, monkeypatch, llm):
    monkeypatch.setenv("NOTES_WORKSPACE_PATH", str(tmp_path / "workspace.json"))
    monkeypatch.setenv("STUDIO_BRAND_CORPUS_DIR", str(tmp_path / "corpus"))
    with TestClient(app) as c:
        c.app.state.llm_client = llm
        yield c


# ----- /v1/ai/generate -----


def test_generate_returns_draft_id_and_uses_voice(client, llm):
    r = client.post(
        "/v1/ai/generate",
        json={
            "command": "Continue writing",
            "context": "protoMaker 0.7 ships today.",
            "surface": "twitter-single",
        },
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["draft_id"].startswith("draft-")
    assert body["surface"] == "twitter-single"

    call = llm.calls[0]
    assert "We build systems that build themselves" in call["system"]
    assert "GENERATE mode" in call["system"]
    assert "Command: Continue writing" in call["user"]
    assert "protoMaker 0.7 ships today." in call["user"]


def test_generate_with_selection(client, llm):
    r = client.post(
        "/v1/ai/generate",
        json={
            "command": "Summarize",
            "context": "Long article body goes here.",
            "selection": "key paragraph to focus on",
        },
    )
    assert r.status_code == 200, r.text
    user = llm.calls[0]["user"]
    assert "Command: Summarize" in user
    assert "Selection:\nkey paragraph to focus on" in user


def test_generate_draft_can_be_accepted(client, llm):
    """Verify the generate→accept loop works the same way as rewrite→accept."""
    tab = client.post("/v1/notes/tabs", json={"name": "Draft"}).json()
    gen = client.post(
        "/v1/ai/generate",
        json={"command": "Continue writing", "context": "Some context."},
    ).json()
    assert "draft_id" in gen

    r = client.post(
        f"/v1/notes/tabs/{tab['id']}/accept-ai-draft",
        json={"draft_id": gen["draft_id"], "final_content": "Human's final version."},
    )
    assert r.status_code == 200, r.text


def test_generate_unknown_surface_returns_404(client):
    r = client.post(
        "/v1/ai/generate",
        json={"command": "Summarize", "context": "x", "surface": "bogus"},
    )
    assert r.status_code == 404


# ----- /v1/ai/complete -----


def test_complete_basic(client, llm):
    r = client.post(
        "/v1/ai/complete",
        json={"context": "Today we shipped", "current_line": "protoMaker 0.7 with"},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["output"] == "model output"

    call = llm.calls[0]
    # System prompt is the lean autocomplete one — not the full voice context.
    assert "autocomplete engine" in call["system"]
    assert "Voice principles" not in call["system"]  # the full voice context block is omitted
    # But banned words are still listed inline.
    assert "supercharge" in call["system"]
    # Latency knobs are set.
    assert call["max_tokens"] == 60
    assert call["temperature"] == 0.3


def test_complete_empty_request_400(client):
    r = client.post("/v1/ai/complete", json={})
    assert r.status_code == 400


def test_complete_unknown_surface_404(client):
    r = client.post(
        "/v1/ai/complete",
        json={"current_line": "x", "surface": "bogus"},
    )
    assert r.status_code == 404


def test_complete_max_tokens_clamp(client, llm):
    r = client.post(
        "/v1/ai/complete",
        json={"current_line": "x", "max_tokens": 25},
    )
    assert r.status_code == 200
    assert llm.calls[0]["max_tokens"] == 25


def test_complete_strips_whitespace(client):
    """The OpenAI side may return leading/trailing whitespace; we strip."""
    # Create a separate LLM that returns padded output.
    class _PaddedLLM:
        def chat_complete(self, **kwargs):
            return "  some completion  \n"

    client.app.state.llm_client = _PaddedLLM()
    r = client.post("/v1/ai/complete", json={"current_line": "x"})
    assert r.status_code == 200
    assert r.json()["output"] == "some completion"
