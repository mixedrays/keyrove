# The docs site

`apps/docs` (`@mixedrays/keyrove-docs`) is a TanStack Start app, prerendered to static files that Cloudflare Pages serves. It holds the docs, the landing page, the live demos and the Markdown files agents read.

## Running it

- `pnpm dev` starts the docs on a Vite dev server and opens it in the browser. Vite takes the next free port when its default is busy. Library edits hot-reload (see [Resolving the library](#resolving-the-library)), and Markdown edits reload the page, search included.
- `pnpm build` prerenders the site into `apps/docs/dist/client`, and `pnpm preview` serves that build.
- `pnpm --filter @mixedrays/keyrove-docs test` runs the docs tests in `apps/docs/tests` with Node's test runner: content, demos, page rendering, placeholders, plain text, search and site addresses. They need no server.

## Layout

- `apps/docs/content/`: every page as one Markdown file. `index.md` is the landing page, `404.md` the not-found page, `docs/` the guide and reference, `docs/examples/` the examples, and `_demos/` the demo fragments.
- `apps/docs/build/`: the content pipeline, which runs in dev and in the build: pages and navigation (`content.ts`), Markdown (`markdown.ts`, `page-render.ts`), demos (`demos.ts`, `demo-definitions.ts`), placeholders (`placeholders.ts`), the search index (`search.ts`), `llms.txt` (`plaintext.ts`), URLs (`addresses.ts`), the head and structured data, and page dates from git (`git.ts`).
- `apps/docs/src/`: the app: routes, components, stylesheets, and the browser side of the demos (`demos.ts`, `readout.ts`).
- `apps/docs/vite-plugin-content.ts`: hands the content to the app (see [Build](#build)).

## Pages

Every page is one markdown file under
[apps/docs/content](../apps/docs/content), and its path is its URL:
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
- **Interactive parts are placeholders:** a `data-*` attribute or class the page writes and the app swaps for a component (a demo, code tabs, a copy button). [build/placeholders.ts](../apps/docs/build/placeholders.ts) is the one list both the build and the browser read, so a new one goes there.
- **The API reference is written by hand** in `content/docs/api.md`; see the [API guide](api-guide.md#8-docs-and-jsdoc).

## Live demos

A content file embeds a demo with a placeholder that names it and labels its
panel:

````md
<div data-demo="loop" data-demo-label="account menu"></div>

```ts
import { keyRove } from '@mixedrays/keyrove';

const menu = document.querySelector('#account-menu');
menu.addEventListener('keydown', (e) => keyRove(e));
```
````

A demo is two things, both named after it: its markup, one file under
[apps/docs/content/_demos](../apps/docs/content/_demos), and its entry in
[apps/docs/build/demo-definitions.ts](../apps/docs/build/demo-definitions.ts),
which declares what it adds to navigation — group options, extra handlers
such as typeahead, decorative icons and the on-screen keys (`keypad`). A
fragment without an entry, or an entry without a fragment, fails the docs tests.

[apps/docs/build/demos.ts](../apps/docs/build/demos.ts) stamps the
fragment into the page twice, once as live elements and once as the source
block under them, so the two cannot drift. Repeated items wrapped in
`<!-- fold -->` … `<!-- /fold -->` still run but collapse to one comment in the
source block, which keeps a 24-item list from costing 24 lines of a page that
is also served as markdown.

The panel includes a live preview, a single-line readout, and tabs for the
fragment's HTML and the adjacent code blocks. It is graphite in both themes
(see [Look](#look)) and keeps long code blocks scrollable. Layout the demo needs but the
library does not teach — the grid's columns, the long list's scroll box — goes
in `data-demo-class` on the placeholder rather than in the fragment, so what a
reader copies is markup they can paste as-is. The attributes go in any order;
a placeholder the build cannot read fails it.

[apps/docs/src/demos.ts](../apps/docs/src/demos.ts) wires the behaviour
markup cannot carry: the keydown listener and the extras the entry lists.
[apps/docs/src/readout.ts](../apps/docs/src/readout.ts) writes the
readout, for the panels and the landing page's hero alike. React draws the
panel around a demo, with its code tabs and copy button, but leaves the live
preview as the fragment's own markup, which keyrove rearranges as keys are
pressed.

[demo-panel.css](../apps/docs/src/demo-panel.css) owns the shared presentation;
the embedding page owns column widths and spacing. No hero or landing classes
are required. Code-only examples can use a
`<div class="demo-panel demo-panel--code">` around adjacent fenced blocks,
with blank lines between the wrapper and the fences.

Demos render in the page, not in an iframe, so focus and Tab behave as they do in an app. Code renders through Shiki at build time, in one theme. How to style a demo is in [examples.md](examples.md).

## Look

- **Demos and code blocks are graphite** in both themes, with an indigo focus. Inline code follows the page's theme. The landing page's closing panel is the only other graphite surface.
- **Colors are tokens** in [style.css](../apps/docs/src/style.css): `--page`, `--raised`, `--sunk`, `--ink`, `--body`, `--muted`, `--rule`, `--accent` and a few more, each with a utility such as `text-muted`. They have a light, a dark and a graphite value, so a rule needs no `dark:` pair. The benchmark's stylesheet uses them too.
- **Text colors keep a contrast of at least 4.5:1** on `--page`, `--raised` and `--sunk`. Check it when you change a token.
- **One typeface,** a trimmed Mona Sans in [src/fonts](../apps/docs/src/fonts). Its license reserves the name "Mona", so the file is called Keyrove Sans. Large headings use the `type-display` utility, which is wider and lighter. Code uses the reader's own monospace font.
- **Code colors** are Shiki's `github-dark`, in both page themes.
- **Lines separate things, not boxes.** Prefer a `border-rule` line to another card, and no color beyond the tokens.
- **Styles are split by area:** `style.css` for tokens and the page frame, `prose.css` for Markdown and code, `demo-panel.css` for demos and `landing.css` for the landing page.

## Documentation search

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

## Sidebar navigation

Both sidebars use keyrove for roving focus and looping arrow navigation.
`Alt+Shift+E` (`Option+Shift+E` on macOS) focuses the left navigation;
`Alt+Shift+O` focuses the visible "On this page" sidebar. They are Alt+Shift
chords because browsers reserve most Ctrl/Cmd+Shift letters (`Ctrl+Shift+I`
opens DevTools). The shortcuts use `focusKeys` to return to each group's tab
stop. The left group starts on the current page; the right one follows the
active section while focus is outside it.
The left shortcut opens the mobile drawer when needed; shortcuts leave an
open search dialog alone. The drawer is a Base UI sheet: it exists only while
open, traps focus while it is, and opens on the current page's link. Each
sidebar shows its shortcut beside its first heading on hover, and the arrow
keys as well while keyboard focus is inside it.

## UI components

The site is a [TanStack Start](https://tanstack.com/start) app, and its UI
components are [shadcn/ui](https://ui.shadcn.com) on
[Base UI](https://base-ui.com) primitives, in
[apps/docs/src/components/ui](../apps/docs/src/components/ui). They keep
shadcn's API but not its styles: each passes the class style.css already draws
that part of the site with, since a Tailwind utility on the component would
outrank every rule in the stylesheet's components layer. `components.json`
is set up for the shadcn CLI, so `pnpm dlx shadcn@latest add <component>`
works from `apps/docs`.

Keyboard navigation is split by who has it built in. Base UI owns it where its
component does — the code tabs and the landing page's pattern tabs, the search
results, the dialog's and drawer's focus trap. keyrove owns everything Base UI
has no component for: the sidebar and "On this page" rails, the 404's links,
the landing hero and every demo.

## Markdown for agents

Appending `.md` to any URL returns that page as markdown — `/docs/api` renders
the API reference, `/docs/api.md` returns its source — and
[`/llms.txt`](https://llmstxt.org) indexes the lot. `/llms-full.txt` is every
page `llms.txt` lists, in full, in one file. All of them are generated from the
same content, in dev and in the build, so they cannot drift from the rendered
pages.

The served markdown is not the file verbatim: frontmatter is site plumbing, so
it is replaced by the `title` as an H1 and the `description` as a blockquote,
leaving a document that stands on its own when fetched in isolation.

## Build

[apps/docs/vite-plugin-content.ts](../apps/docs/vite-plugin-content.ts)
hands the content to the app as virtual modules: the sidebar and each page's
metadata in one, each page's rendered body in a chunk of its own, and the
generated files — the `.md` twins, `llms.txt`, the sitemap — in a third that
only the server routes under
[apps/docs/src/routes](../apps/docs/src/routes) import. Markdown renders
through the same code in dev and in the build. A page's body reaches the
browser as a tree of elements built at build time rather than as HTML, so
there is no HTML parser in the bundle and nothing for hydration to disagree
about.

`pnpm build` prerenders every page, every `.md` twin and every generated file
into `dist/client`, which is what Cloudflare Pages serves; nothing runs on a
server. The first page a reader opens is that HTML. Following a link from there
swaps the page in place, loading only that page's chunk — hovering the link
starts the download.

A page that fails to render fails the build, naming the page; the render error
is logged above it. An error inside a Suspense boundary doesn't fail the
response — React leaves the boundary for the browser to render and the page
still answers 200 — so
[apps/docs/build/prerender.ts](../apps/docs/build/prerender.ts) refuses any
prerendered page that holds React's marker for an errored boundary,
`<!--$!-->`. An error outside every boundary fails the response, and
`failOnError` stops the build.

Pages are emitted as `dist/client/docs/api.html` and served at extensionless
URLs (`/docs/api`), which is what lets `.md` be appended. Cloudflare Pages
redirects `/docs/api/` there, so the URL that links, canonical tags and the
sitemap name answers directly. The not-found page is prerendered to
`404.html`, which Pages serves for any URL it has no file for; the router then
hydrates it as the page it was rendered as. Extensionless URLs rule out
relative asset paths, so links are absolute to `base` — set `DOCS_BASE` when
deploying to a subpath:

```sh
DOCS_BASE=/keyrove/ pnpm --filter @mixedrays/keyrove-docs build
```

`DOCS_SITE_URL` sets the origin used for the links in `llms.txt`.

## Deploy

[deploy-docs.yml](../.github/workflows/deploy-docs.yml) deploys `main` each time the [Release workflow](../.github/workflows/release.yml) finishes there, whether or not it released anything, so the site is built with the version the release just set. It can also be run by hand. It clones the full history, since the sitemap dates each page from the commit that last touched its source, runs `pnpm build`, and publishes `apps/docs/dist/client` to the `keyrove` Cloudflare Pages project with `--branch=main`, which makes it the live site rather than a preview.

## Resolving the library

The docs site aliases `@mixedrays/keyrove` to the library's TypeScript source
(see [apps/docs/vite.config.ts](../apps/docs/vite.config.ts)), so
`pnpm dev` hot-reloads library edits without a build step in between. The
published package still ships `dist` — nothing about its `exports` changes.

## Writing

Follow [Writing Website Docs](docs-writing.md) for prose, page scope, examples and captions.
