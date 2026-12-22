# White Blue, as a token sheet (work in progress)

[`white-blue.otheme.json`](white-blue.otheme.json) is a token sheet for the Open Theming Schema, version 0.1
(a draft). Its only source is the Joplin "White Theme" plugin, which is in the Halon repository
(<https://github.com/x-tech-laboratories/Halon>, folder `joplin-white`). This file is an example copy.

No colour here is invented. Every literal colour is one that the Joplin theme defines. Where the theme has no
colour for a core role, the role is an alias of the nearest role that has one. Those roles are listed under
"Not yet chosen", so a person can choose real values.

## The colours the Joplin theme defines

| Joplin colour | Value | Used for |
| --- | --- | --- |
| `--color-background` | `#ffffff` | every panel, the sidebar, the editor, the note list |
| `--color-text` | `#222222` | text |
| `--color-border` | `#ededed` | borders, the selected row, the sync button, tag chips |
| `--color-accent` | `#00acff` | icons, headings, hover fills, the highlight. It is the default of a setting, so a user can change it. |
| hover text | `#ffffff` | text on the hover fill. It is the background colour. |
| `--color-item-selected` | `#ededed` | defined, but not used by the theme's CSS |

The theme sets one font, `"Noto Sans", sans-serif`, and a list item height of 35px (a setting).

## How they map

| Role | Value | Why |
| --- | --- | --- |
| `surface.default` | `#ffffff` | the background |
| `surface.root`, `surface.secondary`, `surface.navigation` | alias of `surface.default` | the theme uses white for the sidebar and every panel ("no dark or gray sidebars") |
| `surface.navigation-hover` | alias of `accent.default` | a hovered item in the sidebar is filled with the accent |
| `text.body` | `#222222` | the text colour |
| `text.heading` | alias of `accent.default` | headings in notes and in the sidebar are drawn in the accent |
| `text.on-navigation` | alias of `text.body` | sidebar text at rest is the text colour |
| `text.on-fill` | `#ffffff` | the text on the accent hover fill |
| `text.on-navigation-hover` | alias of `text.on-fill` | the text on a hovered item is white, on the accent hover fill |
| `text.on-selected` | alias of `text.on-fill` | the sheet gives no `surface.selected`, so a selected row falls back to the hover fill, the accent, and its text is white like the text on that fill |
| `border.default` | `#ededed` | `--color-border` |
| `border.control` | `#8792a3` | not from the source themes, whose `--color-border` left an unchecked box near invisible on white (1.2:1); a blue-grey at about 3.2:1 |
| `accent.default` | `#00acff` | `--color-accent` |
| `metrics.row.height` | 35px | the default of the item height setting |
| `font.interface` | `Noto Sans`, `sans-serif` | the theme's font |

If `surface.selected` is given a light colour, such as the Joplin theme's `#ededed`, `text.on-selected` must be set
to a dark text colour, such as an alias of `text.body`: the white it is now cannot be read on a light grey (1.2:1
on `#ededed`). Leaving `text.on-selected` out does not help, because the specification's fallback for it is
`text.heading`, which in this sheet is the accent (2.1:1 on `#ededed`).

## Not yet chosen

The Joplin theme has no colour for these core roles. Each is an alias, so the sheet is complete. Choose a real
value for each.

| Role | Alias of |
| --- | --- |
| `surface.overlay` | `text.body` (an opaque colour, not a see-through one) |
| `text.secondary` | `text.body` |
| `text.tertiary` | `text.body` |
| `text.on-light` | `text.body` |
| `border.hover` | `border.default` |
| `border.focus` | `accent.default` |
| `accent.focus-ring` | `accent.default` (opaque, not see-through) |
| `status.success` | `accent.default` |
| `status.warning` | `accent.default` |
| `status.warning-text` | `accent.default` |
| `status.danger` | `accent.default` |
| `status.info` | `accent.default` |
| `shadow.base` | `text.body` |
| `shadow.card`, `shadow.item`, `shadow.tab`, `shadow.floating`, `shadow.modal` | `shadow.base` (opaque, not see-through) |

## Not in the sheet

- The theme has no dark scheme. The `dark` context is empty (`[]`), so the dark scheme is the same as the light
  scheme. The `light` context is empty too, because every role is in `base`.
- Optional groups other than `metrics.row.height`, `font.interface` and the two `text` roles above are left out: the theme defines no
  `shell`, `syntax`, `chart`, `terminal` colours, no spacing scale and no monospace font. The theme's font sizes
  (16px and 20px) and corner radii (5px and 3px) are not yet matched to roles, so they are not used.
- A reader takes the sixteen `terminal` colours from their fallbacks (specification section 3.3). Every `status`
  role and the accent are `#00acff` in this sheet, so red, green, yellow, blue, magenta and cyan all come out that
  blue, and black and white both come out `#222222`.
