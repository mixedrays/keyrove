---
title: React tests
description: The suite for the React wiring the docs show, on React 18 and 19
---

`tests/react`, the private package `@mixedrays/keyrove-react-tests`, checks what the docs promise React users, in a real browser: that `onFocus` and `onFocusCapture` both pass focus to `followFocus`; that the docs' React `Choices` recipe enters on Tab, moves with arrow keys and typeahead, keeps the stop through a re-render and repairs a removed one; and that a typeahead given options per call uses the latest render's. The library itself has no React dependency; this package has React 18 and React 19 under the aliases `react18`, `react-dom18`, `react19` and `react-dom19`.

Its `vitest.config.ts` runs every file in two projects, `react18` and `react19`, each aliasing `react` and `react-dom` to its version, and a test checks that each project runs the React it names. Like the docs site, it imports `@mixedrays/keyrove` from the library's source, not `dist`, so it needs no build. `testUtils.ts` renders each component after a `#before` button inside `act`, and unmounts it after each test.

`pnpm test:browser` runs it after the library's browser suite, so CI runs it too, with the same Chromium.

```sh
pnpm --filter @mixedrays/keyrove-react-tests test:browser                            # Both React versions.
pnpm --filter @mixedrays/keyrove-react-tests exec vitest run --project react18       # One version.
pnpm --filter @mixedrays/keyrove-react-tests exec vitest run focus.test.tsx          # One file.
```

Put a test here only when it needs React; a behavior of the library alone belongs in the unit or browser suite.
