"""FastAPI app entrypoint."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from voice_core import load_voice_config
from voice_server.routes.voice import router as voice_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    root_override = os.environ.get("STUDIO_BRAND_SPECS_ROOT")
    root = Path(root_override) if root_override else None
    app.state.voice_config = load_voice_config(root)
    yield


app = FastAPI(
    title="protoLabs.studio — voice-server",
    description="Spec-driven brand voice served over HTTP.",
    version="0.1.0",
    lifespan=lifespan,
)


@app.get("/healthz", tags=["meta"])
def healthz() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(voice_router, prefix="/v1/voice", tags=["voice"])


def run() -> None:
    """Entry point for the `voice-server` console script."""
    import uvicorn

    uvicorn.run(
        "voice_server.main:app",
        host=os.environ.get("VOICE_SERVER_HOST", "127.0.0.1"),
        port=int(os.environ.get("VOICE_SERVER_PORT", "8765")),
        reload=os.environ.get("VOICE_SERVER_RELOAD") == "1",
    )
