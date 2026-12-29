runs: device
privacy: The formatters are loaded into your browser and work there. Your code isn't uploaded.

---

## The same result as in your editor

This page uses [Prettier](https://prettier.io), the formatter behind the "Format document" command in many editors, for JavaScript, TypeScript, HTML, CSS, JSON, Markdown and YAML. SQL is handled by [sql-formatter](https://github.com/sql-formatter-org/sql-formatter), because every database has its own words. Choose yours if you use something special, such as `$$` in PostgreSQL or backticks in MySQL.

If your team has a `.prettierrc` file, set the same width, quotes and indent here and you get the same output.

## What changes, and what never does

A formatter reads your code and prints it again from scratch. It changes spaces, line breaks, quotes, brackets around single arguments, and semicolons. It does not rename anything, remove unused code or fix bugs.

In HTML there is one more thing to know. Spaces between words can be visible on the page, so Prettier sometimes breaks lines in odd places:

```
<a href="/soup">Soup</a
><a href="/pie">Pie</a>
```

This looks strange, but it is on purpose. A normal line break there would add a gap between the two links.

## When it refuses

Code with a mistake can't be formatted. You get the line and the column instead. The usual causes:

- **A bracket or a quote is missing.** The mistake is often above the line that is named.
- **The wrong language is chosen.** Types such as `name: string` only work under TypeScript.
- **It is only a piece.** An object on its own, `{ a: 1, b: 2 }`, isn't a complete JavaScript statement. Put `const x =` in front, or choose JSON.
- **Template code.** Tags such as `{{ name }}` or `<?php … ?>` aren't part of HTML and can confuse the formatter.

## Stop talking about style

Formatting by hand is a habit you can switch off. Install the formatter in your project once, and let it run before every commit:

```
npm install --save-dev prettier
npx prettier --write .
```

Do this in a commit of its own. If you mix it with real changes, nobody can review them. You can add the ID of that commit to a file named `.git-blame-ignore-revs`, and GitHub leaves it out when it shows who wrote a line.
