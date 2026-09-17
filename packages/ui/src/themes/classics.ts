import { variant } from "./build";
import type { ThemeFamily } from "./types";

// Classic editor palettes, each authored for both modes. Values are the upstream
// hex codes. Where one misses the shipping bar (rules.ts), it's nudged in OKLCH
// lightness only (hue kept) and the comment records the official value and why.
export const CLASSIC_FAMILIES: ThemeFamily[] = [
  // Source: https://github.com/nordtheme/nord/blob/develop/src/nord.css
  {
    id: "nord",
    name: "Nord",
    group: "Classics",
    blurb: "Arctic blue-gray with frost-blue accents",
    dark: variant({
      bg: "#2e3440", // nord0
      raised: "#3b4252", // nord1
      subtle: "#4c566a", // nord3
      hover: "#434c5e", // nord2
      inset: "#242a36", // nord0 #2e3440 L−.04 (Polar Night has no step below nord0)
      fg: "#eceff4", // nord6 (was nord4) — Snow Storm's brightest text, a tier above muted
      muted: "#c5cbd5", // nord4 #d8dee9 L−.06 toward the ground, for 4.5:1 on subtle (Polar Night has no mid-tone text)
      faint: "#818faa", // nord3 bright (nordtheme/vim comment color) #616e88 → L+.11 for 3:1 on bg/raised
      border: "#434c5e", // nord2
      borderStrong: "#616e88", // nord3 bright (nordtheme/vim comment color; was nord3) — border-strong needs 1.4:1 on raised
      accent: "#88c0d0", // nord8
      accentHover: "#98d0e0", // derived: accent L+.05 (no official hover step)
      accentFg: "#88c0d0", // nord8
      onAccent: "#2e3440", // nord0
      success: "#a3be8c", // nord14
      warning: "#ebcb8b", // nord13
      error: "#d2727a", // nord11 #bf616a → L+.055 for 3:1 on raised
      info: "#81a1c1", // nord9
      series: ["#88c0d0", "#a3be8c", "#ebcb8b", "#d08770", "#b48ead", "#bf616a", "#81a1c1", "#8fbcbb"], // nord8, nord14, nord13, nord12, nord15, nord11, nord9, nord7
      gradient: ["#88c0d0", "#81a1c1", "#5e81ac"], // nord8, nord9, nord10
    }),
    light: variant({
      bg: "#e5e9f0", // nord5
      raised: "#eceff4", // nord6
      subtle: "#d8dee9", // nord4
      hover: "#ced4df", // nord4 #d8dee9 L−.03 (a step below the subtle wash)
      inset: "#d8dee9", // nord4
      fg: "#2e3440", // nord0
      muted: "#4c566a", // nord3
      faint: "#737e94", // nord3 #4c566a L+.14 toward the ground (Snow Storm has no placeholder gray)
      border: "#d8dee9", // nord4
      borderStrong: "rgba(76, 86, 106, 0.35)", // nord3 at 35%
      accent: "#4c6e98", // nord10 #5e81ac → L−.065 for 4.5:1 under onAccent text
      accentHover: "#3e6089", // derived: accent L−.05 (no official hover step)
      accentFg: "#496b95", // nord10 #5e81ac → L−.075 for 4.5:1 on bg/raised
      onAccent: "#eceff4", // nord6
      success: "#738c5c", // nord14 #a3be8c → L−.16 for 3:1 on bg/raised
      warning: "#9f8143", // nord13 #ebcb8b → L−.235 for 3:1 on bg/raised
      error: "#bf616a", // nord11
      info: "#568d9c", // nord8 #88c0d0 → L−.165 for 3:1 on bg/raised
      series: [
        "#4c6e98", // accent
        "#738c5c", // nord14 #a3be8c → L−.16 for 3:1 on bg
        "#9f8143", // nord13 #ebcb8b → L−.235 for 3:1 on bg
        "#ba735d", // nord12 #d08770 → L−.065 for 3:1 on bg
        "#9e7997", // nord15 #b48ead → L−.07 for 3:1 on bg
        "#bf616a", // nord11
        "#568d9c", // nord8 #88c0d0 → L−.165 for 3:1 on bg
        "#628d8d", // nord7 #8fbcbb → L−.15 for 3:1 on bg
      ],
      gradient: ["#5e81ac", "#81a1c1", "#88c0d0"], // nord10, nord9, nord8
    }),
  },
  // Source: https://draculatheme.com/spec
  {
    id: "dracula",
    name: "Dracula",
    group: "Classics",
    blurb: "Blue-violet night with purple, pink, and neon green accents",
    dark: variant({
      bg: "#282a36", // Background
      raised: "#343746", // Background Light
      subtle: "#44475a", // Selection
      hover: "#424450", // Background Lighter
      inset: "#21222c", // Background Dark
      fg: "#f8f8f2", // Foreground
      muted: "#a3b5ec", // Comment #6272a4 → L+.22 for 4.5:1 on subtle
      faint: "#7081b4", // Comment #6272a4 → L+.05 for 3:1 on raised
      border: "rgba(98, 114, 164, 0.3)", // Current Line #6272a4 at 30% (spec: borders use Current Line)
      borderStrong: "rgba(98, 114, 164, 0.6)", // Current Line #6272a4 at 60%
      accent: "#bd93f9", // Purple
      accentHover: "#d6acff", // AnsiBrightBlue (bright purple)
      accentFg: "#bd93f9", // Purple
      onAccent: "#282a36", // Background
      success: "#50fa7b", // Green
      warning: "#ffb86c", // Orange (spec: warnings use orange)
      error: "#ff5555", // Red
      info: "#8be9fd", // Cyan
      series: ["#bd93f9", "#ff79c6", "#8be9fd", "#50fa7b", "#ffb86c", "#f1fa8c", "#ff5555", "#6272a4"], // Purple, Pink, Cyan, Green, Orange, Yellow, Red, Comment
      gradient: ["#bd93f9", "#ff79c6", "#ff5555"], // Purple, Pink, Red
    }),
    light: variant({
      bg: "#fffbeb", // Background
      raised: "#fffbeb", // Background
      subtle: "#ece9df", // Background Lighter
      hover: "#dedccf", // Background Light
      inset: "#efeddc", // Floating interactive elements
      fg: "#1f1f1f", // Foreground
      muted: "#6c664b", // Comment
      faint: "#918b6e", // Comment #6c664b L+.126 toward the ground (Alucard has no placeholder tone)
      border: "rgba(108, 102, 75, 0.25)", // Current Line #6c664b at 25%
      borderStrong: "rgba(108, 102, 75, 0.5)", // Current Line #6c664b at 50%
      accent: "#644ac9", // Purple
      accentHover: "#573ab8", // derived: accent L−.05 (no official hover step)
      accentFg: "#644ac9", // Purple
      onAccent: "#fffbeb", // Background
      success: "#14710a", // Green
      warning: "#846e15", // Yellow (orange sits within 30° of red)
      error: "#cb3a2a", // Red
      info: "#036a96", // Cyan
      series: ["#644ac9", "#a3144d", "#036a96", "#14710a", "#a34d14", "#846e15", "#cb3a2a", "#0081d6"], // Purple, Pink, Cyan, Green, Orange, Yellow, Red, Functional Cyan (Comment reads as Yellow here)
      gradient: ["#644ac9", "#a3144d", "#cb3a2a"], // Purple, Pink, Red
    }),
  },
  // Source: https://github.com/altercation/solarized/blob/master/README.md
  {
    id: "solarized",
    name: "Solarized",
    group: "Classics",
    blurb: "Deep teal and warm cream grounds with blue accents",
    dark: variant({
      bg: "#002b36", // base03
      raised: "#073642", // base02
      subtle: "#184350", // base02 #073642 L+.05 (Solarized has two ground tones)
      hover: "#113e4a", // base02 #073642 L+.03 (Solarized has two ground tones)
      inset: "#00232d", // base03 #002b36 L−.03 (Solarized has two ground tones)
      fg: "#eee8d5", // base2 (ANSI white; was base1 #93a1a1 L+.09) — a tier above muted
      muted: "#9badaf", // base0 #839496 → L+.08 for 4.5:1 on subtle
      faint: "#687e85", // base01 #586e75 → L+.055 for 3:1 on bg/raised
      border: "rgba(147, 161, 161, 0.14)", // base1 at 14%
      borderStrong: "rgba(147, 161, 161, 0.28)", // base1 at 28%
      accent: "#3093da", // blue #268bd2 → L+.025 for 4.5:1 under onAccent text
      accentHover: "#43a3eb", // derived: accent L+.05 (no official hover step)
      accentFg: "#3f9fe8", // blue #268bd2 → L+.065 for 4.5:1 on bg/raised
      onAccent: "#002b36", // base03
      success: "#859900", // green
      warning: "#b58900", // yellow
      error: "#e33a35", // red #dc322f → L+.02 for 3:1 on raised
      info: "#2aa198", // cyan
      series: [
        "#3093da", // accent
        "#859900", // green
        "#cb4b16", // orange
        "#6c71c4", // violet
        "#b58900", // yellow
        "#d33682", // magenta
        "#2aa198", // cyan
        "#dc322f", // red
      ],
      gradient: ["#268bd2", "#6c71c4", "#d33682"], // blue, violet, magenta
    }),
    light: variant({
      bg: "#fdf6e3", // base3
      raised: "#fdf6e3", // base3
      subtle: "#eee8d5", // base2
      hover: "#e4decb", // base2 #eee8d5 L−.03 (Solarized has two ground tones)
      inset: "#eee8d5", // base2
      fg: "#073642", // base02 (ANSI black; was base01 #586e75 L−.06) — a tier above muted
      muted: "#576c74", // base00 #657b83 → L−.05 for 4.5:1 on subtle/inset
      faint: "#829090", // base1 #93a1a1 → L−.055 for 3:1 on bg/raised
      border: "rgba(88, 110, 117, 0.16)", // base01 at 16%
      borderStrong: "rgba(88, 110, 117, 0.32)", // base01 at 32%
      accent: "#0075ba", // blue #268bd2 → L−.07 for 4.5:1 under onAccent text
      accentHover: "#0066a3", // derived: accent L−.05 (no official hover step)
      accentFg: "#0075ba", // blue #268bd2 → L−.07 for 4.5:1 on bg/raised
      onAccent: "#fdf6e3", // base3
      success: "#849700", // green #859900 → L−.005 for 3:1 on bg/raised
      warning: "#b38800", // yellow #b58900 → L−.005 for 3:1 on bg/raised
      error: "#dc322f", // red
      info: "#259e95", // cyan #2aa198 → L−.01 for 3:1 on bg/raised
      series: [
        "#0075ba", // accent
        "#849700", // green #859900 → L−.005 for 3:1 on bg
        "#cb4b16", // orange
        "#6c71c4", // violet
        "#b38800", // yellow #b58900 → L−.005 for 3:1 on bg
        "#d33682", // magenta
        "#259e95", // cyan #2aa198 → L−.01 for 3:1 on bg
        "#dc322f", // red
      ],
      gradient: ["#268bd2", "#6c71c4", "#d33682"], // blue, violet, magenta
    }),
  },
  // Source: https://github.com/morhetz/gruvbox/blob/master/colors/gruvbox.vim
  {
    id: "gruvbox",
    name: "Gruvbox",
    group: "Classics",
    blurb: "Warm retro browns and parchment with orange accents",
    dark: variant({
      bg: "#282828", // dark0
      raised: "#32302f", // dark0_soft
      subtle: "#504945", // dark2
      hover: "#3c3836", // dark1
      inset: "#1d2021", // dark0_hard
      fg: "#fbf1c7", // light0 (fg0; was light1) — keeps a tier above muted
      muted: "#d5c4a1", // light2 (was light4) — muted needs 4.5:1 on subtle
      faint: "#928374", // gray
      border: "#504945", // dark2
      borderStrong: "#665c54", // dark3
      accent: "#fe8019", // bright_orange
      accentHover: "#ff9b5c", // derived: accent L+.05 (no official hover step)
      accentFg: "#fe8019", // bright_orange
      onAccent: "#282828", // dark0
      success: "#8ec07c", // bright_aqua (bright_green sits within 30° of yellow)
      warning: "#fabd2f", // bright_yellow
      error: "#e03b30", // neutral_red (bright_red sits too close to the orange accent) #cc241d → L+.055 for 3:1 on bg/raised
      info: "#83a598", // bright_blue
      series: ["#fe8019", "#83a598", "#fabd2f", "#d3869b", "#b8bb26", "#8ec07c", "#fb4934", "#458588"], // bright_orange, bright_blue, bright_yellow, bright_purple, bright_green, bright_aqua, bright_red, neutral_blue
      gradient: ["#fe8019", "#fb4934", "#d3869b"], // bright_orange, bright_red, bright_purple
    }),
    light: variant({
      bg: "#fbf1c7", // light0
      raised: "#f9f5d7", // light0_hard
      subtle: "#f2e5bc", // light0_soft
      hover: "#ebdbb2", // light1
      inset: "#f2e5bc", // light0_soft
      fg: "#3c3836", // dark1
      muted: "#665c54", // dark3
      faint: "#928374", // gray
      border: "#d5c4a1", // light2
      borderStrong: "#bdae93", // light3
      accent: "#af3a03", // faded_orange
      accentHover: "#993100", // derived: accent L−.05 (no official hover step)
      accentFg: "#af3a03", // faded_orange
      onAccent: "#fbf1c7", // light0
      success: "#427b58", // faded_aqua (matches dark)
      warning: "#b57614", // faded_yellow
      error: "#fb4934", // bright_red (faded_red sits too close to the orange accent)
      info: "#076678", // faded_blue
      series: ["#af3a03", "#076678", "#b57614", "#8f3f71", "#79740e", "#427b58", "#9d0006", "#458588"], // faded_orange, faded_blue, faded_yellow, faded_purple, faded_green, faded_aqua, faded_red, neutral_blue
      gradient: ["#af3a03", "#9d0006", "#8f3f71"], // faded_orange, faded_red, faded_purple
    }),
  },
  // Source: https://github.com/catppuccin/palette/blob/main/palette.json
  {
    id: "catppuccin",
    name: "Catppuccin",
    group: "Classics",
    blurb: "Soft pastels on indigo-gray, with mauve accents",
    dark: variant({
      bg: "#1e1e2e", // base
      raised: "#313244", // surface0
      subtle: "#3d3f52", // surface1 #45475a → L−.03 for subtext0 muted 4.5:1 (surface1 itself leaves no room under text)
      hover: "#37384b", // surface0 #313244 → L+.025 (Mocha has no step between surface0 and surface1)
      inset: "#11111b", // crust
      fg: "#cdd6f4", // text
      muted: "#a6adc8", // subtext0
      faint: "#7f849c", // overlay1
      border: "#45475a", // surface1
      borderStrong: "#6c7086", // overlay0
      accent: "#cba6f7", // mauve
      accentHover: "#d9b9ff", // derived: accent L+.05 (no official hover step)
      accentFg: "#cba6f7", // mauve
      onAccent: "#1e1e2e", // base
      success: "#a6e3a1", // green
      warning: "#f9e2af", // yellow
      error: "#f38ba8", // red
      info: "#89b4fa", // blue
      series: ["#cba6f7", "#89b4fa", "#a6e3a1", "#fab387", "#f5c2e7", "#94e2d5", "#f9e2af", "#f38ba8"], // mauve, blue, green, peach, pink, teal, yellow, red
      gradient: ["#cba6f7", "#f5c2e7", "#eba0ac"], // mauve, pink, maroon
    }),
    light: variant({
      bg: "#eff1f5", // base
      raised: "#eff1f5", // base
      subtle: "#e6e9ef", // mantle
      hover: "#ccd0da", // surface0
      inset: "#e6e9ef", // mantle (was crust) — room for muted to sit a tier below text
      fg: "#4c4f69", // text
      muted: "#63667c", // subtext0 #6c6f85 → L−.03 for 4.5:1 on subtle/inset
      faint: "#888a9c", // overlay1 #8c8fa1 → L−.015 for 3:1 on bg/raised
      border: "#bcc0cc", // surface1
      borderStrong: "#9ca0b0", // overlay0
      accent: "#8839ef", // mauve
      accentHover: "#7a22dd", // derived: accent L−.05 (no official hover step)
      accentFg: "#8839ef", // mauve
      onAccent: "#eff1f5", // base
      success: "#3e9e29", // green #40a02b → L−.005 for 3:1 on bg/raised
      warning: "#c57a00", // yellow #df8e1d → L−.07 for 3:1 on bg/raised
      error: "#d20f39", // red
      info: "#1e66f5", // blue
      series: [
        "#8839ef", // accent (mauve)
        "#1e66f5", // blue
        "#3e9e29", // green #40a02b → L−.005 for 3:1 on bg
        "#ee5c00", // peach #fe640b → L−.035 for 3:1 on bg
        "#d260b4", // pink #ea76cb → L−.07 for 3:1 on bg
        "#179299", // teal
        "#c57a00", // yellow #df8e1d → L−.07 for 3:1 on bg
        "#d20f39", // red
      ],
      gradient: ["#8839ef", "#ea76cb", "#e64553"], // mauve, pink, maroon
    }),
  },
  // Source: https://github.com/rose-pine/palette/blob/main/palette.json (highlight tones: https://github.com/rose-pine/neovim/blob/main/lua/rose-pine/palette.lua)
  {
    id: "rose-pine",
    name: "Rosé Pine",
    group: "Classics",
    blurb: "Muted purple dusk with rose, iris, and foam accents",
    dark: variant({
      bg: "#191724", // base
      raised: "#1f1d2e", // surface
      subtle: "#403d52", // highlightMed
      hover: "#26233a", // overlay
      inset: "#16141f", // _nc (neovim inactive-window base)
      fg: "#e0def4", // text
      muted: "#aca8c7", // subtle #908caa → L+.09 for 4.5:1 on the highlightMed wash
      faint: "#6e6a86", // muted
      border: "#403d52", // highlightMed
      borderStrong: "#524f67", // highlightHigh
      accent: "#c4a7e7", // iris — the same accent family as Dawn, so the toggle keeps the button hue
      accentHover: "#d4b7f8", // derived: accent L+.05 (no official hover step)
      accentFg: "#c4a7e7", // iris (link color)
      onAccent: "#191724", // base
      success: "#31748f", // pine (the palette's ANSI green)
      warning: "#f6c177", // gold
      error: "#eb6f92", // love
      info: "#9ccfd8", // foam
      series: ["#c4a7e7", "#ebbcba", "#9ccfd8", "#f6c177", "#eb6f92", "#31748f", "#908caa", "#e0def4"], // iris, rose, foam, gold, love, pine, subtle, text
      gradient: ["#c4a7e7", "#eb6f92", "#ebbcba"], // iris, love, rose
    }),
    light: variant({
      bg: "#faf4ed", // base
      raised: "#fffaf3", // surface
      subtle: "#f4ede8", // highlightLow
      hover: "#f2e9e1", // overlay
      inset: "#f8f0e7", // _nc (neovim inactive-window base)
      fg: "#464261", // text
      muted: "#6d6987", // subtle #797593 → L−.04 for 4.5:1 on subtle/inset
      faint: "#908b9d", // muted #9893a5 → L−.025 for 3:1 on bg/raised
      border: "#dfdad9", // highlightMed
      borderStrong: "#cecacd", // highlightHigh
      accent: "#7d6795", // iris, as in the dark variant (rose would need L−.14 and then reads as love) #907aa9 → L−.065 for 4.5:1 under onAccent text
      accentHover: "#6e5986", // derived: accent L−.05 (no official hover step)
      accentFg: "#7d6795", // iris (link color) #907aa9 → L−.065 for 4.5:1 on bg/raised
      onAccent: "#faf4ed", // base
      success: "#286983", // pine (the palette's ANSI green)
      warning: "#c57d00", // gold #ea9d34 → L−.105 for 3:1 on bg/raised
      error: "#b4637a", // love
      info: "#56949f", // foam
      series: [
        "#7d6795", // accent
        "#ca7672", // rose #d7827e → L−.04 for 3:1 on bg
        "#56949f", // foam
        "#c57d00", // gold #ea9d34 → L−.105 for 3:1 on bg
        "#b4637a", // love
        "#286983", // pine
        "#464261", // text
        "#6d8f89", // leaf (neovim; subtle reads as iris here)
      ],
      gradient: ["#907aa9", "#d7827e", "#b4637a"], // iris, rose, love
    }),
  },
  // Source: https://github.com/folke/tokyonight.nvim/tree/main/extras/lua (tokyonight_night.lua, tokyonight_day.lua)
  {
    id: "tokyo-night",
    name: "Tokyo Night",
    group: "Classics",
    blurb: "Deep navy with neon blue and magenta accents",
    dark: variant({
      bg: "#1a1b26", // bg
      raised: "#292e42", // bg_highlight
      subtle: "#353b5a", // fg_gutter #3b4261 → L−.025 for muted 4.5:1 (bg_visual is hover)
      hover: "#283457", // bg_visual (the official step between bg_highlight and fg_gutter)
      inset: "#16161e", // bg_dark
      fg: "#c0caf5", // fg
      muted: "#a1a9ce", // fg_dark #a9b1d6 → L−.025 to sit a tier below fg (the palette pair is 1.31)
      faint: "#737aa2", // dark5
      border: "#3b4261", // fg_gutter
      borderStrong: "#545c7e", // dark3
      accent: "#7aa2f7", // blue
      accentHover: "#8db0ff", // terminal blue_bright
      accentFg: "#7aa2f7", // blue
      onAccent: "#16161e", // bg_dark
      success: "#9ece6a", // green
      warning: "#e0af68", // yellow
      error: "#db4b4b", // red1 (error)
      info: "#0db9d7", // blue2 (info)
      series: ["#7aa2f7", "#e0af68", "#9ece6a", "#1abc9c", "#bb9af7", "#9d7cd8", "#ff9e64", "#f7768e"], // blue, yellow, green, teal, magenta, purple, orange, red
      gradient: ["#7aa2f7", "#bb9af7", "#9d7cd8"], // blue, magenta, purple
    }),
    light: variant({
      bg: "#e1e2e7", // bg
      raised: "#e1e2e7", // bg
      subtle: "#d0d5e3", // bg_dark
      hover: "#c4c8da", // bg_highlight
      inset: "#d0d5e3", // bg_dark
      fg: "#1a3f9b", // fg #3760bf → L−.11 to stay a tier above muted
      muted: "#4a5995", // fg_dark #6172b0 → L−.085 for 4.5:1 on subtle/inset
      faint: "#68709a", // dark5
      border: "#b4b5b9", // border
      borderStrong: "#8990b3", // dark3
      accent: "#0761ca", // blue #2e7de9 → L−.09 for 4.5:1 under onAccent text
      accentHover: "#0053b2", // derived: accent L−.05 (no official hover step)
      accentFg: "#0761ca", // blue #2e7de9 → L−.09 for 4.5:1 on bg/raised
      onAccent: "#e1e2e7", // bg
      success: "#587539", // green
      warning: "#8c6c3e", // yellow
      error: "#c64343", // red1 (error)
      info: "#07879d", // blue2 (info)
      series: [
        "#0761ca", // accent
        "#8c6c3e", // yellow
        "#587539", // green
        "#118c74", // teal
        "#9854f1", // magenta
        "#7847bd", // purple
        "#b15c00", // orange
        "#f32764", // red #f52a65 → L−.005 for 3:1 on bg
      ],
      gradient: ["#2e7de9", "#9854f1", "#7847bd"], // blue, magenta, purple
    }),
  },
  // Source: https://github.com/atom/atom/tree/master/packages (one-dark-ui, one-light-ui, one-dark-syntax, one-light-syntax; LESS values resolved to hex)
  {
    id: "one",
    name: "One",
    group: "Classics",
    blurb: "Cool slate grays with bright blue accents",
    dark: variant({
      bg: "#282c34", // syntax-bg
      raised: "#31363f", // background-highlight
      subtle: "#3a3f4b", // background-selected
      hover: "#353b45", // level-1
      inset: "#21252b", // level-3
      fg: "#d7dae0", // text-color-highlight (was mono-1) — keeps a tier above muted
      muted: "#abb2bf", // mono-1 (was mono-2 #828997 L+.07) — muted needs 4.5:1 on subtle
      faint: "#79808e", // mono-3 #5c6370 → L+.10 for 3:1 on bg/raised
      border: "#181a1f", // ui-border
      borderStrong: "#4b5362", // scrollbar-color (was syntax-selection) — must read stronger than the dark ui-border on raised
      accent: "#568af2", // accent-color
      accentHover: "#759ef2", // accent-only-text-color
      accentFg: "#759ef2", // accent-only-text-color
      onAccent: "#001133", // accent-text-color
      success: "#98c379", // hue-4 (green)
      warning: "#e5c07b", // hue-6-2 (orange 2)
      error: "#e06c75", // hue-5 (red 1)
      info: "#56b6c2", // hue-1 (cyan; hue-2 blue sits on the accent)
      series: [
        "#568af2", // accent (accent-color)
        "#98c379", // hue-4
        "#e5c07b", // hue-6-2
        "#c678dd", // hue-3
        "#e06c75", // hue-5
        "#56b6c2", // hue-1
        "#d19a66", // hue-6
        "#c05247", // hue-5-2 #be5046 → L+.005 for 3:1 on bg
      ],
      gradient: ["#568af2", "#61afef", "#56b6c2"], // accent-color, hue-2, hue-1
    }),
    light: variant({
      bg: "#fafafa", // level-2
      raised: "#ffffff", // level-1
      subtle: "#eaeaeb", // level-3
      hover: "#e5e5e6", // background-highlight
      inset: "#eaeaeb", // level-3
      fg: "#383a42", // mono-1
      muted: "#666974", // mono-2 #696c77 → L−.01 for 4.5:1 on subtle/inset
      faint: "#8e8e90", // text-color-subtle
      border: "#dbdbdc", // ui-border
      borderStrong: "#a0a1a7", // mono-3
      accent: "#546be6", // accent-color #556de8 → L−.005 for 4.5:1 under onAccent text
      accentHover: "#304ee2", // accent-only-text-color
      accentFg: "#304ee2", // accent-only-text-color
      onAccent: "#ffffff", // accent-text-color
      success: "#50a14f", // hue-4 (green)
      warning: "#cb7701", // hue-6-2 (orange 2)
      error: "#e45649", // hue-5 (red 1)
      info: "#0184bc", // hue-1 (cyan; hue-2 blue sits on the accent)
      series: [
        "#546be6", // accent
        "#50a14f", // hue-4
        "#cb7701", // hue-6-2
        "#a626a4", // hue-3
        "#e45649", // hue-5
        "#0184bc", // hue-1
        "#ca1243", // hue-5-2
        "#696c77", // mono-2
      ],
      gradient: ["#556de8", "#4078f2", "#0184bc"], // accent-color, hue-2, hue-1
    }),
  },
  // Source: https://github.com/sainnhe/everforest/blob/master/autoload/everforest.vim
  {
    id: "everforest",
    name: "Everforest",
    group: "Classics",
    blurb: "Soft forest greens on gray-green and paper grounds",
    dark: variant({
      bg: "#272e33", // bg0 of the hard palette (was medium bg0) — the medium ramp is too light for grey2 muted
      raised: "#2e383c", // bg1 of the hard palette
      subtle: "#343f44", // bg1 (medium) — the lightest step where grey2 muted clears 4.5:1
      hover: "#333c43", // bg0 of the soft palette (between hard bg1 and medium bg1)
      inset: "#1e2326", // bg_dim of the hard palette
      fg: "#d3c6aa", // fg
      muted: "#9faba2", // grey2 #9da9a0 → L+.005 for 4.5:1 on subtle
      faint: "#859289", // grey1
      border: "#4f585e", // bg4
      borderStrong: "#56635f", // bg5
      accent: "#a7c080", // green
      accentHover: "#b7d08f", // derived: accent L+.05 (no official hover step)
      accentFg: "#a7c080", // green
      onAccent: "#2d353b", // bg0
      success: "#71ad80", // aqua (green is the accent) #83c092 → L−.06 to read apart from the green accent and blue info
      warning: "#dbbc7f", // yellow
      error: "#e67e80", // red
      info: "#7fbbb3", // blue
      series: ["#a7c080", "#7fbbb3", "#e69875", "#d699b6", "#dbbc7f", "#83c092", "#e67e80", "#9da9a0"], // green, blue, orange, purple, yellow, aqua, red, grey2
      gradient: ["#a7c080", "#83c092", "#7fbbb3"], // green, aqua, blue
    }),
    light: variant({
      bg: "#fdf6e3", // bg0
      raised: "#fdf6e3", // bg0
      subtle: "#f4f0d9", // bg1
      hover: "#efebd4", // bg2
      inset: "#f4f0d9", // bg1 (was bg_dim) — room for muted to sit nearer grey2
      fg: "#49565e", // fg #5c6a72 → L−.07 to stay a tier above muted
      muted: "#627061", // grey2 #829181 → L−.11 for 4.5:1 on subtle/inset
      faint: "#859183", // grey1 #939f91 → L−.045 for 3:1 on bg/raised
      border: "#e0dcc7", // bg4
      borderStrong: "#bdc3af", // bg5
      accent: "#687800", // green #8da101 → L−.13 for 3:1 on bg/raised, 4.5:1 under onAccent text
      accentHover: "#5b6900", // derived: accent L−.05 (no official hover step)
      accentFg: "#687800", // green #8da101 → L−.13 for 4.5:1 on bg/raised
      onAccent: "#fdf6e3", // bg0
      success: "#2a9f75", // aqua (green is the accent) #35a77c → L−.025 for 3:1 on bg/raised
      warning: "#ba8500", // yellow #dfa000 → L−.095 for 3:1 on bg/raised
      error: "#f85552", // red
      info: "#3a94c5", // blue
      series: [
        "#687800", // accent
        "#3a94c5", // blue
        "#e36d04", // orange #f57d26 → L−.05 for 3:1 on bg
        "#d863b4", // purple #df69ba → L−.02 for 3:1 on bg
        "#ba8500", // yellow #dfa000 → L−.095 for 3:1 on bg
        "#2a9f75", // aqua #35a77c → L−.025 for 3:1 on bg
        "#f85552", // red
        "#829181", // grey2
      ],
      gradient: ["#8da101", "#35a77c", "#3a94c5"], // green, aqua, blue
    }),
  },
  // Source: https://github.com/rebelot/kanagawa.nvim/blob/master/lua/kanagawa/colors.lua (role map: lua/kanagawa/themes.lua)
  {
    id: "kanagawa",
    name: "Kanagawa",
    group: "Classics",
    blurb: "Ink-dark indigo and washi paper with wave-blue accents",
    dark: variant({
      bg: "#1f1f28", // sumiInk3
      raised: "#2a2a37", // sumiInk4
      subtle: "#3a3a4a", // sumiInk5 #363646 L+.015 (Wave jumps from sumiInk5 to the sumiInk6 line color)
      hover: "#363646", // sumiInk5
      inset: "#16161d", // sumiInk0
      fg: "#dcd7ba", // fujiWhite
      muted: "#a6a69c", // dragonGray (was oldWhite) — oldWhite sits only 1.27 below fujiWhite; springViolet1 misses 4.5:1 on subtle
      faint: "#75746c", // fujiGray #727169 → L+.01 for 3:1 on raised
      border: "#363646", // sumiInk5
      borderStrong: "#54546d", // sumiInk6
      accent: "#7e9cd8", // crystalBlue
      accentHover: "#7fb4ca", // springBlue
      accentFg: "#7e9cd8", // crystalBlue
      onAccent: "#1f1f28", // sumiInk3
      success: "#98bb6c", // springGreen
      warning: "#ff9e3b", // roninYellow
      error: "#e82424", // samuraiRed
      info: "#658594", // dragonBlue
      series: ["#7e9cd8", "#98bb6c", "#e6c384", "#ffa066", "#d27e99", "#957fb8", "#7aa89f", "#e46876"], // crystalBlue, springGreen, carpYellow, surimiOrange, sakuraPink, oniViolet, waveAqua2, waveRed
      gradient: ["#7e9cd8", "#7fb4ca", "#7aa89f"], // crystalBlue, springBlue, waveAqua2
    }),
    light: variant({
      bg: "#f2ecbc", // lotusWhite3
      raised: "#f2ecbc", // lotusWhite3
      subtle: "#e7dba0", // lotusWhite4
      hover: "#e4d794", // lotusWhite5
      inset: "#e7dba0", // lotusWhite4 (was lotusWhite0) — room for muted to sit nearer lotusViolet2
      fg: "#43436c", // lotusInk2 (ui.fg_dim, the float/pmenu text; was lotusInk1) — keeps a tier above muted
      muted: "#655a7e", // lotusViolet2 #766b90 → L−.06 for 4.5:1 on subtle/inset
      faint: "#87867d", // lotusGray3 #8a8980 → L−.01 for 3:1 on bg/raised
      border: "#e4d794", // lotusWhite5
      borderStrong: "#a09cac", // lotusViolet1
      accent: "#4d699b", // lotusBlue4
      accentHover: "#3f5b8b", // derived: accent L−.05 (no official hover step)
      accentFg: "#4d699b", // lotusBlue4
      onAccent: "#f2ecbc", // lotusWhite3
      success: "#6f894e", // lotusGreen
      warning: "#c37300", // lotusOrange2 #e98a00 → L−.09 for 3:1 on bg/raised
      error: "#e82424", // lotusRed3
      info: "#5a7785", // lotusTeal3
      series: ["#4d699b", "#6f894e", "#77713f", "#cc6d00", "#b35b79", "#624c83", "#597b75", "#c84053"], // lotusBlue4, lotusGreen, lotusYellow, lotusOrange, lotusPink, lotusViolet4, lotusAqua, lotusRed
      gradient: ["#4d699b", "#6693bf", "#597b75"], // lotusBlue4, lotusTeal2, lotusAqua
    }),
  },
];
