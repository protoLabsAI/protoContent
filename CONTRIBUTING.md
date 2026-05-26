# Contributing to protoContent

The content machine for protoLabs.studio. This repo is private; the flow here applies to anyone with write access (operators + agents).

## The flow: branch → PR → merge

`main` is protected. **There are no direct pushes — not even for admins.** Every change lands through a pull request.

```bash
git checkout -b <type>/<short-name>      # e.g. feat/community-page, fix/postiz-port
# ... make the change ...
git add -A && git commit -m "<type>: <what changed>"
git push -u origin <type>/<short-name>
gh pr create --fill
# wait for CI `check` to pass, then:
gh pr merge --squash --delete-branch
git checkout main && git pull
```

Branch names use the conventional-commit type as a prefix: `feat/`, `fix/`, `chore/`, `docs/`, `ci/`, `refactor/`.

## What runs on a PR

| Check | Required? | What |
|---|---|---|
| **`check`** (`ci.yml`) | **yes — blocks merge** | `pnpm typecheck` + `pnpm -r --if-present test` on Node 22 / pnpm 9.12. |
| **protoPatch** (`protopatch-review.yml`) | no — advisory | AI code review via protoPatch (`gateway` provider → LiteLLM). Posts a QA-audit comment on the PR. |
| **CodeRabbit** (org app) | no — advisory | Second independent AI review. Posts a comment. |

Branch protection also requires the branch be **up to date with main** before merge, and blocks force-pushes + branch deletion. Zero approvals are required — the required gate is `check`, and the two AI reviews inform but don't block.

Read the protoPatch + CodeRabbit comments before merging. They're advisory, but they catch real things (the first PR's review flagged the missing test suite).

## Conventions

- **Commits:** conventional-commit prefixes (`feat:`, `fix:`, `chore:`, `docs:`, `ci:`, `refactor:`). Co-author line on agent commits.
- **Typecheck is the gate.** `pnpm typecheck` must pass. Run it locally before pushing — it's the same check CI runs.
- **No test suites yet.** When they land, `test` lights up automatically in CI (it's `--if-present` today).
- **Lint isn't wired yet.** `apps/payload`'s `lint` is `next lint` with no ESLint config (interactive, fails CI), so it's not in the gate. Configuring ESLint is an open follow-up — add a `Lint` step to `ci.yml` once it passes clean.

## Releases

Cutting a release is a tag, after a version-bump PR merges. Tags bypass branch protection. Full walkthrough: [`docs/how-to/cut-a-release.md`](docs/how-to/cut-a-release.md). A `v*` tag posts the LLM changelog to Discord **and** creates a GitHub Release.

## Where things live

- [`README.md`](README.md) — repo overview.
- [`CLAUDE.md`](CLAUDE.md) — agent context (git flow, voice, conventions).
- [`docs/`](docs/) — Diátaxis-organized (tutorials, how-to, reference, explanation, decisions).
- [`docs/explanation/portfolio.md`](docs/explanation/portfolio.md) — the studio domain model (Tools · Experiments · Sites · Products · Internal).
