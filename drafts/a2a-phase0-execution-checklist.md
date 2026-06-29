# A2A announcement — Phase 0 execution checklist

> The prerequisites that gate publishing the announcement. Each makes one claim in the blog true.
> These live in **other repos** (`protolabs-a2a`, `protoWorkstacean`, `a2aproject/A2A`), so they're
> yours to run; this doc is the runbook. Publish only after 0a–0c are green.

---

## 0a — License `protolabs-a2a` (and confirm the TS twin) → unlocks "MIT, fork it"

`protolabs-a2a` has no LICENSE file today, which means all-rights-reserved by default — the "MIT,
fork it" line in every cut is false until this lands.

1. Add a `LICENSE` file at the repo root of `protoLabsAI/protolabs-a2a` with the MIT text below
   (year 2026, holder `protoLabs.studio`).
2. Set the license field in `pyproject.toml`: `license = { text = "MIT" }` (and/or the
   `License :: OSI Approved :: MIT License` classifier).
3. Confirm `@protolabs/a2a` (in `protoWorkstacean/packages/a2a`) has a matching MIT `LICENSE` +
   `"license": "MIT"` in its `package.json`. Add if missing.

```
MIT License

Copyright (c) 2026 protoLabs.studio

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 0b — Publish to PyPI + cut a release → unlocks "install it / pip install"

Today it's git-URL install only, no PyPI, no GitHub release. The Show HN and release-notes cuts
say `pip install protolabs-a2a`, so this has to be real first.

1. Confirm `pyproject.toml` metadata: `name = "protolabs-a2a"`, `version = "0.2.0"`, description,
   `readme`, `license`, `requires-python = ">=3.11"`, project URLs (Homepage → repo).
2. Build + publish (trusted-publishing via GitHub Actions/OIDC is the clean path; matches how the
   brand packages publish to npm tokenless — see the design-system OIDC pattern). Manual fallback:
   ```bash
   python -m build
   python -m twine upload dist/*
   ```
3. Verify: `pip install protolabs-a2a` in a clean venv resolves and imports.
4. Cut a GitHub release on the `v0.2.0` tag with the release notes from the channel kit.

---

## 0c — Open the upstream `cost-v1` proposal → unlocks "proposed upstream / contributing"

This is the keystone — the one thing that makes "contributing to the ecosystem" defensible (today
there are zero org PRs/issues against `a2aproject`). Body is fully drafted at
`drafts/a2a-cost-v1-extension-proposal.md`.

**Engage [#1155](https://github.com/a2aproject/A2A/issues/1155), don't duplicate it.** An open thread
already asks for exactly this (token-usage visibility). Decide with maintainers whether to (i) post
`cost-v1` as a concrete proposal comment on #1155, or (ii) open a linked proposal issue that
references #1155. Either way the proposal must cite #1155 (it already does). Filing a blind duplicate
reads as not having checked.

1. **Do the wire-format alignment first** (see 0e) so the proposal's "production reference
   implementation" claim is true against the spec it proposes.
2. File it. The proposal body is ready; strip the internal-note block at the top before posting.
   ```bash
   gh issue create --repo a2aproject/A2A \
     --title "[Extension Proposal] cost-v1 — per-task cost & token-usage telemetry" \
     --body-file drafts/a2a-cost-v1-extension-proposal.md
   ```
   (Edit the file to remove the `> Internal note` block first, or paste the body by hand.)
3. Drop the resulting issue URL into the blog + Show HN + the channel kit (every `[issue link]`
   placeholder).

---

## 0d — (optional, parallel) A2A partner/adopter listing

Submit `goo.gle/a2a-partner` with a real public A2A integration referenced (the fleet + the
conventions layer). Acceptance and timing are out of our hands, so this stays a **footer** in the
announcement regardless — never the headline, never claimed as "partnership."

---

## 0e — Align `cost-v1` to the `metadata` map (the real-code prerequisite)

Surfaced while grounding the proposal: our prod `cost-v1` rides a custom
`application/vnd.protolabs.cost-v1+json` DataPart, but A2A's sanctioned extension mechanism is the
`metadata` map keyed by the extension URI. Note A2A 1.0 puts `metadata` on `Task`, `Message`, and
`Artifact`, but NOT on `TaskStatus` — so the target is `Task.metadata`, populated on the terminal
state. Before we can honestly say "production reference implementation" *of the proposed spec*, the
emitter has to write into `Task.metadata`.

- Update `protolabs-a2a` + `@protolabs/a2a` to emit the payload into `Task.metadata`
  under the key `https://proto-labs.ai/a2a/ext/cost-v1` when the task reaches a terminal state (keep
  the DataPart during a transition if anything reads it, then drop it).
- Mirror in protoAgent's emission site (`a2a_impl/executor.py`).
- This is the one Phase-0 item that's actual code, not packaging — scope it before promising a date.

---

## Gate

Publish the blog (Phase 1) only when **0a, 0b, 0c, 0e** are green. 0d runs whenever; it doesn't gate.
Then drip the channel kit (Phase 2) in the order in `a2a-announcement-channel-kit.md`.
