runs: device
privacy: This page never sees your repository. It only fills your names into the commands.

---

## Before you type anything

Two commands tell you where you stand, and neither changes anything:

```
git status
git log --oneline -5
```

The first one shows which files have changes that aren't committed. That matters, because **Git can bring back almost everything that was committed, and almost nothing that wasn't**. If you are unsure, save your work on a spare branch first: `git switch -c backup`, then `git add -A` and `git commit -m "backup"`.

## Three commands that sound alike

| | What it does | Use it when |
|---|---|---|
| `git restore` | Changes files back. Leaves commits alone | You want to throw away edits |
| `git reset` | Moves your branch to another commit | The commits are still only on your computer |
| `git revert` | Adds a new commit that undoes an old one | Others already have the commit |

`git reset` comes in strengths. `--soft` keeps your changes ready to commit. `--keep` stops if it would overwrite something. `--hard` overwrites without asking, and is the one to be careful with.

## The safety net: reflog

Git writes down every place your branch has pointed to, also after a reset, a rebase or a deleted branch:

```
git reflog
```

Each line has an ID. `git branch rescue ID` puts a name on that state, and your commits are back. Git keeps unreachable commits for at least 30 days, so there is no reason to panic. The list exists only on your own computer, so a fresh clone doesn't have it.

## Already pushed?

Choose *Yes, it is on the server* above and the commands change. A pushed commit may already be on the computers of other people. If you remove it, their Git gets confused, and the commit often comes back with their next push. Undo it with a new commit instead.

The one exception is a branch that only you use. There, `git push --force-with-lease` is fine. Unlike plain `--force`, it stops if somebody else has pushed in the meantime.

## How we checked the commands

The page covers 24 situations. For each one, a script creates a small repository, makes the mistake on purpose, runs the commands exactly as they are shown here, and checks that the files and the history are right afterwards.
