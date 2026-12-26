---
title: Docs site pitfalls
description: Browser quirks, styles, prerendering and links on the docs site
---

- **Safari and Firefox on macOS don't focus a clicked link,** and a `#fragment` jump to an unfocusable heading drops focus to the page. The sidebar rails focus the link on click, and again after the default action.
- **Safari before 17.4 lacks `checkVisibility({ visibilityProperty: true })`.** `isShown` reads client rects and the computed `visibility` instead.
- **Browsers claim most Ctrl+Shift letters,** like Ctrl+Shift+I for DevTools, so the sidebar shortcuts are Alt+Shift chords. Firefox gives Alt+Shift to the page's access keys.
- **A Tailwind utility on a shadcn component outranks every rule in the stylesheet's components layer.** Components pass the class `style.css` already draws that part of the site with.
- **`docs/api/index.html` would be served at `/docs/api/`,** so every link to `/docs/api` would answer with a 308. Prerendering keeps `autoSubfolderIndex: false`.
- **Prerender crawling renders a page again for every `#section` link.** Every path is listed instead, with `crawlLinks` off; discovery would miss the server routes and unlinked pages anyway.
- **Relative hrefs resolve inconsistently against extensionless URLs.** Links are absolute to `base`; set `DOCS_BASE` to deploy under a subpath.
- **`apps/docs/src/routeTree.gen.ts` is rewritten** by TanStack Router on every dev start and build, and `.tanstack/` holds its scratch files. The route tree is committed but skipped by Prettier, and `.tanstack/` is ignored by git; edit neither by hand.
