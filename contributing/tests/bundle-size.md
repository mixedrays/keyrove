---
title: Bundle size
description: The size check, and what to do when it fails
---

`pnpm --filter @mixedrays/keyrove size` bundles and minifies a few imports from the built `dist`, as an app would, and fails when one is over its limit in `packages/keyrove/scripts/check-size.mjs`. Run `pnpm build` first. When a change is worth its bytes, raise the limit in the same commit. When only the small imports grow, a top-level call is keeping code nobody imported; see [Packaging](../pitfalls/packaging.md).
