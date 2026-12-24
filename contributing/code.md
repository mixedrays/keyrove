# Code standard

Write code a highly skilled team would be glad to read, review and extend. Readable first, then fast, and never clever for its own sake. This applies to every file: the library, its tests, the docs site, the benchmark and their scripts.

## Style

- Prettier formats every file: `pnpm lint` checks, `pnpm format` fixes.
- Functions are arrow functions assigned to a `const`, with `function*` only for generators. The docs site's React components are the exception: `function` declarations, as shadcn/ui writes them.
- A body of one short statement may sit on its `if` line without braces, like `if (!group) return null;`. Anything longer gets braces.
- Comments are rare, at most three lines, and full sentences ending in a period.
- Exported functions annotate their return type. Internal helpers may let it infer.
- Types shared across modules live in `types.ts`. A type only one module uses is declared at the top of that module.
- Export at the declaration, with `export const`. `index.ts` names what the package exports.
- Relative imports in the library's modules name the file with its `.js` extension. Its tests leave the extension off.
- Never write markup or a URL from a string in `packages/keyrove/src`: no `innerHTML`, and no write to `href` or `src`. The library's one DOM write is `tabindex`.
- Prettier is the only check, so review enforces the rest.

## Structure

- **One job per module.** Split a file by concern once it passes about 500 lines, or earlier when it holds two ideas. Each public function has a file of its own.
- **Layers.** The library imports downward only. See [architecture.md](architecture.md).
- **Entries are public.** Everything `index.ts` exports is public API, so it names its exports one by one, and its types by name, never `export type *`. `attributes.ts` is the one `export *`, since it holds nothing but the attribute constants.
- **Share before you copy.** Before writing a helper, look in `utils.ts`, `nesting.ts` and `group.ts`. If two public functions need the same logic, move it into one shared module in the same change.
- **Side effects at the edges.** Decisions are pure functions with plain inputs, and they're unit tested: the stride walk in `position.ts`, the binding table in `bindings.ts`. Landing focus and placing the stop do the DOM writes.
- **No dead code:** no commented-out code, unused exports, leftover probes or `console.log`.
- **No dependencies.** `@mixedrays/keyrove` has no runtime dependencies. Write it yourself before adding a package. Dev tooling is fine, and the apps use what they need.

## Names and functions

- **Names say what a thing is or does,** in full words: `focusedItem`, not `fi`. Booleans read as questions: `isNavigable`, `holdsFocus`, `hasEnabledAttribute`.
- **Short functions with one level of abstraction.** Return early instead of nesting. Name complex conditions with a well-named `const` or a small function.
- **Prefer plain data and functions** over classes and inheritance. Closures over hidden module state. `ResolvedGroup` is the one class, for getters on its prototype, and says so.
- **Most code needs no comment.** A name and a type say what a thing is. Write one only when a reader would get the code wrong without it: a browser bug, a jsdom gap, an APG rule, a trade-off. Never describe what the next line does, what a value holds, where it's stored or how the pieces connect: the code shows that. An explanation that needs more than three lines belongs in the docs page, a test title or `contributing/`. Demos have no comments other than the `<!-- fold -->` markers: their docs page explains them.

## Types

- **Precise types that infer well;** no `any`. `unknown` plus narrowing at boundaries is fine.
- **Non-null assertions (`!`) and casts only with a reason** the code makes obvious, or a comment. No `as never`.
- **Public types carry JSDoc on every field.** That's what people see on hover, and what the API reference repeats. Every export has a JSDoc comment too. See the [API guide](api-guide.md#8-docs-and-jsdoc).
- **Avoid `Required<…>` on option types that grow.** Adding an option becomes a breaking type change for every caller.

## Performance

- **Read layout only when a press needs it,** as `cols: 'auto'` measures only for a press that could move, and never read it after a write in the same handler. Batch reads, then writes.
- **No allocations on the hot path:** every keydown runs it. Resolving a group allocates one object, and tables like the default key bindings are built once, when the module loads.
- **Linear work over collections.** Watch for O(n²) hiding in `find` inside `map`, or in repeated `querySelectorAll`.
- **Measure before optimizing,** and say what you measured. `pnpm bench:headless` times `keyRove` in headless Chrome and compares releases; see [apps/bench](../apps/bench/README.md).

## Tests

- **One behavior per test,** titled as a plain sentence a reader can check: `it('wraps from the last item to the first and vice versa')`.
- **Unit tests sit with their module,** in `src/__tests__/<module>/`, split by topic as `<module>.<topic>.test.ts`, with that folder's helpers in its `testUtils.ts` and those shared between folders in `src/__tests__/testUtils.ts`. A test that needs real focus, Tab order or layout goes in `browser/`. See [tests.md](tests.md).
- **Real key presses and real conditions.** Browser tests press keys through `userEvent` and await them, never fixed sleeps.
- **Fixtures as small as the behavior needs.**
- **A fix comes with the test that fails without it.**

## Before you finish: review your own diff

Read your whole diff as a strict reviewer would, and fix what you find:

- Is every name clear?
- Is any function doing two things?
- Is anything duplicated that exists elsewhere?
- Is any file now too long?
- Any dead code, debug output, stray `any` or unexplained casts?
- Would the code read as well without each comment you added? Then delete it.
- Any hot-path allocation or layout thrash?
- Would a new teammate understand each module from its first screen?
