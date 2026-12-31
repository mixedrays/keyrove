---
description: Page files and their front matter, and the Markdown served to agents
---

# Pages

Every page is one markdown file under
[apps/docs/content](../../apps/docs/content), and its path is its URL:
`content/docs/examples/basic.md` is served at `/docs/examples/basic`. Adding a
page means adding a file — the sidebar, the "On this page" rail, the prev/next
pager, and `llms.txt` are all derived from what is on disk.

Frontmatter carries the little that cannot be inferred:

```yaml
---
# Live page: https://keyrove.pages.dev/docs/examples/basic
title: Basic list
description: One sentence, used as the page lead and in llms.txt.
keywords: [list, arrow keys] # JSON-LD keywords; optional
group: List and grid examples # sidebar section; omit to keep a page out of the nav
order: 10 # sorts within the group, and sorts the groups by their lowest
---
```

- **Every indexed page opens its frontmatter with `# Live page: https://keyrove.pages.dev/<route>`,** so a reader of the source on GitHub can reach the page. The docs tests check it.
- **`keywords` is a YAML list.** `keywords: grid, rtl` is one string, and fails the build.
- **Two optional keys:** `titleTag` sets the `<title>` verbatim, for the landing page, and `noindex: true` marks a page that isn't a destination, like the 404 body: `robots` gets `noindex`, and the site search and `llms.txt` leave it out.
- **Interactive parts are placeholders:** a `data-*` attribute or class the page writes and the app swaps for a component (a demo, code tabs, a copy button). [build/placeholders.ts](../../apps/docs/build/placeholders.ts) is the one list both the build and the browser read, so a new one goes there.
- **The API reference is written by hand** in `content/docs/api.md`; see the [API guide](../api/jsdoc.md).

## Markdown for agents

Appending `.md` to any URL returns that page as markdown — `/docs/api` renders
the API reference, `/docs/api.md` returns its source — and
[`/llms.txt`](https://llmstxt.org) indexes the lot. `/llms-full.txt` is every
page `llms.txt` lists, in full, in one file. All of them are generated from the
same content, in dev and in the build, so they cannot drift from the rendered
pages.

The served markdown is not the file verbatim: frontmatter is site plumbing, so
it is replaced by the `title` as an H1, the `description` as a blockquote and
the [library version the docs describe](../releasing.md#the-docs-version),
leaving a document that stands on its own when fetched in isolation.
`llms-full.txt` repeats that version with every page, since a reader may get
only a part of it.
