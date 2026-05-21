"""End-to-end workspace + tab CRUD against a tmp workspace file."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from notes_server.main import app


@pytest.fixture
def client(tmp_path, monkeypatch):
    """One client per test with an isolated workspace file."""
    workspace_file = tmp_path / "workspace.json"
    monkeypatch.setenv("NOTES_WORKSPACE_PATH", str(workspace_file))
    # Substitute a fake LLM client so AI routes don't hit the network.
    # (Not strictly needed for these tests, but harmless and keeps the fixture
    #  reusable across modules.)

    class _FakeLLM:
        def chat_complete(self, *, model, system, user):  # noqa: D401
            return "fake output"

    with TestClient(app) as c:
        c.app.state.llm_client = _FakeLLM()
        yield c


def test_empty_workspace(client):
    r = client.get("/v1/notes/workspace")
    assert r.status_code == 200
    ws = r.json()
    assert ws["version"] == 1
    assert ws["tab_order"] == []
    assert ws["tabs"] == {}


def test_create_tab(client):
    r = client.post(
        "/v1/notes/tabs",
        json={"name": "Twitter draft", "surface": "twitter-single", "content": "draft"},
    )
    assert r.status_code == 201, r.text
    tab = r.json()
    assert tab["name"] == "Twitter draft"
    assert tab["surface"] == "twitter-single"
    assert tab["permissions"] == {"agent_read": True, "agent_write": True}
    assert tab["metadata"]["created_at"] > 0

    # Workspace now has the tab and an active_tab_id.
    ws = client.get("/v1/notes/workspace").json()
    assert tab["id"] in ws["tabs"]
    assert ws["active_tab_id"] == tab["id"]
    assert ws["workspace_version"] == 1


def test_update_tab(client):
    create = client.post("/v1/notes/tabs", json={"name": "Note"}).json()
    tab_id = create["id"]

    r = client.patch(
        f"/v1/notes/tabs/{tab_id}",
        json={"content": "Hello world, this is a draft.", "surface": "twitter-single"},
    )
    assert r.status_code == 200, r.text
    updated = r.json()
    assert updated["content"] == "Hello world, this is a draft."
    assert updated["surface"] == "twitter-single"
    assert updated["metadata"]["word_count"] == 6
    assert updated["metadata"]["character_count"] == len("Hello world, this is a draft.")


def test_get_tab_404(client):
    r = client.get("/v1/notes/tabs/nope")
    assert r.status_code == 404


def test_agent_read_blocks(client):
    create = client.post(
        "/v1/notes/tabs",
        json={"name": "Private", "permissions": {"agent_read": False, "agent_write": False}},
    ).json()
    r = client.get(f"/v1/notes/tabs/{create['id']}")
    assert r.status_code == 403


def test_delete_tab(client):
    create = client.post("/v1/notes/tabs", json={"name": "Disposable"}).json()
    tab_id = create["id"]

    r = client.delete(f"/v1/notes/tabs/{tab_id}")
    assert r.status_code == 204

    ws = client.get("/v1/notes/workspace").json()
    assert tab_id not in ws["tabs"]
    assert ws["active_tab_id"] is None
