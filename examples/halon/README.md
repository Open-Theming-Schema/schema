# Halon, as a token sheet

**Licence: GPL-3.0-or-later.** This folder holds the Halon style's token sheet, copied from the Halon style at
commit `61933b1e5722401339f96c0b2e964ea45c0fb323` (Halon's `halon/halon.otheme.json`). It is licensed
`GPL-3.0-or-later` (SPDX), as Halon's own licence file, [LICENSE](LICENSE) in this folder, and its package
metadata state. It is not covered by this repository's MIT licence. The rest of this repository is MIT.

[`halon.otheme.json`](halon.otheme.json) is the Halon style written as a token sheet for the Open Theming
Schema, version 0.1 (a draft).

Halon's own repository is the source of the values: <https://github.com/x-tech-laboratories/Halon>. This file is
an example copy, taken from its design guide (section 3), its GTK token files (`_tokens-light.css` and
`_tokens-dark.css`), its web tokens (`web/_tokens.css`) and its terminal palettes (`tilix/`). If the two
differ, Halon's repository is right.

## What it shows

- Roles with the same value in both schemes are in `base`. Roles that differ are in `light` and `dark`.
- Where Halon's token points at another, the sheet keeps an alias: `surface.navigation` is
  `{surface.secondary}`, `border.focus` is `{accent.default}`, and `chart.series.1` is `{accent.default}`.
  In the light scheme `shell.default` is `{surface.secondary}` and `shell.card` is `{surface.default}`; in the
  dark scheme they have their own colours.
- `surface.selected` and `accent.visited` are optional roles that have a fallback (spec section 3.3). Halon
  gives its own values. `surface.selected` is `{surface.navigation-hover}` in the light scheme and
  `{border.default}` in the dark scheme. `accent.visited` is `{badge-experimental}` in both schemes, so it has the
  violet of that token (`#7c3aed` light, `#a78bfa` dark). The white-blue example gives neither role and relies on
  the fallbacks.
- `text.on-navigation-hover` and `text.on-selected` are optional roles that have a fallback too. Halon gives
  neither, so a reader uses `text.heading`, the colour Halon gives active and selected labels. The white-blue
  example gives both, as an alias of `{text.on-fill}`.
- `badge-experimental` is not a role of the schema. It is an extra token of this style, outside the schema's
  groups, to show rule 5: a reader that does not know it ignores it.

## Values taken from somewhere other than the GTK token files

- `status.info` is `#0369a1` (light) and `#38bdf8` (dark). Halon's GTK files have no info colour. Only the web
  tokens have it.
- `chart.series.2` to `chart.series.6` are from the web tokens. Halon has six series, so `chart.series.7` and
  `chart.series.8` are left out.
- The `terminal` colours are from the terminal palettes in `tilix/`. They match the table in section 3.8 of the
  design guide.
- `metrics` and `font` are from the web tokens. `font.interface` and `font.monospace` are the font lists of
  `--font-family-interface` and `--font-family-monospace`.
- The new metrics and font roles are from section 4.1 of the design guide: `--icon-button-size`, `--frame-height`
  (as `metrics.title-bar.height`), `--border-width`, `--focus-ring-width`, `--duration-fast` and
  `--duration-slow`, the `--text-*` scale, `--line-height-ui` (as `font.line-height.interface`) and
  `--line-height-body`.
- `vendor.x-app.top-bar.height` (49px) is X-App's own value. It is not a schema role.

## Where Halon's sources disagree

- `surface.overlay`: Halon's sheet uses `rgba(15, 23, 42, 0.4)` in both schemes, as the web tokens do. The GTK
  files and the design guide say `0.45` (light) and `rgba(0, 0, 0, 0.6)` (dark). The sheet follows Halon's own
  sheet, which is the source.
- `shadow.*`: the web tokens draw `card` with a second, fainter layer. A sheet gives one colour per role, so
  only the first layer's colour is used. It matches the design guide.
- Halon's generated `tokens.json` rounds alpha to 8-bit hex (for example `0.45` is `#0f172a73`). This sheet uses
  the exact alpha from the CSS and the design guide.

## Left out

Every optional group of the schema has values in Halon, except `chart.series.7` and `chart.series.8` (see above).
`text.on-navigation-hover` and `text.on-selected` are left out on purpose: Halon relies on their fallback.
Halon tokens that have no role in the schema are kept as vendor tokens (for example the sidebar width, the table
sizes and the layers, under `vendor`) or are not in the sheet (`--row-selected` and the `--fill-*` colours).
