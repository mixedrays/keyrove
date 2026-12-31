---
description: The docs site's suite, and what it checks
---

# Docs tests

`apps/docs/tests/*.test.ts`, run by Node's test runner, which runs the TypeScript as it is. They import the build's modules directly, so they need no server and no browser. They check that:

- every site address and `.md` twin sits under the deploy base, and every link in `llms.txt` is absolute;
- the footer, the About page, every `.md` twin, `llms.txt` and `llms-full.txt` name the library version from its manifest, and nothing public shows the docs app's own;
- every indexed page opens with its `# Live page:` comment, the landing hero shows the markup its list runs, and the examples overview links to every example;
- a demo placeholder expands whatever the order of its attributes, a malformed one fails the build, each demo has one definition, its live items wear the icons the definition names, and its panel has on-screen keys unless the definition leaves them out;
- every placeholder in the registry is used, and every `data-*` hook a page carries is one;
- code groups and copy buttons carry only what their components read, and a `.md` twin shows each demo as its source, without icons, and holds the responsive grid's month picker whole;
- the HTML tree keeps every child of an element as its own node, so a heading that ends in inline code renders;
- search sections keep prose and code, link to rendered headings, and the index finds API names, prefixes and typos;
- a prerendered page holding a Suspense boundary that errored fails the build.

```sh
pnpm --filter @mixedrays/keyrove-docs test                            # The whole suite.
cd apps/docs && node --test tests/search.test.ts                      # One file.
cd apps/docs && node --test --test-name-pattern='API names' tests/*.test.ts  # Tests whose title matches.
```
