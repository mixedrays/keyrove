---
name: modular-docs
description: Rules for developer docs split into one-topic Markdown files that link to each other, from front matter and README indexes to splitting and linking. Use when adding, editing, splitting, moving or linking files in `contributing/`, or when asked to split a repo's developer docs into modules. Not for the website docs.
metadata:
  internal: true
---

# Modular docs

Each file is a module: it covers one topic, and other files link to it instead of repeating it.

## A module

```md
---
description: Checks to run while you work and before a pull request
---

# Validation

The text starts here, and its headings start at `##`.
```

- **One topic per file:** one thing, concept, flow or set of rules. The file name is the topic, in kebab-case, without its folder's name: `site/search.md`, not `site/site-search.md`.
- **Front matter has a `description`,** on one line. It tells a reader of the index whether to open the file. More fields may come later.
- **One H1, right after the front matter.** It is the file's title, and the index uses the same words.

## Folders

- **Every folder has a `README.md`,** and it is only an index: a short intro, then a table with the title and description of each file and subfolder. Rules and explanations go in modules.
- **Two levels of folders at most,** such as `site/writing/`.

## Splitting

Split a file when any of these is true:

- It passes 150 lines or 1,000 words. This is a soft limit, and words matter as much as lines, since a paragraph is one line.
- It covers two topics.
- Another file needs only a part of it.

Otherwise leave it whole: one page is easier to read than a folder of fragments.

To split `search.md`, make a `search/` folder, give each topic its own file there, add the `README.md`, and update the links to the old path. To take one part out, put it in a new file beside the old one, such as `comments.md` beside `code.md`.

## Links

A Markdown link works like an import:

```md
Run the checks in [Validation](validation.md) before you open a pull request.
```

- **State a rule once,** and link to it everywhere else. When two files say the same thing, keep one copy.
- **Say when to read the target.** Unlike an import, a link loads nothing by itself, so give the reader a reason to open it.
- **Use relative paths,** which work on GitHub and in editors. Link a folder through its `README.md`, and a single section through its heading. Don't use `@path` imports: on GitHub and in most agents they are plain text.
- **What an agent must always know goes in `AGENTS.md`,** as one line with a link to the module.
- **In `.agents/`, the link text is the path from the repo root,** since an agent may not know which folder its instructions came from.

## In keyrove

These rules cover every file in [contributing/](../../../contributing/README.md), the guides for people and agents working on keyrove. The docs for people using it are separate: the site's pages in `apps/docs/content`, the root `README.md` and `packages/keyrove/README.md`, which follow [contributing/site/writing/README.md](../../../contributing/site/writing/README.md).

### Files outside these rules

The root `README.md`, `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md` and `GLOSSARY.md`, package READMEs and everything in `.agents/` keep the format their readers and tools expect. They still link to a module rather than repeat it.

### Checks

`pnpm lint` runs `scripts/check-contributing.mjs`. It fails on a missing description, a file that doesn't open with an H1 or has more than one, a link to a file or heading that doesn't exist, and an index that misses a file or shows another title or description for it. A file over the size limit gets a warning.
