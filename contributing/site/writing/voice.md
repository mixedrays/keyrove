---
title: Voice
description: How a page sounds, how it opens, explains and links, with current pages as references
---

Write like you're explaining the API to a friend who hasn't used it yet. Start with what it does, show how to use it, and explain what happens. Use the current pages as references for the voice and structure appropriate to each page type.

## Start from a current page

Use [Introduction](../../../apps/docs/content/docs/introduction.md) as the main reference for the voice. It starts with what the library does and the smallest setup:

> keyrove moves focus through lists, grids and trees. Mark the items you want to navigate and pass `keydown` events to `keyRove`. It finds and focuses the next item without rendering UI or wrapping your components.

It explains each concept when the reader needs it, then links to the page that covers it in full. Keep that plain, direct tone across the docs, while choosing a structure that fits the page.

Read the page you're changing and choose a reference for the kind of explanation it needs:

- [Basic list](../../../apps/docs/content/docs/examples/basic.md) for an example page: one sentence of setup, what to press, the demo and its code, then what still holds and where to go next.
- [Installation](../../../apps/docs/content/docs/installation.md) for a setup walkthrough: install, then the smallest working use in each framework.
- [Listbox](../../../apps/docs/content/docs/examples/listbox.md) for a widget recipe: what keyrove supplies and what the widget supplies, how the pieces fit, and variations.
- [Typeahead](../../../apps/docs/content/docs/examples/typeahead.md) for a helper page: create it, what counts as input, its options, and what it reports.
- [Attributes and options](../../../apps/docs/content/docs/attributes-and-options.md) for a comparison: two ways to do one thing, how they combine, and which to reach for.
- [API reference](../../../apps/docs/content/docs/api.md) for reference: every export with its signature, parameters, return value and rules, complete and precise.

Use these as writing references. API explanations still need to match the current implementation.

## Get to the point

Choose an opening that fits what the reader came to do:

- **Example pages** start with the smallest setup and let the reader try it. Basic list opens with: "Add `data-keyrove-item` and `tabindex="0"` to each list item, then attach a `keydown` listener to the container."
- **Helper pages** start with the helper's job. Typeahead starts with: "Create a typeahead handler to focus items by typing their labels."
- **Widget recipes** start with what the widget combines, and what the widget supplies rather than keyrove: "The widget supplies ARIA roles, selection and click handling."

The frontmatter `description` of a guide or example starts with a verb and says what the reader can do, such as "Give a group one tab stop, initialize it after rendering, and keep it with keyboard, pointer and programmatic focus." It is also the page lead and the page's `llms.txt` entry, so let the opening add context instead of repeating it.

## Explain one thing at a time

- Use familiar words, short paragraphs and concrete verbs. Name the function and say what it does. Skip marketing claims, metaphors, rhetorical contrasts and invented scenarios that delay the explanation.
- Use the [glossary](../../../GLOSSARY.md)'s terms, the same way every time: item, root, group, focus, tab stop, attribute, option.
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
