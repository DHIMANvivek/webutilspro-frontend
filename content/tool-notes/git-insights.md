runs: device
privacy: Your browser asks GitHub or GitLab directly. A log that you paste is read on this page and goes nowhere.

---

## How the score works

Every commit starts with 100 points and loses some for each thing that makes it harder to read later:

| Problem | Points | Example |
|---|---:|---|
| Says too little | −45 | "fix", "update files", "wip" |
| First line longer than 72 characters | −20 | It gets cut off in `git log` and on GitHub |
| Not written as a command | −15 | "Added search" instead of "Add search" |
| No empty line after the first one | −15 | Git takes the whole text for the title |
| Ends with a full stop | −5 | A title has none |

Merge commits and bots such as Dependabot are left out, because nobody wrote those messages by hand. So are the numbers that GitHub adds, such as `(#1234)`. Prefixes like `feat:` or `parser:` are fine and don't count against you.

## What good projects look like

We ran the last 200 commits of four large projects through it on 29 December 2026:

```bars
Average score, out of 100
git/git | 100
facebook/react | 98
inkscape (GitLab) | 97
vercel/next.js | 94
```

A number this high is normal for projects where every change gets reviewed. For a private project, anything above 80 is good. The other figures often say more: 94% of React's commits explain themselves in a longer text below the title.

## A message worth writing

```
Stop the cart from losing items after login

The cart was saved under the session ID, which changes when
somebody signs in. Use the customer ID instead.
```

The title finishes the sentence "If you apply this commit, it will …". The text says *why*, because the code already shows what. In two years, somebody will run `git blame` on this line and be glad. It will probably be you.

## Limits

- GitHub answers 60 questions an hour without an account, and one report needs five. So you can look at about 12 projects an hour.
- Only public projects can be loaded. For a private one, run `git log -200` and paste the result.
- The rules are written for English. Messages in other languages lose no points for grammar, but "too little" can be wrong.
- The score measures form. A message can be perfectly formed and still be untrue.
