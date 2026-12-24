# Tests

A map of every test in the repo: what each kind covers, where it runs, and the exact command. CI is in `.github/workflows`.

## Before you run anything

- **No slots and no ports to set.** The unit suites run in jsdom or Node without a server, and the browser suite's server takes the next free port when its default is busy, so parallel worktrees run the plain commands.
- **Check the exit code, not the output.** `echo $?` after the command, or `&& echo passed`.
- **Install Chromium once** for the browser suite: `pnpm --filter @mixedrays/keyrove exec playwright install chromium`.

Run from the repo root:

```sh
pnpm test           # Every workspace's tests: the library's unit suite, the docs' and the benchmark's.
pnpm test:watch     # The library's unit suite, in watch mode.
pnpm test:browser   # The browser suites, in headless Chromium: the library's, and React's on React 18 and 19.
pnpm typecheck      # Every workspace, tests included.
pnpm lint           # Formatting, with Prettier.
```

## At a glance

| Kind                                | Files                                               | Runs in                                                      |
| ----------------------------------- | --------------------------------------------------- | ------------------------------------------------------------ |
| [Unit](#unit-tests)                 | `packages/keyrove/src/__tests__/<module>/*.test.ts` | Vitest, in jsdom                                             |
| [Browser](#browser-tests)           | `packages/keyrove/browser/*.test.ts`                | Vitest's browser mode, with Playwright, in headless Chromium |
| [React](#react-tests)               | `tests/react/*.test.tsx`                            | The same, once on React 18 and once on React 19              |
| [Docs](#docs-tests)                 | `apps/docs/tests/*.test.ts`                         | Node's test runner                                           |
| [Benchmark](#benchmark-tests)       | `apps/bench/tests/*.test.ts`                        | Node's test runner                                           |
| [Types](#types-and-formatting)      | Every workspace, tests included                     | `tsc --noEmit`                                               |
| [Formatting](#types-and-formatting) | Every file Prettier doesn't ignore                  | Prettier                                                     |

## CI

[ci.yml](../.github/workflows/ci.yml) runs on every pull request into `main`, on Node 24: `pnpm install --frozen-lockfile`, then `pnpm lint`, `pnpm typecheck`, `pnpm test`, the Chromium install (`--with-deps --only-shell`), `pnpm test:browser`, `pnpm build` and the [size check](#bundle-size). A newer push to the same branch cancels the run in progress.

Pull requests into `develop` run no CI, so run the same commands yourself before merging. Before cutting a release, release-it type-checks and tests the library again; see [releasing.md](releasing.md).

## Unit tests

`packages/keyrove/src/__tests__/<module>/`, run by Vitest in jsdom, with no browser. One folder per module, split by topic as `<module>.<topic>.test.ts` (`keyRove.loop.test.ts`), with the folder's helpers in its `testUtils.ts`: `renderList` and `renderGrid` build a fixture, and `pressKey` dispatches a keydown. Helpers that several folders use are in `src/__tests__/testUtils.ts`: `activeId` reads the focused item, `named` gives a result's items by id, and `resetTestState` runs after each test.

jsdom has no layout, no Tab order and no element that refuses focus, so a test that needs one goes in the [browser suite](#browser-tests).

```sh
pnpm --filter @mixedrays/keyrove test                                                       # The whole suite.
pnpm --filter @mixedrays/keyrove exec vitest run src/__tests__/keyRove/keyRove.loop.test.ts  # One file.
pnpm --filter @mixedrays/keyrove exec vitest run -t 'wraps from the last item'               # Tests whose title matches.
```

## Browser tests

`pnpm test` runs the library's unit suite in jsdom, which has no layout, no Tab order and no notion of an element that refuses focus. `pnpm test:browser` covers that part of the contract in a real browser: a small suite under [packages/keyrove/browser](../packages/keyrove/browser) that imports the library and drives it with real key presses and clicks. It checks that Tab and Shift+Tab enter, leave and return to a roving group, that nested groups keep their own stops, that navigation works in a shadow root, that a move passes over a hidden or inert target, leaving its stop alone, and that `cols: 'auto'` counts the columns of a grid or a wrapping layout.

It runs on Vitest's browser mode with Playwright, in headless Chromium, with its own config, `vitest.browser.config.ts`. `browser/testUtils.ts` mounts each fixture between a `#before` and an `#after` button, so Tab has somewhere to come from and go to, and presses keys through `userEvent`, the browser's own input pipeline.

```sh
pnpm test:browser                                                                                  # The whole suite.
pnpm --filter @mixedrays/keyrove exec vitest run --config vitest.browser.config.ts browser/wrapping.test.ts  # One file.
```

CI runs the suite on every pull request into `main`. Put a test there only when it needs a real browser; everything else belongs in the unit suite.

## React tests

`tests/react`, the private package `@mixedrays/keyrove-react-tests`, checks what the docs promise React users, in a real browser: that `onFocus` and `onFocusCapture` both pass focus to `followFocus`; that the docs' React `Choices` recipe enters on Tab, moves with arrow keys and typeahead, keeps the stop through a re-render and repairs a removed one; and that a typeahead given options per call uses the latest render's. The library itself has no React dependency; this package has React 18 and React 19 under the aliases `react18`, `react-dom18`, `react19` and `react-dom19`.

Its `vitest.config.ts` runs every file in two projects, `react18` and `react19`, each aliasing `react` and `react-dom` to its version, and a test checks that each project runs the React it names. Like the docs site, it imports `@mixedrays/keyrove` from the library's source, not `dist`, so it needs no build. `testUtils.ts` renders each component after a `#before` button inside `act`, and unmounts it after each test.

`pnpm test:browser` runs it after the library's browser suite, so CI runs it too, with the same Chromium.

```sh
pnpm --filter @mixedrays/keyrove-react-tests test:browser                            # Both React versions.
pnpm --filter @mixedrays/keyrove-react-tests exec vitest run --project react18       # One version.
pnpm --filter @mixedrays/keyrove-react-tests exec vitest run focus.test.tsx          # One file.
```

Put a test here only when it needs React; a behavior of the library alone belongs in the unit or browser suite.

## Docs tests

`apps/docs/tests/*.test.ts`, run by Node's test runner, which runs the TypeScript as it is. They import the build's modules directly, so they need no server and no browser. They check that:

- every site address and `.md` twin sits under the deploy base, and every link in `llms.txt` is absolute;
- every indexed page opens with its `# Live page:` comment, the landing hero shows the markup its list runs, and the examples overview links to every example;
- a demo placeholder expands whatever the order of its attributes, a malformed one fails the build, each demo has one definition, its live items wear the icons the definition names, and its panel has on-screen keys unless the definition leaves them out;
- every placeholder in the registry is used, and every `data-*` hook a page carries is one;
- code groups and copy buttons carry only what their components read, and a `.md` twin shows each demo as its source, without icons;
- the HTML tree keeps every child of an element as its own node, so a heading that ends in inline code renders;
- search sections keep prose and code, link to rendered headings, and the index finds API names, prefixes and typos;
- a prerendered page holding a Suspense boundary that errored fails the build.

```sh
pnpm --filter @mixedrays/keyrove-docs test                            # The whole suite.
cd apps/docs && node --test tests/search.test.ts                      # One file.
cd apps/docs && node --test --test-name-pattern='API names' tests/*.test.ts  # Tests whose title matches.
```

## Benchmark tests

`apps/bench/tests/*.test.ts`, run by Node's test runner: `withChrome` removes Chrome's profile only once Chrome has finished writing it, and kills a Chrome that doesn't exit in time (`chrome.test.ts`), and the recorded results stay consistent with what a run records (`results.test.ts`).

```sh
pnpm --filter @mixedrays/keyrove-bench test
```

The benchmark itself, `pnpm bench` and `pnpm bench:headless`, measures rather than tests; see [apps/bench](../apps/bench/README.md).

## Types and formatting

`pnpm typecheck` runs `tsc --noEmit` in every workspace. The library's config includes `browser/` and its Vite configs as well as `src/`, so every test is type-checked. `pnpm lint` runs `prettier --check` on the whole repo, and `pnpm format` rewrites what it flags.

## Bundle size

`pnpm --filter @mixedrays/keyrove size` bundles and minifies a few imports from the built `dist`, as an app would, and fails when one is over its limit in `packages/keyrove/scripts/check-size.mjs`. Run `pnpm build` first. When a change is worth its bytes, raise the limit in the same commit. When only the small imports grow, a top-level call is keeping code nobody imported; see [pitfalls.md](pitfalls.md).

## Reading a failure

- **Vitest** prints the failing assertion with a diff, and exits non-zero. The browser suite takes no screenshots on failure, so rerun the one file to look at it alone.
- **Node's test runner** prints each failing test with its assertion and a summary, and exits non-zero.
- **Flakes.** Rerun the file alone a few times before changing anything: a failure under load isn't proof.
- **CI.** Each step of the run is one of the commands above, so the failing step's log names the command to run locally.

The suites write no files: no screenshots, traces or coverage.
