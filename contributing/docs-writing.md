# Writing website docs

Write like you're explaining the API to a friend who hasn't used it yet. Start with what it does, show how to use it, and explain what happens. Use the current pages as references for the voice and structure appropriate to each page type.

## Start from a current page

Use [Introduction](../apps/docs/content/docs/introduction.md) as the main reference for the voice. It starts with what the library does and the smallest setup:

> keyrove moves focus through lists, grids and trees. Mark the items you want to navigate and pass `keydown` events to `keyRove`. It finds and focuses the next item without rendering UI or wrapping your components.

It explains each concept when the reader needs it, then links to the page that covers it in full. Keep that plain, direct tone across the docs, while choosing a structure that fits the page.

Read the page you're changing and choose a reference for the kind of explanation it needs:

- [Basic list](../apps/docs/content/docs/examples/basic.md) for an example page: one sentence of setup, what to press, the demo and its code, then what still holds and where to go next.
- [Installation](../apps/docs/content/docs/installation.md) for a setup walkthrough: install, the smallest working use in each framework, then a complete setup.
- [Listbox](../apps/docs/content/docs/examples/listbox.md) for a widget recipe: what keyrove supplies and what the widget supplies, how the pieces fit, and variations.
- [Typeahead](../apps/docs/content/docs/examples/typeahead.md) for a helper page: create it, what counts as input, its options, and what it reports.
- [Attributes and options](../apps/docs/content/docs/attributes-and-options.md) for a comparison: two ways to do one thing, how they combine, and which to reach for.
- [API reference](../apps/docs/content/docs/api.md) for reference: every export with its signature, parameters, return value and rules, complete and precise.

Use these as writing references. API explanations still need to match the current implementation.

## Get to the point

Choose an opening that fits what the reader came to do:

- **Example pages** start with the smallest setup and let the reader try it. Basic list opens with: "Add `data-keyrove-item` and `tabindex="0"` to each list item, then attach a `keydown` listener to the container."
- **Helper pages** start with the helper's job. Typeahead starts with: "Create a typeahead handler to focus items by typing their labels."
- **Widget recipes** start with what the widget combines, and what the widget supplies rather than keyrove: "The widget supplies ARIA roles, selection and click handling."

The frontmatter `description` of a guide or example starts with a verb and says what the reader can do, such as "Give a group one tab stop, initialize it after rendering, and keep it with keyboard, pointer and programmatic focus." It is also the page lead and the page's `llms.txt` entry, so let the opening add context instead of repeating it.

## Explain one thing at a time

- Use familiar words, short paragraphs and concrete verbs. Name the function and say what it does. Skip marketing claims, metaphors, rhetorical contrasts and invented scenarios that delay the explanation.
- Use the [glossary](../GLOSSARY.md)'s terms, the same way every time: item, root, group, focus, tab stop, attribute, option.
- Describe keyrove through what it does: it moves focus. Keep roles, labels, selection and activation, which the widget supplies, apart from the navigation keyrove supplies.
- Address the reader directly: "Add…", "Pass… when…".
- Use sentence case for titles and headings. Preserve identifiers such as `initRovingTabindex` exactly.
- Prefer periods, commas, or parentheses to em-dashes.
- Explain the action before the code, then describe the result or a relevant limit after it. Include defaults, return values and timing when they change how someone uses the API.
- Keep prose about public behavior. Leave out implementation history, abandoned approaches, task numbers and internal architecture unless the reader needs them to use the API. "Options override attributes one setting at a time" beats "The two are read field by field, options first, so neither has to answer for the other's."
- Avoid blanket claims, like "Tab is never handled" when Tab can be rebound, "every attribute has an option of the same name", or "keyrove creates no tab stops" when `initRovingTabindex` is relevant. State the default or the API instead.

## Put links where they help

Introduce another page as part of the explanation or next action. Basic list points onward like this:

> Tab still visits every item. Use [roving tabindex](/docs/examples/roving-tabindex) to make the list a single tab stop, or [custom keys](/docs/examples/custom-keys) to change the bindings.

Prefer this contextual phrasing in explanations: introduce the task or concept, then link where it helps.

- Link to a reference page for the full rules instead of repeating them, and keep reference pages complete.
- Inside the docs, link with site paths such as `/docs/api#options`. READMEs use full URLs such as `https://keyrove.pages.dev/docs/api#options`.
- Keep the language useful to people and agents alike; contributor instructions belong outside public prose pages.
- Keep routes and heading anchors. When a heading must change, keep its old anchor or update every link to it.

## Keep examples small

Each example should teach one behavior or a useful composition. Start with the smallest working use, then introduce additional options when they solve a specific need.

- Complete examples include their imports, their markup and the `tabindex` that makes items focusable, with the package's public imports and final names. For a partial snippet, say in the lead-in where it belongs, which values it reuses, and what it leaves out, especially roles, selection and activation handlers.
- Make selectors match the markup shown, and attribute values valid.
- Make every `ts` block type-check in strict mode: `document.querySelector<HTMLElement>('#menu')!`, since a plain `Element` gives its listeners an `Event` that `keyRove` rejects.
- Create a stateful helper once, during setup: `createTypeahead()` outside the listener, not on every keypress.
- Show framework syntax when it matters, without implying that every framework passes synthetic events.
- Explain the code in the surrounding prose rather than in comments inside examples.
- Give code blocks a title when the reader needs to tell them apart, like `title="Markup"` and `title="The call"`.

Choose the format by what the reader needs to learn:

- **Code** when a snippet makes the result clear, such as setup, an option or a return value.
- **Live demos** when trying the behavior makes it clearer: arrow keys, Tab stops, typeahead, nested roots. Put the instructions before the demo, as a short list of keys and what each does. See [docs-site.md](docs-site.md#live-demos) for how a demo is embedded.

Name keys with `<kbd class="kbd">`, the same way every time: Tab, Shift+Tab, Enter, Space, the arrows (↑ ↓ ← →), Home, End, PageUp and PageDown. Italicize an item's visible label: "<kbd class="kbd">S</kbd> focuses _Spanish_."

Examples show behavior, not a catalog: omit one whose only difference is a visual variant. Demo icons are decorative, added by the demo's definition and shown in the live preview only, so the copied markup stays minimal; don't mention the icon library or add an install step for it.

When changing demos, follow [the example styling guide](examples.md).

## Keep each page focused

Update the pages a change affects, without copying every detail onto every page:

| Change                                                             | Pages to review                                                                                     |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Export, signature, public type, return value, callback, or default | `docs/api.md`, `packages/keyrove/README.md`, and the JSDoc                                          |
| Attribute, option, scope, precedence, or replacement rule          | `docs/attributes-and-options.md`, the API reference, and the package README's configuration section |
| Setup or framework integration                                     | `docs/installation.md` and the README setup examples                                                |
| Navigation or widget behavior                                      | The page in `docs/examples/` and its live demo                                                      |
| Broad capability or basic usage                                    | `docs/introduction.md`, the landing page (`index.md`) and the root `README.md`                      |

Paths are under `apps/docs/content/`.

- **The root README** is a short entry point that links to the docs. **The package README** is published to npm and carries more detail. Keep the full explanation on its guide or reference page, and link to it from the shorter overviews.
- **A new export** gets an entry in the API reference's overview as well as its own section. Search the docs and both READMEs for old names and claims.
- **The product description** stays the same in the landing page's `description`, both READMEs and `packages/keyrove/package.json`.
- **Extend an existing page** when the feature belongs there. Add a page when readers need a distinct guide or worked example, with neighboring pages' `group` and `order`, and link to it from an overview such as `docs/examples/index.md`.
- **An example page** follows the usual outline: a lead with the smallest setup, how to try it, the demo and its code, then one `##` section per option or rule, from simplest to most involved. A widget recipe adds its pieces and its variations.
- **Edit authored sources.** The build generates the Markdown twins, `llms.txt` and the sitemap, and the release workflow writes the changelog and versions.

Use a table when it makes choices easier to compare. Keep the API reference focused on keyrove's functions, options, attributes and types. Explain browser defaults only when they affect the example. The API reference is written by hand, so when it and the JSDoc disagree, reconcile both with the implementation.

Demo content should read like a real product: countries, languages and assignees, not placeholder items.

## Check the result

Read the page in order: can someone understand the function's purpose, use the example, and tell what happens next without unexplained names or repeated setup?

Then:

1. Review the diff for accuracy, repetition, broken references and unintended layout changes.
2. Run `pnpm exec prettier --check <changed files>` and `git diff --check`.
3. Build the site with `pnpm --filter @mixedrays/keyrove-docs build`, and check the edited pages' links and fragments against the generated HTML: `/docs/api` is emitted at `apps/docs/dist/client/docs/api.html`.
4. The build renders fenced code; it doesn't prove a snippet type-checks or works. Check changed snippets, and try changed demos in a browser.
5. Run `pnpm --filter @mixedrays/keyrove-docs test`. Don't add runtime tests for prose-only changes.
