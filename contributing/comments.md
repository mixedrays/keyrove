---
title: Comments
description: When code gets a comment, and what a comment never says
---

Comments are rare: a name and a type say what a thing is.

- **Write one only when a reader would get the code wrong without it:** a browser bug, a jsdom gap, an APG rule, a trade-off.
- **Never describe** what the next line does, what a value holds, where it's stored or how the pieces connect: the code shows that.
- **Three lines at most,** in full sentences ending in a period. An explanation that needs more belongs in the docs page, a test title or a [contributing guide](README.md).
- **Demos** have none other than the `<!-- fold -->` markers: their docs page explains them. See [Styling the demos](site/demo-styling.md#rules).
- **JSDoc** goes on every export and every public type field; see [Docs and JSDoc](api/jsdoc.md).
