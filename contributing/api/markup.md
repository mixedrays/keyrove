---
title: Markup
description: What keyrove reads from the page, and the little it writes
---

- **keyrove writes `tabindex` and nothing else,** only on roving items, and on the element `toggleTabIndex` is given. Roles, `aria-*`, ids, classes and state attributes belong to the application.
- **Infer, with an explicit setting that wins.** Where an inference reads the page and can be wrong, take a setting that overrides it: a typeahead label is `label`, then `data-keyrove-typeahead`, then the item's text; `cols` takes a number over counting; `initial` wins over an existing stop.
- **Items are designated, not inferred.** An item carries `data-keyrove-item` or matches `items`; its ARIA role doesn't make it one.
- **Disabled means `disabled`.** An item with the attribute, or matching `:disabled` inside a `<fieldset disabled>`, is never a destination, the focused item or the stop's holder. It leaves a list's item sequence, but keeps its place in a grid's, where the layout still gives it a column. `aria-disabled` alone does none of this: the item still takes focus. A skipped item keeps its place but is never a destination.
- **The item sequence is DOM order.** CSS reordering doesn't change it; an `items` function can return another order.
