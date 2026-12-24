# keyrove

**keyrove** is a TypeScript library for keyboard navigation in lists, grids and trees. It isn't a component library: it renders no UI and wraps no components. Mark the items, pass `keydown` events to `keyRove`, and it finds and focuses the next item, in any framework.

## How it fits together

- **The handler**, `keyRove(event, options)`, does the work on each keypress: it finds the root around the event target, reads the group's items and settings from the current DOM, matches the key to an action and focuses the target item. It returns the move it made, or `null` when it left the key alone.
- **Attributes and options** describe a group: `data-keyrove-*` attributes in the markup, options passed to the handler, or both, one setting at a time. `rootAttributes` and `itemAttributes` build the attributes with type checking.
- **Focused, current and selected items** are three separate states. keyrove moves the focused item, which is also the current one, where the next move starts. An application can keep its own current item, passing it as `from` with `focus: false`, and always keeps the selected one. Widgets such as tabs, listboxes and command palettes are combinations of the three.
- **Roving tab stops** give a group one tab stop: `initRovingTabindex` sets it up, `followFocus` moves it when focus arrives some other way, and `captureFocus` puts focus and the stop back after the focused item is removed.
- **Extras** sit around the handler: `createTypeahead` focuses items by typing their labels, `treeBranch` handles a tree's ← and →, and `rove` makes a move from code without a keypress.
- **Frameworks** all call the same function: `keyRove` accepts native keyboard events and compatible framework events, including React synthetic events.

## Principles

- No runtime dependencies.
- Cross-framework: one library for vanilla JavaScript, React, Vue, Svelte and any other framework, with no adapters or framework-specific builds.
- Reads the current DOM and settings on every keypress, so there is no navigation instance to keep in sync.
- Native behavior keeps working: focus moves through `element.focus()`, <kbd>Tab</kbd> still works, fields keep their editing keys and unhandled keys keep their browser defaults.
- Right to left works with no setting: horizontal keys follow the text direction.
- Roles, ARIA, selection and activation stay with the application.
- A small, predictable API: one handler, and a group described with attributes, options or both.
- Stateless: it does not keep any internal state between keypresses; all information is derived from the DOM and the provided options.

## Read first

1. [contributing/README.md](contributing/README.md): the repo, where things stand and how we work, with links to the architecture, the API guide, the code standard, the pitfalls and the docs site.
2. [contributing/tests.md](contributing/tests.md): every kind of test and the exact command.
3. [GLOSSARY.md](GLOSSARY.md): the terms for groups, items, actions and keys. Use them in code, docs and tasks.

## Rules

- **Zero runtime dependencies** in `@mixedrays/keyrove`.
- **One shape everywhere.** A new setting comes as an attribute and an option under matching names where it can, and every framework calls the same `keyRove(event)`.
- **Discuss first** before changing a public API's name or shape, adding an export or a dependency, or changing a principle.
- **Branches** start from `develop`, and pull requests go into `develop`, never `main`.
- **Commits** and pull request titles follow [contributing/commits.md](contributing/commits.md): their types decide the next version and the changelog.
- **Code** follows [contributing/code.md](contributing/code.md). `pnpm lint` checks formatting; `pnpm format` fixes it.
- **Comments are rare.** Write none unless a reader would get the code wrong without it: a browser bug, a jsdom gap, an APG rule, a trade-off. Three lines at most, ending in a period. Never say what the code does, what a value is or how the pieces connect.
- **Finish with unslop.** Implement test-first, and run [unslop](.agents/skills/unslop/SKILL.md) on your diff before you commit. The `implement` and `tdd` skills cover the test-first part where they're installed; they aren't in the repo.
- **Demos** have no comments other than the `<!-- fold -->` markers, and follow [contributing/examples.md](contributing/examples.md).
- **Docs.** When writing or reviewing website docs, follow [Writing Website Docs](contributing/docs-writing.md); [the docs-site guide](contributing/docs-site.md) covers the implementation. A public API change usually touches `packages/keyrove/README.md` and `apps/docs/content` as well.
- **Tests.** No test needs a fixed port, so parallel worktrees run the plain scripts. Check exit codes, not grep output. Run the tests for what you touched (`pnpm --filter <package> test`), put a test in `packages/keyrove/browser` only when it needs a real browser, and rerun only what failed.

## Skills

In `.agents/skills`, linked from `.claude/skills`.

- [pr](.agents/skills/pr/SKILL.md): writes a pull request body as a summary visual, before and after evidence, and its merge danger.
- [unslop](.agents/skills/unslop/SKILL.md): strips generated-looking code from a diff without changing behavior. Run it last, before you commit.

## Agents

In `.agents/agents`, linked from `.claude/agents`.

- [pr-creator](.agents/agents/pr-creator.md): pushes a committed branch and opens a draft pull request into `develop`, with a title per [contributing/commits.md](contributing/commits.md) and a body from the `pr` skill. Pass it the branch, its worktree and a summary of the task.
