---
title: Browser tests
description: The library's suite in headless Chromium, for focus, Tab order and layout
---

`pnpm test` runs the library's unit suite in jsdom, which has no layout, no Tab order and no notion of an element that refuses focus. `pnpm test:browser` covers that part of the contract in a real browser: a small suite under [packages/keyrove/browser](../../packages/keyrove/browser) that imports the library and drives it with real key presses and clicks. It checks that Tab and Shift+Tab enter, leave and return to a roving group, that nested groups keep their own stops, that navigation works in a shadow root, that a move passes over a hidden or inert target, leaving its stop alone, and that `cols: 'auto'` counts the columns of a grid or a wrapping layout.

It runs on Vitest's browser mode with Playwright, in headless Chromium, with its own config, `vitest.browser.config.ts`. `browser/testUtils.ts` mounts each fixture between a `#before` and an `#after` button, so Tab has somewhere to come from and go to, and presses keys through `userEvent`, the browser's own input pipeline.

```sh
pnpm test:browser                                                                                  # The whole suite.
pnpm --filter @mixedrays/keyrove exec vitest run --config vitest.browser.config.ts browser/wrapping.test.ts  # One file.
```

CI runs the suite on every pull request into `main`. Put a test there only when it needs a real browser; everything else belongs in the unit suite.
