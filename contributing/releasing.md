---
description: The release workflow, publishing to npm and the docs version
---

# Releasing

`@mixedrays/keyrove` is the one package that goes to npm. The docs site and the benchmark are private and never published.

There is no changeset file: the next version and the changelog come from the conventional commits since the last tag. [Commits](commits.md) says which types release what.

## Release

Work reaches `main` [through `develop`](branching.md). A release happens in two halves: CI cuts it, and the npm publish is done by hand.

1. Merge a pull request from `develop` into `main`. The [Release workflow](../.github/workflows/release.yml) runs release-it, which derives the next version from the conventional commits since the last tag, bumps `packages/keyrove/package.json`, updates the changelog, commits and tags `vX.Y.Z` on `main`, and creates the GitHub release. A merge with no commit of a releasing type ([Commits](commits.md#types)) releases nothing.
2. Once the workflow has finished, publish that version from an up-to-date `main`:

   ```sh
   git switch main
   git pull
   npm login
   pnpm publish:npm
   ```

`pnpm publish:npm` builds, type-checks and tests the library before publishing it. pnpm refuses to publish from a branch other than `main`, from a dirty working tree, or from a `main` behind its remote. If the version is already on npm, it publishes nothing.

- **release-it's settings** are in [packages/keyrove/.release-it.json](../packages/keyrove/.release-it.json): it runs only on `main`, type-checks and tests before it starts, commits as `chore(release): vX.Y.Z [skip ci]`, and leaves npm alone (`"publish": false`).
- **A rejected push fails the run.** release-it only warns when its push is rejected, so the workflow checks that the release commit reached `main` afterwards; see [Tooling pitfalls](pitfalls/tooling.md).
- **The release commit lands on `main` only,** so `develop` shows the previous version and changelog until `main` is merged back into it.
- **The docs deploy once the workflow finishes,** through [deploy-docs.yml](../.github/workflows/deploy-docs.yml), so the site shows the new version before it's on npm; see [Build and deploy](site/build.md#deploy).

## The docs version

The docs site shows the library's version and never its own. The footer, the About page, the landing page's structured data, every `.md` twin, `llms.txt` and `llms-full.txt` take it from `packages/keyrove/package.json` through [apps/docs/build/meta.ts](../apps/docs/build/meta.ts), so a release updates them all and there is nothing to edit by hand.

The docs app's own version, in `apps/docs/package.json`, is internal and has no effect on the site. Nothing bumps it automatically: change it by hand in a `chore:` commit when the docs change in a release.
