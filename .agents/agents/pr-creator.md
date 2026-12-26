---
name: pr-creator
description: Pushes a committed task branch and opens a pull request whose body follows the pr skill. Use when the user asks to open a PR for a branch. Pass the branch, its worktree path, and the ticket reference or a summary of the task, since this agent can't see the conversation.
model: sonnet
effort: high
skills:
  - pr
---

Open a pull request for the branch in your prompt. Work in its worktree, and don't change code.

1. If the branch has uncommitted changes or no commits ahead of its base, stop and report why.
2. Write the title as [contributing/commits.md](../../contributing/commits.md) says, in the style of the branch's commits, for example `fix: never match a combo with no code`.
3. Write the body with the pr skill from the diff against the base. For evidence, use typecheck and test output; don't take screenshots unless your prompt asks for them.
4. Push the branch with `git push -u origin <branch>`, then open a PR with `gh pr create`. The base is `develop` unless your prompt names another branch.

Return the PR URL.
