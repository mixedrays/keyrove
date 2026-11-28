# Commits

Commits and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org/). There is no changeset file: the [release](releasing.md) derives the next version and the changelog from the commits since the last tag, so the type says what a change means to people using the library. These rules live here only; link to this file rather than repeating them.

## Format

```text
<type>[(<scope>)][!]: <subject>
```

- **The subject** is lowercase and imperative, with no period at the end. It becomes the changelog line as written, so write it for a reader of the changelog: "stop group walks at the listener's element", "add exit and enter keys to move between nested roots".
- **A scope** is optional, and names a part of the repo outside the library: `docs`, `bench`. A change to the library takes none. release-it writes its own commits as `chore(release): vX.Y.Z [skip ci]`.
- **A breaking change** takes `!` after the type or scope (`feat!:`), or a `BREAKING CHANGE:` footer that says what to change.

## Types

| Type          | For                                                            | Releases | Changelog section        |
| ------------- | -------------------------------------------------------------- | -------- | ------------------------ |
| `feat`        | Something new the library does                                 | Minor    | Features                 |
| `fix`         | Wrong behavior put right                                       | Patch    | Bug Fixes                |
| `perf`        | The same behavior, faster                                      | Patch    | Performance Improvements |
| `revert`      | Undoing an earlier commit                                      | Patch    | Reverts                  |
| `docs`        | The docs site's content, READMEs, JSDoc and contributor guides | Nothing  | Left out                 |
| `refactor`    | Code that changes shape but not behavior                       | Nothing  | Left out                 |
| `test`        | Tests only                                                     | Nothing  | Left out                 |
| `style`       | Formatting only                                                | Nothing  | Left out                 |
| `build`, `ci` | The build setup and the workflows                              | Nothing  | Left out                 |
| `chore`       | Tooling, dependencies and versions                             | Nothing  | Left out                 |

- **A breaking change releases a major,** whatever its type.
- **`feat`, `fix`, `perf` and `revert` release the library whatever their scope,** so use them only for changes to `@mixedrays/keyrove`. A change to the docs site or the benchmark takes another type, like `docs:`, `refactor(docs):` or `chore(bench):`.
- **A type outside this table releases nothing and is left out of the changelog,** so don't invent one.

## Pull requests and branches

- **A pull request's title** follows the same format, in the style of its commits.
- **Pull requests are merged with a merge commit,** so every commit on a branch reaches `main` as written, not only the title. Each one has to stand on its own in the changelog.
- **A branch name** starts with the type of its change: `feat/`, `fix/`, `refactor/`, `docs/` or `chore/`, then a short description, like `feat/shared-group-entry`.
