// protoLabs.studio VitePress theme. Extends the default theme and applies the
// brand mapping (VitePress --vp-* variables → @protolabsai/design --pl-* tokens).
//
// Consume in a repo's .vitepress/theme/index.ts:
//   import theme from "@protolabsai/vitepress-theme";
//   export default theme;
//
// And force the dark, brand-first ground in .vitepress/config:
//   appearance: "force-dark"
import DefaultTheme from "vitepress/theme";
import "./brand.css";

export default {
  extends: DefaultTheme,
};
