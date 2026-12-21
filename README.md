# Open Theming Schema

A schema for themes: it says which tokens a theme has and what each one means, so that one token sheet can
theme many different programs.

**Status: early draft.** Nothing here is stable yet, and there is no released version.

## What it is

A *style* is a look: a design guide and a token sheet. A *token sheet* gives a value to every token the schema
names, such as the colour behind a sidebar, the colour of a selected row, the height of a control or the radius
of a corner.

Anything that draws an interface can read a sheet and follow it: a toolkit theme, an editor theme, an
application's own theming engine. A reader that follows the schema can take any style written to it.

## How it relates to the design tokens format

A token sheet is a file in the Design Tokens Community Group format, version 2025.10
(<https://www.designtokens.org/>). That format says how a token file is written: JSON, a `$value` and a `$type`
for each token, references between tokens, and sets such as light and dark.

It does not say which tokens a theme has. That vocabulary is what this schema adds:

| Layer | Defined by |
| --- | --- |
| How a token file is written | the Design Tokens Community Group format |
| Which tokens a theme has, what each means, the shared scale for metrics, and the rules a reader follows | this schema |

The schema does not change or extend the file format. This project is not affiliated with or endorsed by the
Design Tokens Community Group or the W3C.

## Rules for readers (draft)

- A sheet says which version of the schema it is written to, and a reader says which versions it reads.
- A reader ignores a token it does not know, and uses its own default for a token a sheet leaves out.
- A sheet is one self-contained file.

## What is here

- [`spec/0.1.md`](spec/0.1.md): the written specification, version 0.1 (a draft).
- [`schema/0.1/roles.json`](schema/0.1/roles.json): every role as data: its path, type, whether it is core, its
  group and its meaning. The tests read this file.
- [`examples/halon`](examples/halon): the Halon style as a token sheet. It is GPL-3.0-or-later and belongs to the Halon style.
- [`examples/white-blue`](examples/white-blue): a second example, from the Joplin "White Theme". It is MIT. It is a work in
  progress.
- [`tests`](tests): run `npm test` (Node 24 or later, no dependencies). They check that the examples follow the
  spec and that the spec mentions every role.

## Related

- [generator](https://github.com/Open-Theming-Schema/generator): turns a token sheet into themes for desktop
  toolkits and programs.

## How this is built

This project is written with the help of AI coding tools, under the direction of its maintainer, and is checked
by tests. Commits say so in an `Assisted-by:` trailer.

## Licence

[MIT](LICENSE), with one exception: everything here is MIT except [`examples/halon/`](examples/halon), which is
GPL-3.0-or-later and belongs to the Halon style. It has its own [LICENSE](examples/halon/LICENSE). The
[white-blue example](examples/white-blue) is MIT.
