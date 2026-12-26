---
title: Validation
description: Checks to run while you work and before a pull request
---

## While you work

Run `pnpm format`, `pnpm lint`, `pnpm typecheck` and the tests for the packages you touched: `pnpm --filter <package> test`.

## Before a pull request

Run all of these from the repo root, and again before merging into `develop`: CI runs them only on pull requests into `main`.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm test:browser                       # Needs Chromium installed once.
pnpm build
pnpm --filter @mixedrays/keyrove size   # Needs the build.
```

[Running tests](tests/running.md#before-you-run-anything) has the Chromium install, [Bundle size](tests/bundle-size.md) explains the size check, and [Tests](tests/README.md) lists each suite, with the command for a single file.

## Reading the result

- **Check the exit code, not the output,** with `echo $?` or `&& echo passed`. `pnpm typecheck | grep "error TS"` prints nothing when pnpm fails before TypeScript runs.
- **Rerun only what failed.** See [Reading a failure](tests/running.md#reading-a-failure).
