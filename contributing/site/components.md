---
title: UI components
description: shadcn/ui on Base UI, and which keyboard navigation is whose
---

The site is a [TanStack Start](https://tanstack.com/start) app, and its UI
components are [shadcn/ui](https://ui.shadcn.com) on
[Base UI](https://base-ui.com) primitives, in
[apps/docs/src/components/ui](../../apps/docs/src/components/ui). They keep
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
