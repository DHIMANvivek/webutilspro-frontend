runs: device
privacy: The text is put together in your browser. The preview loads its badges from shields.io, as GitHub does later.

---

## Where the file goes

**For your profile:** create a public repository with exactly the same name as your user name. For `octocat` that is `octocat/octocat`. GitHub tells you that this is a special one. Put the text into its `README.md`, and it appears at the top of your profile.

**For a project:** save it as `README.md` in the main folder. GitHub, GitLab and npm all show it there.

## What readers look for

Most people decide within seconds whether a project is for them. Answer their questions in the order they ask them:

1. **What is it?** One sentence. Not "a powerful, flexible solution", but "Turns CSV files into charts from the command line."
2. **What does it look like?** A screenshot or a short recording does more than a page of features.
3. **How do I start?** One command to install it, and the smallest example that does something.
4. **Is it alive?** A version badge and a recent release answer that by themselves.
5. **May I use it?** Without a licence, nobody has the right to, even if the code is public.

The example must run when somebody copies it. Try it in an empty folder before you publish. It is the part that breaks most often.

## Less is more on a profile

Forty logos say nothing, because nobody is good at forty things. Pick the six or eight you would like to be asked about. Two sentences on what you are working on tell more than any badge.

The cards with streaks and statistics come from free services run by volunteers. They are sometimes slow or offline, and visitors then see a broken picture. While we were building this page, one of the best-known ones answered with "deployment paused", so we don't offer it. Two that worked are included. Look at your profile from time to time.

## Markdown that works on GitHub

- Pictures: `![What it shows](docs/screen.png)`. A path inside the project works, so you don't need a picture host.
- A part that folds open: put it between `<details><summary>More</summary>` and `</details>`, with an empty line after the first tag.
- A note in a coloured box: start a quote with `> [!NOTE]`. Places that don't know it show a normal quote instead.

If you want to see how other Markdown turns out, use the [Markdown converter](/tools/markdown-to-html).
