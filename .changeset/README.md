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

## How a release happens

On merge to `main`, the `release-packages` workflow runs the changesets action:

1. If changesets are pending, it opens (or updates) a **"Version Packages" PR**
   that bumps versions + writes CHANGELOGs.
2. Merging that PR triggers the workflow again, which **publishes** the bumped
   packages to npm.

So: changeset in your PR → merge → merge the Version PR → published. Publishing is
fully automated; nothing is hand-run.

### Auth: OIDC trusted publishing, no token

The workflow authenticates with **npm OIDC trusted publishing** — there is no
`NPM_TOKEN` and no secret to rotate. The job mints a short-lived, repo-scoped
identity (`id-token: write`) that npm verifies against a **Trusted Publisher
configured per package on npmjs.com**.

⚠️ **A newly added package publishes only after it gets its own Trusted
Publisher.** The config is per package, not per org, so the first release of a new
package fails auth until someone adds it on npmjs.com:

| field     | value                      |
| --------- | -------------------------- |
| publisher | GitHub Actions             |
| owner     | `protoLabsAI` — exact casing, `protolabsai` 404s |
| repo      | `protoContent`             |
| workflow  | `release-packages.yml`     |
| environment | none                     |

The toolchain pins that OIDC needs — pnpm 10.x (11's OIDC path 404s) and Node 24
(bundles the npm ≥ 11.5.1 that performs the exchange) — are documented in
`release-packages.yml`'s header. Don't set `NODE_AUTH_TOKEN`: npm 11 reads
setup-node's placeholder as "use OIDC instead", and a real token shadows OIDC.

See `docs/how-to/cut-a-release.md` for the repo-level (`v*` tag → Discord) flow,
which is separate from package publishing.
