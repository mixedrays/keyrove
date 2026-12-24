# Contributing to keyrove

> **Draft.** This guide is a work in progress. The basics below are enough to
> get a change in; the rest will be filled in later.

## Setting up

The repository is a pnpm monorepo.
[contributing/README.md](contributing/README.md#setup) describes the packages and
the scripts, and [contributing/docs-site.md](contributing/docs-site.md) how the
docs site is built.

```sh
pnpm install
pnpm dev
```

## Branches

Work happens on `develop`; `main` only receives merges from `develop`. Start
every change from an up-to-date `develop`:

```sh
git switch develop
git pull
git switch -c feat/short-description
```

Name the branch after the type of change, as
[contributing/commits.md](contributing/commits.md#pull-requests-and-branches)
says. When the change is ready, push the branch and open a pull request into
`develop`, not `main`.

## Before opening a pull request

Run the same checks CI runs:

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm test:browser
pnpm build
```

`pnpm test:browser` needs Chromium installed once; see
[Browser tests](contributing/tests.md#browser-tests).

`pnpm format` fixes formatting.

There are two READMEs. The root `README.md` is a short entry point that links to
the docs site; `packages/keyrove/README.md`, published to npm, adds the
features, the exports and the attributes table. A change to the public API
usually touches the package README and the docs under `apps/docs/content`, and
the root README only if the basic example changes. Docs pages follow
[contributing/docs-writing.md](contributing/docs-writing.md), and demos
[contributing/examples.md](contributing/examples.md).

## Commit messages

Commits and pull request titles follow
[contributing/commits.md](contributing/commits.md). The changelog and the next
version come from their types, so the type matters.

## Bugs and proposals

Open an [issue](https://github.com/mixedrays/keyrove/issues) with a minimal
reproduction for a bug, or a short description for a change, before starting on
anything large.

## Still to be written

- How pull requests are reviewed.

## License

By contributing, you agree that your contributions will be licensed under the
[MIT license](LICENSE).
