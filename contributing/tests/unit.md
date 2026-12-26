---
title: Unit tests
description: The library's suite in jsdom
---

`packages/keyrove/src/__tests__/<module>/`, run by Vitest in jsdom, with no browser. One folder per module, split by topic as `<module>.<topic>.test.ts` (`keyRove.loop.test.ts`), with the folder's helpers in its `testUtils.ts`: `renderList` and `renderGrid` build a fixture, and `pressKey` dispatches a keydown. Helpers that several folders use are in `src/__tests__/testUtils.ts`: `activeId` reads the focused item, `named` gives a result's items by id, and `resetTestState` runs after each test.

jsdom has no layout, no Tab order and no element that refuses focus, so a test that needs one goes in the [browser suite](browser.md).

```sh
pnpm --filter @mixedrays/keyrove test                                                       # The whole suite.
pnpm --filter @mixedrays/keyrove exec vitest run src/__tests__/keyRove/keyRove.loop.test.ts  # One file.
pnpm --filter @mixedrays/keyrove exec vitest run -t 'wraps from the last item'               # Tests whose title matches.
```
