---
title: Look
description: Colors, type and stylesheets
---

- **Demos and code blocks are graphite** in both themes, with an indigo focus. Inline code follows the page's theme. The landing page's closing panel is the only other graphite surface.
- **Colors are tokens** in [style.css](../../apps/docs/src/style.css): `--page`, `--raised`, `--sunk`, `--ink`, `--body`, `--muted`, `--rule`, `--accent` and a few more, each with a utility such as `text-muted`. They have a light, a dark and a graphite value, so a rule needs no `dark:` pair. The benchmark's stylesheet uses them too.
- **Text colors keep a contrast of at least 4.5:1** on `--page`, `--raised` and `--sunk`. Check it when you change a token.
- **One typeface,** a trimmed Mona Sans in [src/fonts](../../apps/docs/src/fonts). Its license reserves the name "Mona", so the file is called Keyrove Sans. Large headings use the `type-display` utility, which is wider and lighter. Code uses the reader's own monospace font.
- **Code colors** are Shiki's `github-dark`, in both page themes.
- **Lines separate things, not boxes.** Prefer a `border-rule` line to another card, and no color beyond the tokens.
- **Styles are split by area:** `style.css` for tokens and the page frame, `prose.css` for Markdown and code, `demo-panel.css` for demos and `landing.css` for the landing page.
