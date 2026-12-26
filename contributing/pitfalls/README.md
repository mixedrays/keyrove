---
title: Pitfalls
description: What cost real debugging time, by area
---

Things that cost real debugging time. Read them before you write library or docs code, and add one when something bites.

| Guide                                | What's in it                                                       |
| ------------------------------------ | ------------------------------------------------------------------ |
| [Events and focus](events.md)        | Bubbling, refused focus, disabled elements and synthetic events    |
| [Shadow roots](shadow-roots.md)      | Focus, attributes and event targets around a shadow root           |
| [Keyboards and typing](keyboards.md) | AltGr, virtual keyboards, IMEs, editable fields and folded letters |
| [Layout and direction](layout.md)    | What jsdom lacks, text direction, and counting columns             |
| [Packaging](packaging.md)            | The exports map, minifiers and tree-shaking                        |
| [Docs site pitfalls](site.md)        | Browser quirks, styles, prerendering and links on the docs site    |
| [Benchmark pitfalls](benchmark.md)   | Timer resolution, and Chrome's exit                                |
| [Tooling pitfalls](tooling.md)       | Releases, dev servers, merges and formatting                       |
