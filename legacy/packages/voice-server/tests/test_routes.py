"""Hits every route on a real FastAPI app instance — no mocks."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from voice_server.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_healthz(client):
    r = client.get("/healthz")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_principles_all(client):
    r = client.get("/v1/voice/principles")
    assert r.status_code == 200
    data = r.json()
    assert len(data) >= 14  # 8 voice + 6 north-star
    assert {p["kind"] for p in data} == {"voice", "north-star"}


def test_principles_filter(client):
    r = client.get("/v1/voice/principles", params={"kind": "voice"})
    assert r.status_code == 200
    assert all(p["kind"] == "voice" for p in r.json())


def test_principles_bad_kind(client):
    r = client.get("/v1/voice/principles", params={"kind": "bogus"})
    assert r.status_code == 422


def test_lexicon(client):
    r = client.get("/v1/voice/lexicon", params={"rule": "avoid"})
    assert r.status_code == 200
    data = r.json()
    assert all(e["rule"] == "avoid" for e in data)
    assert any(e["term"] == "AI-powered" for e in data)


def test_surfaces_index(client):
    r = client.get("/v1/voice/surfaces")
    assert r.status_code == 200
    data = r.json()
    ids = {s["id"] for s in data}
    assert "twitter-single" in ids


def test_surface_detail(client):
    r = client.get("/v1/voice/surfaces/twitter-single")
    assert r.status_code == 200
    data = r.json()
    assert data["channel"] == "twitter"
    assert data["examples"]["on_voice"]


def test_surface_not_found(client):
    r = client.get("/v1/voice/surfaces/nope")
    assert r.status_code == 404


def test_context_no_surface(client):
    r = client.get("/v1/voice/context")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/plain")
    body = r.text
    assert "We build systems that build themselves" in body
    assert "Show the work" in body


def test_context_with_surface(client):
    r = client.get("/v1/voice/context", params={"surface": "twitter-single"})
    assert r.status_code == 200
    assert "Twitter / X" in r.text
    assert "PilotProtocol" in r.text


def test_context_unknown_surface(client):
    r = client.get("/v1/voice/context", params={"surface": "nope"})
    assert r.status_code == 404


def test_full_config(client):
    r = client.get("/v1/voice/config")
    assert r.status_code == 200
    data = r.json()
    assert "principles" in data and "lexicon" in data and "surfaces" in data
    assert "twitter-single" in data["surfaces"]
