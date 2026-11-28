# Contributing

Everything you need to work on keyrove, for people and agents alike. Start with the root [AGENTS.md](../AGENTS.md), then read what your task needs:

| File                               | What's in it                                                                         |
| ---------------------------------- | ------------------------------------------------------------------------------------ |
| [architecture.md](architecture.md) | The modules in the library and how a keypress becomes a move                         |
| [api-guide.md](api-guide.md)       | The API rules: names, attributes and options, key bindings, results, settled choices |
| [code.md](code.md)                 | How code is written, structured and reviewed                                         |
| [pitfalls.md](pitfalls.md)         | What cost real debugging time, by browser, test environment and tool                 |
| [docs-site.md](docs-site.md)       | How the docs site, demos and agent Markdown are built, and how docs are written      |
| [docs-writing.md](docs-writing.md) | The website's writing style, with current pages as references                        |
| [examples.md](examples.md)         | How the docs demos are styled                                                        |
| [releasing.md](releasing.md)       | The release workflow, publishing to npm and the docs version                         |
| [commits.md](commits.md)           | Conventional commits, and which types release what                                   |
| [tests.md](tests.md)               | Every kind of test, where it runs and the exact command                              |

## The repo

- `packages/keyrove`: the library, published as `@mixedrays/keyrove`, with no runtime dependencies. Its unit tests are in `src/__tests__` and run in jsdom; the tests that need a real browser are in `browser/`.
- `apps/docs`: the docs site and landing page, which also serves the live demos and the agent Markdown (`.md` twins, `llms.txt`).
- `apps/bench`: the browser benchmark for keyrove's keydown handling, its UI and the recorded results.
- `.agents`: the agents and skills for working on keyrove. `.claude` links to them.
- `.github/workflows`: CI, the docs deploy and the release.
- `.tmp/tasks`: the numbered task files the agents write and implement. Ignored by git.

## Where things stand

keyrove 2.x is published on npm. `keyRove` handles lists, grids and trees from one keydown listener, with typeahead (`createTypeahead`), roving tab stops (`initRovingTabindex`, `followFocus`), nested roots and moves from code (`rove`) around it. Each feature has unit tests, browser tests where it needs real focus or layout, and an entry in the API reference; most have a docs example with a live demo. Finishing what exists comes before new features.

## How we work

- **Small steps, each green.** A change ships with the tests that prove it, and a fix with the test that fails without it.
- **Behavior first, then looks.** The library decides behavior and writes no styles, roles or ARIA; the docs demos decide how it looks.
- **Start from a feature that exists.** A new setting copies one that exists, such as `loop` or `orientation`: its `KEYROVE_ATTR_*` constant, the option in `types.ts`, where `config.ts` reads it, the attribute builders, unit tests, browser tests when it needs real focus or layout, the API reference, the package README and a docs example with a demo.
- **One shape everywhere.** A group can be described with attributes, options or both, and every framework calls the same `keyRove(event)`. A new setting offers both, under matching names, where it can. When something is right for one framework and not the rest, the shape is wrong.
- **Ask before changing what users see.** A public API's name or shape, a new export, a new dependency or a change to a principle needs a maintainer's sign-off. Internal layout, tests and tooling don't.
- **Parallel sessions** each get their own git worktree, branched from `develop`, and run tests with the plain scripts in [tests.md](tests.md). No test needs a fixed port: the unit suites run in jsdom or Node without a server, the browser suite and `pnpm dev` move to the next free port when theirs is taken, and `pnpm bench:headless` asks for any free one.
- **Gates.** Before a merge: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:browser` and `pnpm build`. CI runs them only on pull requests into `main`, so run them yourself before merging into `develop`. `pnpm format` fixes formatting. Check exit codes, and rerun only what failed.
- **Agents.** `.agents/agents` holds three: task-creator writes a task into `.tmp/tasks`, implementer implements one test-first with the `implement` skill, and pr-creator opens a draft pull request into `develop`. Before you commit, run the `unslop` skill on your diff.
