---
name: unslop
description: Removes generated-looking code from a diff, PR or files, like comments that restate the code, filler JSDoc, defensive checks for impossible cases, one-caller helpers and vague names, without changing behavior. Use as the last step of any change, or when asked to clean up, trim comments or remove slop.
metadata:
  internal: true
---

# Unslop

Scope is the diff (`git diff` against the base) unless you're given PR or files. Behavior never changes: the same tests pass before and after, and nothing public is renamed.

## What goes

Each pattern, with what replaces it.

**A comment that says what the next line does.** Delete it. If the line isn't clear without it, rename something.

```ts
// Close the popup when Escape is pressed.
if (event.key === 'Escape') close();
```

**A comment on every declaration.** Most constants, fields and functions need none: the name and the type say what they are. Delete each one that doesn't stop a reader from getting the code wrong.

**A comment that explains the design.** What a value holds, where it's kept, which attribute it lands on, who reads it. The code says that. Keep the one fact it can't show, in a line, or delete the comment.

```ts
// Before
// The script that applies the saved theme. It reads "keyrove-theme" from
// localStorage and sets `data-theme` on <html>, which the stylesheet follows.
// It's inlined in the head, so no frame shows the system theme first.
export const THEME_SCRIPT = `try{...}catch{}`;

// After
// Inline and render-blocking, so no frame shows the system theme first.
export const THEME_SCRIPT = `try{...}catch{}`;
```

**A comment longer than three lines.** Cut it to the reason, or move it where [contributing/comments.md](../../../contributing/comments.md) says.

**A comment that narrates history or the task.** "Now we", "Updated to", "Fixed the bug where", "As requested". Delete it. Git holds the history.

**A section banner.** `// ---- Helpers ----`, `// State`. Delete it. Split the file if it needs signposts.

**JSDoc that repeats the name.** `/** The value. */ value`. Say what the reader can't see: the default, the unit, when it's called, what happens on change.

**A hedge or a sales word in a comment or a doc.** "Robust", "seamless", "comprehensive", "simply", "just", "easily", "ensure", "leverage", "utilize", "note that", "it's important to". Cut the word; if nothing is left, cut the comment.

**A defensive check the types already rule out.** `if (!items) return` on `items: Item[]`, `?? []` on a value that's never undefined, `try` around code that can't throw. Delete it. Narrow `unknown` at a boundary instead.

**A cast or `!` with no reason.** Make the type right, or say why in a comment.

**A one-caller helper, or a wrapper that only renames.** Inline it, unless its name explains something the call can't.

**A name that says nothing.** `data`, `result`, `item2`, `handleClick2`, `temp`, `flag`, `isValid2`. Name what it is: `highlightedItem`, `isOpen`, `onTriggerPress`.

**An option nobody passes,** a parameter with one value, a config object for one setting. Delete it.

**Logs, probes and commented-out code.** Delete them.

**In demos, any comment but the fold markers.** Only `<!-- fold -->` … `<!-- /fold -->` stay; see [contributing/site/demo-styling.md](../../../contributing/site/demo-styling.md).

## What stays

- A comment that [contributing/comments.md](../../../contributing/comments.md) allows, like one that names a browser bug and the browser, or links to the spec or test that pins the behavior.
- Parentheses that hold code names, like "the group (`ResolvedGroup`)".
- JSDoc on every public field and export. Make it say more; don't delete it.

## Steps

1. List what you'll change, by file, before touching anything.
2. Make the changes.
3. Run the checks under "While you work" in [contributing/validation.md](../../../contributing/validation.md).
4. Delete each comment left in the diff and reread the code. If it still reads right, leave it deleted.
5. Read the diff once more. Revert any change that doesn't make the code easier to read.
6. If one pattern showed up in three or more files, propose a lint rule for it.
