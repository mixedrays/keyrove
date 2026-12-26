---
title: Branching
description: Branch roles and names, and how pull requests merge
---

Work happens on `develop`; `main` only receives merges from `develop`.

## Branches

Start every change from an up-to-date `develop`:

```sh
git switch develop
git pull
git switch -c feat/short-description
```

**A branch name** starts with the type of its change: `feat/`, `fix/`, `refactor/`, `docs/` or `chore/`, then a short description, like `feat/shared-group-entry`.

## Pull requests

- **Open it into `develop`,** not `main`, once the change is ready and the branch pushed.
- **A pull request's title** follows the [commit format](commits.md#format), in the style of its commits.
- **Pull requests are merged with a merge commit,** so every commit on a branch reaches `main` as written, not only the title. Each one has to stand on its own in the changelog.
