"""FastAPI app entrypoint for notes-server."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from voice_core import load_voice_config

from notes_server.capture import PendingDraftStash
from notes_server.llm import OpenAIChatClient
from notes_server.routes.ai import router as ai_router
from notes_server.routes.notes import router as notes_router
from notes_server.storage import workspace_path


@asynccontextmanager
async def lifespan(app: FastAPI):
    root_override = os.environ.get("STUDIO_BRAND_SPECS_ROOT")
    root = Path(root_override) if root_override else None
    app.state.voice_config = load_voice_config(root)
    app.state.workspace_path = workspace_path()
    app.state.pending_drafts = PendingDraftStash()
    # Late-bind the LLM client — tests substitute via app.state before requests.
    if not hasattr(app.state, "llm_client"):
        app.state.llm_client = OpenAIChatClient()
    yield


app = FastAPI(
    title="protoLabs.studio — notes-server",
    description="Drafting surface for studio content. Tabs + voice-aware AI rewrite.",
    version="0.1.0",
    lifespan=lifespan,
)


@app.get("/healthz", tags=["meta"])
def healthz() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(notes_router, prefix="/v1/notes", tags=["notes"])
app.include_router(ai_router, prefix="/v1/ai", tags=["ai"])


def run() -> None:
    import uvicorn

    uvicorn.run(
        "notes_server.main:app",
        host=os.environ.get("NOTES_SERVER_HOST", "127.0.0.1"),
        port=int(os.environ.get("NOTES_SERVER_PORT", "8766")),
        reload=os.environ.get("NOTES_SERVER_RELOAD") == "1",
    )
