# Changesets

This directory holds [changesets](https://github.com/changesets/changesets) — one
markdown file per pending version bump for the **publishable brand packages**
(`@protolabsai/design`, `@protolabsai/ui`, `@protolabsai/ui-css`,
`@protolabsai/vitepress-theme`). The two apps (`payload`, `mcp-server`) are
`private: true` and never published.

`@protolabsai/ui` and `@protolabsai/ui-css` are a **`fixed` group** in
`config.json` — changesets always bumps them to the same version, so a component
change and the CSS it needs never ship under versions you have to
cross-reference. Bumping one bumps both; publish them together.

## Add a changeset (when you change a published package)

```bash
pnpm changeset            # pick the changed packages + bump level, write a summary
```

Commit the generated `.changeset/*.md` with your PR.

## ⚠️ Publishing is manual for now

The version-bump half is automated (the Version PR below), but the final `npm`
push is **hand-run** until the CI token is widened. `NPM_PUBLISH_TOKEN` is a
granular token scoped to specific existing packages, so it 404s on the brand
packages; until it's granted the `@protolabsai` scope, publish each from an
interactive session (the org enforces 2FA on writes, which a headless runner /
agent shell can't satisfy):

```bash
pnpm --filter @protolabsai/design publish --access public --no-git-checks   # first (it builds)
pnpm --filter @protolabsai/ui-css publish --access public --no-git-checks
pnpm --filter @protolabsai/ui publish --access public --no-git-checks
pnpm --filter @protolabsai/vitepress-theme publish --access public --no-git-checks
```

## How a release happens (once the token is widened)

On merge to `main`, the `release-packages` workflow runs the changesets action:

1. If changesets are pending, it opens (or updates) a **"Version Packages" PR**
   that bumps versions + writes CHANGELOGs.
2. Merging that PR triggers the workflow again, which **publishes** the bumped
   packages to npm (public scope — matching `@protolabsai/sdk`/`proto` — auth via `NPM_TOKEN`).

So: changeset in your PR → merge → merge the Version PR → published. See
`docs/how-to/cut-a-release.md` for the repo-level (`v*` tag → Discord) flow,
which is separate from package publishing.
