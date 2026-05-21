"""End-to-end capture flow: rewrite → human edit → accept → corpus entry written."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from notes_server.main import app


class _FakeLLM:
    def __init__(self, response: str = "AI rewritten output"):
        self.response = response

    def chat_complete(self, *, model, system, user):
        return self.response


@pytest.fixture
def corpus_dir(tmp_path: Path) -> Path:
    return tmp_path / "corpus"


@pytest.fixture
def client(tmp_path, monkeypatch, corpus_dir):
    monkeypatch.setenv("NOTES_WORKSPACE_PATH", str(tmp_path / "workspace.json"))
    monkeypatch.setenv("STUDIO_BRAND_CORPUS_DIR", str(corpus_dir))
    with TestClient(app) as c:
        c.app.state.llm_client = _FakeLLM("AI rewritten output")
        yield c


def test_rewrite_returns_draft_id(client):
    r = client.post(
        "/v1/ai/rewrite",
        json={"text": "old", "instruction": "fix", "surface": "twitter-single"},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert "draft_id" in body
    assert body["draft_id"].startswith("draft-")
    assert body["output"] == "AI rewritten output"


def test_accept_ai_draft_writes_corpus_entry(client, corpus_dir):
    # Step 1 — create tab.
    tab = client.post("/v1/notes/tabs", json={"name": "Tweet draft"}).json()

    # Step 2 — request a rewrite.
    rw = client.post(
        "/v1/ai/rewrite",
        json={
            "text": "We're excited to announce protoMaker 0.7!",
            "instruction": "Make it on-voice.",
            "surface": "twitter-single",
        },
    ).json()
    draft_id = rw["draft_id"]
    ai_output = rw["output"]

    # Step 3 — human "edits" and accepts. Use a different string from the AI
    # output to confirm the pairing semantics.
    final = "protoMaker 0.7 batches agent handoffs. 14m → 9m median feature time. github.com/protoLabsAI/protoMaker"
    r = client.post(
        f"/v1/notes/tabs/{tab['id']}/accept-ai-draft",
        json={"draft_id": draft_id, "final_content": final, "tags": ["release-note"]},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["tab"]["content"] == final
    assert body["corpus_entry_path"].endswith("entries.jsonl")
    # Path lives under our overridden corpus dir.
    assert str(corpus_dir) in body["corpus_entry_path"]

    # The corpus file exists and contains exactly the pair we expect.
    path = Path(body["corpus_entry_path"])
    assert path.exists()
    lines = path.read_text().splitlines()
    assert len(lines) == 1
    entry = json.loads(lines[0])
    assert entry["origin"] == "ai-draft-human-edited"
    assert entry["previous_output"] == ai_output
    assert entry["output"] == final
    assert entry["surface"] == "twitter-single"
    assert "release-note" in entry["tags"]


def test_accept_ai_draft_unknown_draft_id(client):
    tab = client.post("/v1/notes/tabs", json={"name": "T"}).json()
    r = client.post(
        f"/v1/notes/tabs/{tab['id']}/accept-ai-draft",
        json={"draft_id": "draft-bogus", "final_content": "x"},
    )
    assert r.status_code == 404


def test_accept_ai_draft_unknown_tab_restashes_draft(client):
    """If the tab_id is wrong, the draft must NOT be consumed — caller can retry."""
    rw = client.post(
        "/v1/ai/rewrite",
        json={"text": "x", "instruction": "y"},
    ).json()
    draft_id = rw["draft_id"]

    # Wrong tab id.
    r = client.post(
        "/v1/notes/tabs/nope/accept-ai-draft",
        json={"draft_id": draft_id, "final_content": "final"},
    )
    assert r.status_code == 404

    # Make a real tab and retry — the draft must still be valid.
    tab = client.post("/v1/notes/tabs", json={"name": "T"}).json()
    r2 = client.post(
        f"/v1/notes/tabs/{tab['id']}/accept-ai-draft",
        json={"draft_id": draft_id, "final_content": "final"},
    )
    assert r2.status_code == 200, r2.text


def test_draft_is_consumed_on_first_accept(client):
    """Accepting a draft removes it from the stash — second attempt 404s."""
    tab = client.post("/v1/notes/tabs", json={"name": "T"}).json()
    rw = client.post("/v1/ai/rewrite", json={"text": "x", "instruction": "y"}).json()
    draft_id = rw["draft_id"]

    ok = client.post(
        f"/v1/notes/tabs/{tab['id']}/accept-ai-draft",
        json={"draft_id": draft_id, "final_content": "v1"},
    )
    assert ok.status_code == 200

    again = client.post(
        f"/v1/notes/tabs/{tab['id']}/accept-ai-draft",
        json={"draft_id": draft_id, "final_content": "v2"},
    )
    assert again.status_code == 404
