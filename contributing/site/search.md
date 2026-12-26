---
title: Documentation search
description: The search dialog and its index
---

The header search button and `Cmd+K` / `Ctrl+K` open a dialog. The dialog's
code, MiniSearch and `search-index.json` load on first use. The index contains
docs page leads and individual sections, with heading IDs allocated by the
same parser as the rendered pages; landing and `noindex` pages are excluded.
Titles and headings rank above body matches, with prefix matching and typo
tolerance enabled.

The dialog is Base UI's, with its autocomplete inside: focus stays in the
box while the arrows move a highlight through the results, and Enter follows
the highlighted result — the first one until the reader moves it. Each result
is a link, so a modified click still opens it in a new tab.

The content plugin generates the index in development and production.
Markdown edits invalidate the development cache and reload the page,
including search. Run the search indexing tests with
`pnpm --filter @mixedrays/keyrove-docs test`.
