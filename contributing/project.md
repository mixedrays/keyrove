---
description: The packages in the repo, and where keyrove stands
---

# The project

This repository is a pnpm monorepo. Published packages live under `packages/`; the docs site and the benchmark, which are never published, live under `apps/`, and the React tests under `tests/`.

| Package                          | Path                                    | Description                                                                                                                                                            |
| -------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@mixedrays/keyrove`             | [packages/keyrove](../packages/keyrove) | The library, with no runtime dependencies. Published to npm. Its unit tests are in `src/__tests__` and run in jsdom; those that need a real browser are in `browser/`. |
| `@mixedrays/keyrove-docs`        | [apps/docs](../apps/docs)               | The docs site and landing page, which also serves the live demos and the agent Markdown (`.md` twins, `llms.txt`). Not published.                                      |
| `@mixedrays/keyrove-bench`       | [apps/bench](../apps/bench)             | The browser benchmark for keyrove's keydown handling, its UI and the recorded results. Not published.                                                                  |
| `@mixedrays/keyrove-react-tests` | [tests/react](../tests/react)           | Browser tests for the React wiring the docs show, run on React 18 and React 19. Not published. See [React tests](tests/react.md).                                      |

- `.github/workflows`: CI, the docs deploy and the release.
- `.agents`: the pr-creator agent and the `modular-docs`, `pr` and `unslop` skills. `.claude` links to them.

## Where things stand

keyrove 2.x is published on npm. `keyRove` handles lists, grids and trees from one keydown listener, with typeahead (`createTypeahead`), roving tab stops (`initRovingTabindex`, `followFocus`, `captureFocus`), nested roots and moves from code (`rove`) around it. Each feature has unit tests, browser tests where it needs real focus or layout, and an entry in the API reference; most have a docs example with a live demo. Finishing what exists comes before new features.
