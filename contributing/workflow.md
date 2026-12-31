---
description: How changes are made, when to ask first, and how parallel sessions and agents work
---

# How we work

- **Small steps, each green.** A change ships with the tests that prove it, and a fix with the test that fails without it.
- **Behavior first, then looks.** The library decides behavior and writes no styles, roles or ARIA; the docs demos decide how it looks.
- **Start from a feature that exists.** A new setting copies one that exists, such as `loop` or `orientation`: its `KEYROVE_ATTR_*` constant, the option in `types.ts`, where `config/readConfig.ts` reads it, the attribute builders, unit tests, browser tests when it needs real focus or layout, the API reference, the package README and a docs example with a demo.
- **One shape everywhere.** A group can be described with attributes, options or both, and every framework calls the same `keyRove(event)`. A new setting offers both, under matching names, where it can. When something is right for one framework and not the rest, the shape is wrong.
- **Ask before changing what users see.** A public API's name or shape, a new export, a new dependency or a change to a principle needs a maintainer's sign-off. Internal layout, tests and tooling don't.
- **Parallel sessions** each get their own git worktree, branched from `develop`, and run tests with the plain scripts in [Tests](tests/README.md). No test needs a fixed port: the unit suites run in jsdom or Node without a server, the browser suite and `pnpm dev` move to the next free port when theirs is taken, and `pnpm bench:headless` asks for any free one.
- **Gates.** Run the checks in [Validation](validation.md) before a merge.
- **Agents.** [pr-creator](../.agents/agents/pr-creator.md) opens a draft pull request into `develop` and writes its body with the [pr](../.agents/skills/pr/SKILL.md) skill. Before you commit, run the [unslop](../.agents/skills/unslop/SKILL.md) skill on your diff.
