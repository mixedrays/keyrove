---
title: Build and deploy
description: How pages are prerendered, and how the site goes live
---

[apps/docs/vite-plugin-content.ts](../../apps/docs/vite-plugin-content.ts)
hands the content to the app as virtual modules: the sidebar and each page's
metadata in one, each page's rendered body in a chunk of its own, and the
generated files — the `.md` twins, `llms.txt`, the sitemap — in a third that
only the server routes under
[apps/docs/src/routes](../../apps/docs/src/routes) import. Markdown renders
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
[apps/docs/build/prerender.ts](../../apps/docs/build/prerender.ts) refuses any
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

[deploy-docs.yml](../../.github/workflows/deploy-docs.yml) deploys `main` each time the [Release workflow](../../.github/workflows/release.yml) finishes there, whether or not it released anything, so the site is built with the version the release just set. It can also be run by hand. It clones the full history, since the sitemap dates each page from the commit that last touched its source, runs `pnpm build`, and publishes `apps/docs/dist/client` to the `keyrove` Cloudflare Pages project with `--branch=main`, which makes it the live site rather than a preview.
