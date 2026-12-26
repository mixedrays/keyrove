---
title: Site overview
description: Running the site, its folders, and how it finds the library
---

## Running it

- `pnpm dev` starts the docs on a Vite dev server and opens it in the browser. Vite takes the next free port when its default is busy. Library edits hot-reload (see [Resolving the library](#resolving-the-library)), and Markdown edits reload the page, search included.
- `pnpm build` prerenders the site into `apps/docs/dist/client`, and `pnpm preview` serves that build.
- `pnpm --filter @mixedrays/keyrove-docs test` runs the docs tests in `apps/docs/tests` with Node's test runner: content, demos, page rendering, placeholders, plain text, search and site addresses. They need no server.

## Layout

- `apps/docs/content/`: every page as one Markdown file. `index.md` is the landing page, `404.md` the not-found page, `docs/` the guide and reference, `docs/examples/` the examples, and `_demos/` the demo fragments.
- `apps/docs/build/`: the content pipeline, which runs in dev and in the build: pages and navigation (`content.ts`), Markdown (`markdown.ts`, `page-render.ts`), demos (`demos.ts`, `demo-definitions.ts`), placeholders (`placeholders.ts`), the search index (`search.ts`), `llms.txt` (`plaintext.ts`), URLs (`addresses.ts`), the head and structured data, and page dates from git (`git.ts`).
- `apps/docs/src/`: the app: routes, components, stylesheets, and the browser side of the demos (`demos.ts`, `readout.ts`).
- `apps/docs/vite-plugin-content.ts`: hands the content to the app (see [Build](build.md)).

## Resolving the library

The docs site aliases `@mixedrays/keyrove` to the library's TypeScript source
(see [apps/docs/vite.config.ts](../../apps/docs/vite.config.ts)), so
`pnpm dev` hot-reloads library edits without a build step in between. The
published package still ships `dist` — nothing about its `exports` changes.
