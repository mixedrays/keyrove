---
title: The docs site
description: How the docs site and its demos are built, and how its pages are written
---

`apps/docs` (`@mixedrays/keyrove-docs`) is a TanStack Start app, prerendered to static files that Cloudflare Pages serves. It holds the docs, the landing page, the live demos and the Markdown files agents read.

| Guide                                     | What's in it                                                         |
| ----------------------------------------- | -------------------------------------------------------------------- |
| [Site overview](overview.md)              | Running the site, its folders, and how it finds the library          |
| [Pages](pages.md)                         | Page files and their front matter, and the Markdown served to agents |
| [Live demos](demos.md)                    | How a page embeds a demo, and the parts a demo is made of            |
| [Styling the demos](demo-styling.md)      | How demos are styled, and what stays out of their markup             |
| [Look](look.md)                           | Colors, type and stylesheets                                         |
| [Documentation search](search.md)         | The search dialog and its index                                      |
| [Sidebar navigation](sidebar.md)          | Keyboard shortcuts and focus in the two sidebars                     |
| [UI components](components.md)            | shadcn/ui on Base UI, and which keyboard navigation is whose         |
| [Build and deploy](build.md)              | How pages are prerendered, and how the site goes live                |
| [Writing website docs](writing/README.md) | The website's writing style, page by page                            |
