---
title: Tooling pitfalls
description: Releases, dev servers, merges and formatting
---

- **release-it only warns when its push is rejected,** and exits 0, which leaves a tag and a GitHub release for a version `main` never got; the next run then collides with that tag. The release workflow checks that the release commit reached the branch, and fails if it didn't.
- **`pkill -f` matches its own shell command line,** so a shell running `pkill -f vite` can kill itself. Kill by port (`lsof -iTCP:<port> -sTCP:LISTEN -t`).
- **Two dev servers in one checkout share `node_modules/.vite`,** and one re-optimizing its dependencies can break the other's pages. Give parallel sessions their own git worktree.
- **`pnpm docs` is pnpm's built-in "open a package's docs" command.** The docs dev server is `pnpm dev`.
- **Edits that silently don't land.** Prettier rewrites quotes and wrapping, so a later exact-match edit can miss. Re-read a file after formatting it and before trusting a test result.
- **Merges drop closing braces at seams** (TypeScript types, CSS layers, JSX). Check brace balance, and rebuild JSON files like `package.json` exports with a parser instead of text unions. After a merge, check `git diff --stat` against `develop` for whole sections removed.
- **Pushing workflow changes needs the `workflow` scope:** `gh auth refresh -h github.com -s workflow`.
