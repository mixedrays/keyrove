---
title: Packaging
description: The exports map, minifiers and tree-shaking
---

- **`require` needs a `default` condition.** An exports map with only `import` made `require('@mixedrays/keyrove')` fail with `ERR_PACKAGE_PATH_NOT_EXPORTED`, even on Node versions that can require an ES module.
- **A minifier renames constants but never object keys,** and a bundler drops an unused constant but not an unused key. Attribute names are flat constants for both reasons.
- **A top-level call survives tree-shaking.** `dist` is one file, so `sideEffects: false` drops it whole or not at all: with one name imported, a bundler keeps every module-level call and what it reaches. Mark the call `/* @__PURE__ */`, on the call itself; a spread around it is not covered. The size check catches a missing mark.
