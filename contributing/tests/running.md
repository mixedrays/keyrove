---
description: The commands, every kind of test at a glance, CI, and how to read a failure
---

# Running tests

## Before you run anything

- **No slots and no ports to set.** The unit suites run in jsdom or Node without a server, and the browser suite's server takes the next free port when its default is busy, so parallel worktrees run the plain commands.
- **Install Chromium once** for the browser suite: `pnpm --filter @mixedrays/keyrove exec playwright install chromium`.

Run from the repo root:

```sh
pnpm test           # Every workspace's tests: the library's unit suite, the docs' and the benchmark's.
pnpm test:watch     # The library's unit suite, in watch mode.
pnpm test:browser   # The browser suites, in headless Chromium: the library's, and React's on React 18 and 19.
pnpm typecheck      # Every workspace, tests included.
pnpm lint           # Formatting, with Prettier, and the contributing guides.
```

## At a glance

| Kind                                | Files                                               | Runs in                                                      |
| ----------------------------------- | --------------------------------------------------- | ------------------------------------------------------------ |
| [Unit](unit.md)                     | `packages/keyrove/src/__tests__/<module>/*.test.ts` | Vitest, in jsdom                                             |
| [Browser](browser.md)               | `packages/keyrove/browser/*.test.ts`                | Vitest's browser mode, with Playwright, in headless Chromium |
| [React](react.md)                   | `tests/react/*.test.tsx`                            | The same, once on React 18 and once on React 19              |
| [Docs](site.md)                     | `apps/docs/tests/*.test.ts`                         | Node's test runner                                           |
| [Benchmark](benchmark.md)           | `apps/bench/tests/*.test.ts`                        | Node's test runner                                           |
| [Types](#types-and-formatting)      | Every workspace, tests included                     | `tsc --noEmit`                                               |
| [Formatting](#types-and-formatting) | Every file Prettier doesn't ignore                  | Prettier                                                     |

## CI

[ci.yml](../../.github/workflows/ci.yml) runs the checks in [Validation](../validation.md) on every pull request into `main`, on Node 24, after `pnpm install --frozen-lockfile` and the Chromium install (`--with-deps --only-shell`). A newer push to the same branch cancels the run in progress.

Before cutting a release, release-it type-checks and tests the library again; see [Releasing](../releasing.md).

## Types and formatting

`pnpm typecheck` runs `tsc --noEmit` in every workspace. The library's config includes `browser/` and its Vite configs as well as `src/`, so every test is type-checked. `pnpm lint` runs `prettier --check` on the whole repo, and `pnpm format` rewrites what it flags.

`pnpm lint` also runs `scripts/check-contributing.mjs`, which checks the contributing guides against the [modular-docs](../../.agents/skills/modular-docs/SKILL.md) skill. It fails on a missing description, a link to a file or heading that doesn't exist, and an index that misses a file or shows another description for it. A file over the size limit gets a warning.

## Reading a failure

- **Vitest** prints the failing assertion with a diff, and exits non-zero. The browser suite takes no screenshots on failure, so rerun the one file to look at it alone.
- **Node's test runner** prints each failing test with its assertion and a summary, and exits non-zero.
- **Flakes.** Rerun the file alone a few times before changing anything: a failure under load isn't proof.
- **CI.** Each step of the run is one of the commands above, so the failing step's log names the command to run locally.

The suites write no files: no screenshots, traces or coverage.
