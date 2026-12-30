---
description: Focus, attributes and event targets around a shadow root
---

# Shadow roots

- **`document.activeElement` is the host** while focus is inside a shadow root, so arrows stayed on the first item. Ask the target's root node for its `activeElement`.
- **A shadow root is a document fragment:** no `getAttribute`, no `matches`, no box and no style. A listener attached to one threw until it was read as a root with no attributes. Read attributes through `readAttribute`, and layout from the host.
- **A slotted item's `parentElement` skips the slot.** A walk up from it leads through the host to the page, so a root around a web component took the component's slotted items. End the walk at the shadow host around the group's root, not at `assignedSlot`, which is `null` in a closed shadow root.
- **Only a shadow root's `host` is a host.** A link's `host` is a string, a form's is its control of that name, and a document's is a form or frame of that name. Any of them can be a root node, which sent a walk through the hosts in circles. Go through `shadowHost`, which checks the node type.
- **Outside a shadow root, `target` is the host.** A text field inside a shadow tree looked like a plain element, so its arrows and typed characters became moves. Check the composed path's origin as well as `target`, since `closest` stops at a shadow root.
