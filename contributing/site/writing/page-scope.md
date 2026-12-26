---
title: Page scope
description: Which pages a change affects, and what belongs on each
---

Update the pages a change affects, without copying every detail onto every page:

| Change                                                             | Pages to review                                                                                |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Export, signature, public type, return value, callback, or default | `docs/api.md`, `packages/keyrove/README.md`, and the JSDoc                                     |
| Attribute, option, scope, precedence, or replacement rule          | `docs/attributes-and-options.md`, the API reference, and the package README's attributes table |
| Setup or framework integration                                     | `docs/installation.md`, `docs/roving-setup.md` and the README setup examples                   |
| Navigation or widget behavior                                      | The page in `docs/examples/` and its live demo                                                 |
| Broad capability or basic usage                                    | `docs/introduction.md`, the landing page (`index.md`) and the root `README.md`                 |

Paths are under `apps/docs/content/`.

- **The root README** is a short entry point that links to the docs. **The package README** is published to npm and adds the features, the exports and the attributes table. Keep the full explanation on its guide or reference page, and link to it from both.
- **A new export** gets an entry in the API reference's overview as well as its own section. Search the docs and both READMEs for old names and claims.
- **The product description** stays the same in the landing page's `description`, both READMEs and `packages/keyrove/package.json`.
- **Extend an existing page** when the feature belongs there. Add a page when readers need a distinct guide or worked example, with neighboring pages' `group` and `order`, and link to it from an overview such as `docs/examples/index.md`.
- **An example page** follows the usual outline: a lead with the smallest setup, how to try it, the demo and its code, then one `##` section per option or rule, from simplest to most involved. A widget recipe adds its pieces and its variations.
- **Edit authored sources.** The build generates the Markdown twins, `llms.txt` and the sitemap, and the release workflow writes the changelog and versions.

Use a table when it makes choices easier to compare. Keep the API reference focused on keyrove's functions, options, attributes and types. Explain browser defaults only when they affect the example. The API reference is written by hand, so when it and the JSDoc disagree, reconcile both with the implementation.

Demo content should read like a real product: countries, languages and assignees, not placeholder items.
