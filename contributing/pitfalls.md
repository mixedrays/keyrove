# Pitfalls

Things that cost real debugging time. Read them before you write library or docs code, and add one when something bites.

## Events and focus

- **A bubbling keydown reaches every `keyRove` above it.** Each one read the focus the last had just moved, and moved it again. Handlers return `null` once `defaultPrevented` is set, and `keyRove` claims a press with `preventDefault()`. Propagation is left alone, for listeners that only observe.
- **`focus()` fails silently** on a hidden, inert or disabled element, and `onMove` used to fire anyway. Check that the target holds focus afterwards, put its stop back if it doesn't, and walk on.
- **A bare item takes focus only with a `tabindex`.** Carry the roving stop to the target before calling `focus()`, not after.
- **`disabled` reaches through `<fieldset disabled>`.** Read `:disabled`, not only the attribute: a button in a disabled fieldset refused every move onto it, so arrows never got past it. `aria-disabled` elements still take focus.
- **A form exposes its controls as named properties.** `<input name="document">` makes `'document' in form` true, so a form listener passed for a document and every key was ignored. Compare `nodeType` and values, never `in`.
- **A lookup in a plain object can land on an inherited name** like `constructor`. Use a `Map` or an array.
- **React's synthetic events have no `composedPath`.** Read it from `nativeEvent`. A path read after dispatch is empty.

## Shadow roots

- **`document.activeElement` is the host** while focus is inside a shadow root, so arrows stayed on the first item. Ask the target's root node for its `activeElement`.
- **A shadow root is a document fragment:** no `getAttribute`, no `matches`, no box and no style. A listener attached to one threw until it was read as a root with no attributes. Read attributes through `readAttribute`, and layout from the host.
- **A slotted item's `parentElement` skips the slot.** A walk up from it leads through the host to the page, so a root around a web component took the component's slotted items. End the walk at the shadow host around the group's root, not at `assignedSlot`, which is `null` in a closed shadow root.
- **Only a shadow root's `host` is a host.** A link's `host` is a string, a form's is its control of that name, and a document's is a form or frame of that name. Any of them can be a root node, which sent a walk through the hosts in circles. Go through `shadowHost`, which checks the node type.
- **Outside a shadow root, `target` is the host.** A text field inside a shadow tree looked like a plain element, so its arrows and typed characters became moves. Check the composed path's origin as well as `target`, since `closest` stops at a shadow root.

## Keyboards and typing

- **Windows reports AltGr as Ctrl+Alt.** Typing `@` or `€` on a German layout looks like a command; `getModifierState('AltGraph')` tells them apart.
- **Android's virtual keyboards send an empty `code`.** A combo with no code must match nothing.
- **An IME owns the arrows mid-composition,** walking its candidate list. Leave `isComposing` presses alone.
- **Not every input edits.** Checkboxes, buttons, file and color inputs ignore every key keyrove binds, so they aren't editable targets; an unknown type stays guarded. A `contenteditable="false"` island inside an editable region opts back out, but a `textarea` or `select` with the attribute still edits.
- **A leading space scrolls the page and activates buttons.** Typeahead treats a space as typing only mid-buffer.
- **Lower-casing can add a mark:** `İ` lower-cases to `i` plus a combining dot, so lower-case before NFD. Letters with no decomposition (`ø`, `ł`, `ß`) don't fold. A lone combining mark folds to nothing, which would match every label.

## Layout and direction

- **jsdom has no layout:** no boxes, no grid tracks, no Tab order and no element that refuses focus. `cols: 'auto'`, Tab and refused focus are tested in `packages/keyrove/browser`.
- **`dir="auto"` needs the browser.** Read the nearest `dir` first, which jsdom can, then the computed `direction`.
- **The resolved `grid-template-columns` lists every track in px,** `repeat(auto-fill, …)` included, with line names in brackets to strip. Anything else counts as one column.
- **Items of different heights share a line.** Count the items that start above the first item's bottom, not those sharing its top. An item with no box (`display: none`, or jsdom) ends the count.

## Packaging

- **`require` needs a `default` condition.** An exports map with only `import` made `require('@mixedrays/keyrove')` fail with `ERR_PACKAGE_PATH_NOT_EXPORTED`, even on Node versions that can require an ES module.
- **A minifier renames constants but never object keys,** and a bundler drops an unused constant but not an unused key. Attribute names are flat constants for both reasons.
- **A top-level call survives tree-shaking.** `dist` is one file, so `sideEffects: false` drops it whole or not at all: with one name imported, a bundler keeps every module-level call and what it reaches. Mark the call `/* @__PURE__ */`, on the call itself; a spread around it is not covered. The size check catches a missing mark.

## The docs site

- **Safari and Firefox on macOS don't focus a clicked link,** and a `#fragment` jump to an unfocusable heading drops focus to the page. The sidebar rails focus the link on click, and again after the default action.
- **Safari before 17.4 lacks `checkVisibility({ visibilityProperty: true })`.** `isShown` reads client rects and the computed `visibility` instead.
- **Browsers claim most Ctrl+Shift letters,** like Ctrl+Shift+I for DevTools, so the sidebar shortcuts are Alt+Shift chords. Firefox gives Alt+Shift to the page's access keys.
- **A Tailwind utility on a shadcn component outranks every rule in the stylesheet's components layer.** Components pass the class `style.css` already draws that part of the site with.
- **`docs/api/index.html` would be served at `/docs/api/`,** so every link to `/docs/api` would answer with a 308. Prerendering keeps `autoSubfolderIndex: false`.
- **Prerender crawling renders a page again for every `#section` link.** Every path is listed instead, with `crawlLinks` off; discovery would miss the server routes and unlinked pages anyway.
- **Relative hrefs resolve inconsistently against extensionless URLs.** Links are absolute to `base`; set `DOCS_BASE` to deploy under a subpath.
- **`apps/docs/src/routeTree.gen.ts` is rewritten** by TanStack Router on every dev start and build, and `.tanstack/` holds its scratch files. The route tree is committed but skipped by Prettier, and `.tanstack/` is ignored by git; edit neither by hand.

## The benchmark

- **Timer resolution decides what can be measured.** Chrome steps `performance.now()` in 5 µs once cross-origin isolated and 100 µs otherwise; Firefox in 20 µs and 1 ms. Past 20 µs the fastest cases blur together, so both bench servers send the isolation headers.
- **Chrome answers `Browser.close` before it exits,** and keeps writing its profile. Removing the profile at once threw `ENOTEMPTY`, which lost the run's report. The profile goes once the process does, and cleanup never throws.

## Tests and tooling

- **Check exit codes, not grep.** `pnpm typecheck | grep "error TS"` prints nothing when pnpm fails before TypeScript runs.
- **The browser suite needs Chromium installed apart from the npm package:** `pnpm --filter @mixedrays/keyrove exec playwright install chromium`. CI installs it with `--with-deps --only-shell`.
- **CI runs only on pull requests into `main`.** A pull request into `develop` gets no CI run, so run the gates yourself.
- **release-it only warns when its push is rejected,** and exits 0, which leaves a tag and a GitHub release for a version `main` never got; the next run then collides with that tag. The release workflow checks that the release commit reached the branch, and fails if it didn't.
- **A failure under load isn't proof.** Rerun it alone before trusting it.
- **`pkill -f` matches its own shell command line,** so a shell running `pkill -f vite` can kill itself. Kill by port (`lsof -iTCP:<port> -sTCP:LISTEN -t`).
- **Two dev servers in one checkout share `node_modules/.vite`,** and one re-optimizing its dependencies can break the other's pages. Give parallel sessions their own git worktree.
- **`pnpm docs` is pnpm's built-in "open a package's docs" command.** The docs dev server is `pnpm dev`.
- **Edits that silently don't land.** Prettier rewrites quotes and wrapping, so a later exact-match edit can miss. Re-read a file after formatting it and before trusting a test result.
- **Merges drop closing braces at seams** (TypeScript types, CSS layers, JSX). Check brace balance, and rebuild JSON files like `package.json` exports with a parser instead of text unions. After a merge, check `git diff --stat` against `develop` for whole sections removed.
- **Pushing workflow changes needs the `workflow` scope:** `gh auth refresh -h github.com -s workflow`.
