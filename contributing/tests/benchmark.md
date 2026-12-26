---
title: Benchmark tests
description: The benchmark's suite, and what it checks
---

`apps/bench/tests/*.test.ts`, run by Node's test runner: `withChrome` removes Chrome's profile only once Chrome has finished writing it, and kills a Chrome that doesn't exit in time (`chrome.test.ts`), and the recorded results stay consistent with what a run records (`results.test.ts`).

```sh
pnpm --filter @mixedrays/keyrove-bench test
```

The benchmark itself, `pnpm bench` and `pnpm bench:headless`, measures rather than tests; see [apps/bench](../../apps/bench/README.md).
