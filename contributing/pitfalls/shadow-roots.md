---
title: Shadow roots
description: Focus, attributes and event targets around a shadow root
---

- **`document.activeElement` is the host** while focus is inside a shadow root, so arrows stayed on the first item. Ask the target's root node for its `activeElement`.
- **A shadow root is a document fragment:** no `getAttribute`, no `matches`, no box and no style. A listener attached to one threw until it was read as a root with no attributes. Read attributes through `readAttribute`, and layout from the host.
- **Outside a shadow root, `target` is the host.** A text field inside a shadow tree looked like a plain element, so its arrows and typed characters became moves. Check the composed path's origin as well as `target`, since `closest` stops at a shadow root.
