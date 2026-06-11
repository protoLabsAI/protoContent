// protoLabs.studio VitePress theme. Extends the default theme and applies the
// brand mapping (VitePress --vp-* variables → @protolabsai/design --pl-* tokens).
//
// Consume in a repo's .vitepress/theme/index.ts:
//   import theme from "@protolabsai/vitepress-theme";
//   export default theme;
//
// And enable OS-adaptive theming in .vitepress/config:
//   appearance: "auto"    ← follows OS + VitePress toggle (recommended)
//   appearance: "force-dark"  ← legacy: locks to dark, disables light mode
import DefaultTheme from "vitepress/theme";
import "./brand.css";

export default {
  extends: DefaultTheme,
};
