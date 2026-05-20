"""MCP server exposing studio-brand voice + corpus as tools.

Stdio transport (the standard for Claude Code). Tools are thin wrappers
over voice-core (in-process) and corpus-core (in-process). AI ops
(rewrite, generate, complete) stay on notes-server's HTTP API — agents
fetch voice_context and call the LLM themselves.
"""

from studio_brand_mcp.server import main

__all__ = ["main"]
