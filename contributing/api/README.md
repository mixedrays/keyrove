---
title: API guide
description: The rules every public function, option and attribute follows
---

Rules every public function, option and attribute follows, current and future. "Must" is a rule, and "prefer" is a default you can argue with. Before you add an option, an attribute, an action or a name, check it here, then search `types.ts` for an existing one.

| Guide                                | What's in it                                                                |
| ------------------------------------ | --------------------------------------------------------------------------- |
| [Naming](naming.md)                  | How options, callbacks and functions are named, and the names already taken |
| [Results and callbacks](results.md)  | What handlers return, and when callbacks fire                               |
| [Actions](actions.md)                | Every action a result can name, with its default key                        |
| [Markup](markup.md)                  | What keyrove reads from the page, and the little it writes                  |
| [Options and attributes](options.md) | The shared option types, and how options are written as data attributes     |
| [Frameworks](frameworks.md)          | How one handler fits every framework, and what keeps its types compatible   |
| [Docs and JSDoc](jsdoc.md)           | What a public export needs in its JSDoc and the API reference               |
| [Key combos](key-combos.md)          | Combo syntax, matching and precedence, and the keys left unbound            |
| [Settled choices](decisions.md)      | API choices that come up often, with the reason for each                    |
