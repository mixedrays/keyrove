---
title: Checking a page
description: What to check once a page is written
---

Read the page in order: can someone understand the function's purpose, use the example, and tell what happens next without unexplained names or repeated setup?

Then:

1. Review the diff for accuracy, repetition, broken references and unintended layout changes.
2. Run `pnpm exec prettier --check <changed files>` and `git diff --check`.
3. Build the site with `pnpm --filter @mixedrays/keyrove-docs build`, and check the edited pages' links and fragments against the generated HTML: `/docs/api` is emitted at `apps/docs/dist/client/docs/api.html`.
4. The build renders fenced code; it doesn't prove a snippet type-checks or works. Check changed snippets, and try changed demos in a browser.
5. Run `pnpm --filter @mixedrays/keyrove-docs test`. Don't add runtime tests for prose-only changes.
