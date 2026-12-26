---
title: Docs and JSDoc
description: What a public export needs in its JSDoc and the API reference
---

- **JSDoc goes on every export and every public type field,** with its default in the text: "Defaults to 10."
- **A public function's JSDoc** says what it does, then has `@param` for each parameter and `@returns` for every result, `null` cases included.
- **Mark what is going away `@deprecated`,** with its replacement and the major version that removes it.
- **The API reference is written by hand** in `apps/docs/content/docs/api.md`: a new export gets its section, its types go under Types, and a new attribute goes under Attributes. `packages/keyrove/README.md` usually changes with it.
- **Before you ship, check names against [Naming](naming.md).** A new name needs a reason.
