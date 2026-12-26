---
title: Setup
description: What to install, and every script you can run
---

Requires [pnpm](https://pnpm.io) 10 and Node 22.21 or later.

```sh
pnpm install
pnpm dev
```

Run scripts from the repo root:

| Command               | Does                                                          |
| --------------------- | ------------------------------------------------------------- |
| `pnpm dev`            | Starts the docs site on a local dev server.                   |
| `pnpm test`           | Runs the test suite across the workspace.                     |
| `pnpm test:watch`     | Runs the library tests in watch mode.                         |
| `pnpm test:browser`   | Runs the browser tests, React's too, in headless Chromium.    |
| `pnpm lint`           | Checks formatting with Prettier, and the contributing guides. |
| `pnpm format`         | Rewrites files to Prettier style.                             |
| `pnpm build`          | Builds every package.                                         |
| `pnpm bench`          | Opens the benchmark UI to time `keyRove` in a browser.        |
| `pnpm bench:headless` | Times `keyRove` in headless Chrome and prints tables.         |
| `pnpm typecheck`      | Type-checks every package.                                    |
| `pnpm preview`        | Serves the built docs site.                                   |
| `pnpm publish:npm`    | Publishes the library to npm. See [Releasing](releasing.md).  |

The benchmark's method and recorded results are in [apps/bench](../apps/bench/README.md), with how to compare releases: `pnpm bench:headless -- --ref v2.1.0 --ref v2.2.0` benchmarks each tag and saves a report for it, and `pnpm bench` compares them side by side.

Any script can be aimed at one package with a filter:

```sh
pnpm --filter @mixedrays/keyrove test
pnpm --filter @mixedrays/keyrove-docs build
```
