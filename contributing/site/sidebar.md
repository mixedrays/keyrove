---
title: Sidebar navigation
description: Keyboard shortcuts and focus in the two sidebars
---

Both sidebars use keyrove for roving focus and looping arrow navigation.
`Alt+Shift+E` (`Option+Shift+E` on macOS) focuses the left navigation;
`Alt+Shift+O` focuses the visible "On this page" sidebar. They are Alt+Shift
chords because browsers reserve most Ctrl/Cmd+Shift letters (`Ctrl+Shift+I`
opens DevTools). The shortcuts use `focusKeys` to return to each group's tab
stop. The left group starts on the current page; the right one follows the
active section while focus is outside it.
The left shortcut opens the mobile drawer when needed; shortcuts leave an
open search dialog alone. The drawer is a Base UI sheet: it exists only while
open, traps focus while it is, and opens on the current page's link. Each
sidebar shows its shortcut beside its first heading on hover, and the arrow
keys as well while keyboard focus is inside it.
