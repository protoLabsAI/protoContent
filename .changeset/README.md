# Changesets

This directory holds [changesets](https://github.com/changesets/changesets) — one
markdown file per pending version bump for the **publishable brand packages**
(`@protolabsai/design`, `@protolabsai/ui`, `@protolabsai/vitepress-theme`). The
two apps (`payload`, `mcp-server`) are `private: true` and never published.

## Add a changeset (when you change a published package)

```bash
pnpm changeset            # pick the changed packages + bump level, write a summary
```

Commit the generated `.changeset/*.md` with your PR.

## How a release happens

On merge to `main`, the `release-packages` workflow runs the changesets action:

1. If changesets are pending, it opens (or updates) a **"Version Packages" PR**
   that bumps versions + writes CHANGELOGs.
2. Merging that PR triggers the workflow again, which **publishes** the bumped
   packages to npm (public scope — matching `@protolabsai/sdk`/`proto` — auth via `NPM_TOKEN`).

So: changeset in your PR → merge → merge the Version PR → published. See
`docs/how-to/cut-a-release.md` for the repo-level (`v*` tag → Discord) flow,
which is separate from package publishing.
