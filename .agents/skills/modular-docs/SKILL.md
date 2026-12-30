---
name: modular-docs
description: Rules for modular docs split into one-topic Markdown files that link to each other, from front matter and README indexes to splitting and linking. Use when adding, editing, splitting, moving or linking files in a docs folder that works this way, such as `contributing/` or `docs/`, or when asked to split a repo's docs into modules. Not for docs written for the project's users.
metadata:
  internal: true
---

# Modular docs

Each file is a module: it covers one topic, and other files link to it instead of repeating it. The modules live in one folder, such as `contributing/` or `docs/`. These rules cover only the files in that folder. `AGENTS.md` or the folder's index says which folder it is.

[example/README.md](example/README.md) is the index of a small set of docs that follows every rule here, for a made-up app. Read it before you set up a folder or split a file. Copy its shape, not its content.

Where the repo has rules of its own, follow those.

## A module

```md
---
description: Checks to run while you work and before a pull request
---

# Validation

Any Markdown that suits the topic.
```

- **One topic per file:** one thing, concept, flow or set of rules. The file name is the topic, in kebab-case, without its folder's name: `tests/unit.md`, not `tests/unit-tests.md`.
- **Front matter has a `description`,** on one line. It tells a reader of the index whether to open the file.
- **Front matter can be extended.** `description` is the only field for now. Add another when a reader or a tool needs it, with the same name and meaning in every file, and keep any field you don't recognize.
- **The body is free-form.** Use whatever Markdown makes the topic clear.

## Folders

- **Every folder has a `README.md`,** and it is only an index: a short intro, then a table that links each file and subfolder and gives its description. Rules and explanations go in modules.

## Splitting

Split a file when any of these is true:

- It passes 150 lines or 1,000 words. This is a soft limit, and words matter as much as lines, since a paragraph is one line.
- It covers two topics.
- Another file needs only a part of it.

Otherwise leave it whole: one page is easier to read than a folder of fragments.

- **To split a whole file,** such as `tests.md`, make a `tests/` folder, give each topic its own file there, add the `README.md`, and update the links to the old path.
- **To take one part out,** put it in a new file beside the old one. In the example, `comments.md` sits beside `code.md`, because `pull-requests.md` needs those rules too.

## Links

A Markdown link works like an import:

```md
Run the checks in [Validation](validation.md) before you open a pull request.
```

- **State a rule once,** and link to it everywhere else. When two files say the same thing, keep one copy.
- **Files outside the folder,** such as `AGENTS.md` or a package README, link to a module too, rather than repeat it.
- **Say when to read the target.** Unlike an import, a link loads nothing by itself, so give the reader a reason to open it.
- **Use relative paths,** which work on GitHub and in editors. Link a folder through its `README.md`, and a single section through its heading. Don't use `@path` imports: on GitHub and in most agents they are plain text.
- **What an agent must always know goes in `AGENTS.md`,** or the file the repo uses for that, as one line with a link to the module.
- **In a skill or agent file, the text of a link to a module is its path from the repo root,** since an agent may not know which folder its instructions came from.

## After a change

- **The index matches:** each file has a row in its folder's `README.md`, with the same description.
- **Links work,** including links from outside the folder to a file or heading you moved.
- **Nothing is lost:** after a split or a move, compare the old text with the new.
- **The repo's own check passes,** if it has one for its docs.
