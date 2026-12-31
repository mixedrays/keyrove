---
description: When a source file is too long, and how to split it
---

# Splitting files

A source file is small enough to take in at once. These rules are for the library, `packages/keyrove/src`, without its tests. Elsewhere, look at a file once it passes about 500 lines.

## When

**Look at a file once it passes 150 lines of code,** or earlier when it holds two jobs. Blank lines and comments don't count, so JSDoc costs nothing. This counts them out:

```sh
grep -cvE '^[[:space:]]*($|//|/?\*)' packages/keyrove/src/bindings.ts
```

The limit is soft and nothing checks it. It says when to look at a file, not where to cut it. Functions have no limit of their own.

## How

- **Cut by concern.** Each new file has one job, and its name says which: `config/columns.ts` counts columns. Never `part2`, and never `helpers`.
- **A reader can follow a piece without opening its siblings.** Pieces that only make sense together stay together, even over the limit, and the pull request says why.
- **Don't shrink a file to fit:** no deleted JSDoc, no squeezed code, no one-line wrappers.
- **Only move code.** A split changes no behavior, so its tests change only their imports, or move to the folder of the module they test.

## Where the pieces go

- **A split module becomes a folder with its name,** and each file is named after its main export or its subject: `config/readConfig.ts`, `config/direction.ts`.
- **A folder has no `index.ts`.** Import the file that holds what you need, so the imports show which [layer](architecture/layers.md) a module uses.
- **A public function that no module imports** goes in `src/` with the other entry points, like `toggleTabIndex.ts`.
- **Types** follow the [code standard](code.md#style).

## Bundle size

Moving code between files changes the bundle by a few bytes, since the order of the modules changes how well it compresses. Pulling a function out of another adds more. Run the [size check](tests/bundle-size.md) after each file, not only at the end.
