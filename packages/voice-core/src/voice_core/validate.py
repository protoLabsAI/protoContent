"""CLI: validate a spec file against its JSON Schema.

Usage:
    uv run voice-validate specs/voice/principles.json
    uv run voice-validate specs/voice/surfaces/twitter-single.json
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from jsonschema import Draft7Validator

from voice_core.loader import repo_root

# Map filename patterns to their schemas.
_SCHEMA_MAP = {
    "principles.json": "voice/principle.schema.json",
    "lexicon.json": "voice/lexicon-entry.schema.json",
    "style.json": "voice/style-rule.schema.json",
}


def _pick_schema(spec_path: Path, schemas_dir: Path) -> Path:
    name = spec_path.name
    if name in _SCHEMA_MAP:
        return schemas_dir / _SCHEMA_MAP[name]
    if spec_path.parent.name == "surfaces":
        return schemas_dir / "voice/surface-template.schema.json"
    raise ValueError(f"don't know which schema to use for {spec_path}")


def validate_file(spec_path: Path, schemas_dir: Path | None = None) -> list[str]:
    """Returns a list of validation error messages. Empty list = valid."""
    schemas_dir = schemas_dir or (repo_root() / "schemas")
    schema_path = _pick_schema(spec_path, schemas_dir)
    schema = json.loads(schema_path.read_text())
    data = json.loads(spec_path.read_text())

    validator = Draft7Validator(schema)

    # principles.json and lexicon.json are arrays; each item validates against
    # the schema. Surface specs are single objects.
    errors: list[str] = []
    if isinstance(data, list):
        for i, item in enumerate(data):
            for err in validator.iter_errors(item):
                errors.append(f"[{i}] {err.message} @ {'/'.join(str(p) for p in err.path) or '(root)'}")
    else:
        for err in validator.iter_errors(data):
            errors.append(f"{err.message} @ {'/'.join(str(p) for p in err.path) or '(root)'}")
    return errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate a voice spec against its JSON Schema.")
    parser.add_argument("spec", type=Path, help="Path to the spec file.")
    parser.add_argument("--schemas-dir", type=Path, default=None, help="Override schemas root.")
    args = parser.parse_args(argv)

    errors = validate_file(args.spec, args.schemas_dir)
    if errors:
        print(f"INVALID — {args.spec}", file=sys.stderr)
        for e in errors:
            print(f"  • {e}", file=sys.stderr)
        return 1
    print(f"OK — {args.spec}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
