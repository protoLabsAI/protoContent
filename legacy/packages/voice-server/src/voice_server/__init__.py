"""HTTP transport for voice-core.

The server loads voice config once at startup and serves it as JSON or as
rendered system prompts. Harnesses, agents, and any other consumer point at
this server to get the voice.
"""

from voice_server.main import app, run

__all__ = ["app", "run"]
