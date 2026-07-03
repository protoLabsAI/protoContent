---
"@protolabsai/ui": patch
---

Fix `@protolabsai/ui/markdown` being unconsumable: `streamdown` and `@streamdown/code`
were declared as **optional** peerDependencies, but `markdown.tsx` imports them
unconditionally — so any consumer that compiles the source (the package exports raw
`src/*.tsx`) hit `Cannot find module '@streamdown/code'`, since npm/pnpm don't
auto-install optional peers. Promote both to regular `dependencies` (dropping the now
mismatched `peerDependenciesMeta`), so the published package brings its own markdown
deps. `shiki@3` rides in transitively via `@streamdown/code`; `react`/`react-dom`
remain peers.
