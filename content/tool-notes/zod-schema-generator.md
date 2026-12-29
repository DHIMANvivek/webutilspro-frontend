runs: device
privacy: The schema is made in this page. Your data and your types stay on your device.

---

## What it reads from your JSON

An example says more than "this is text". The generator looks at the values too:

| In your example | Zod 4 | Zod 3 |
|---|---|---|
| `"ana@site.com"` | `z.email()` | `z.string().email()` |
| `"2026-12-29T10:00:00Z"` | `z.iso.datetime({ offset: true })` | `z.string().datetime({ offset: true })` |
| `"2026-12-29"` | `z.iso.date()` | `z.string().date()` |
| `7` | `z.int()` | `z.number().int()` |
| `7.5` | `z.number()` | `z.number()` |
| a UUID | `z.uuid()` | `z.string().uuid()` |

Zod 4 moved the checks for emails, dates and links out of `z.string()`. The old spelling still runs in version 4, but it is marked as outdated. Check your `package.json` and pick the version you have.

## Give it more than one example

One object can't show which fields are sometimes missing. Paste a list with several, and the generator compares them:

- A field that is missing from some of them becomes `.optional()`.
- A field that is `null` in some becomes `.nullable()`.

These two are different, and mixing them up is the most common reason a good schema refuses real data. *Optional* means the name isn't there. *Nullable* means it is there and holds null.

TypeScript and GraphQL already say which fields may be missing, so there one type is enough. In GraphQL every field may be null unless it has a `!`.

## Before you use it

The schema describes the example, and an example is only a sample. Look for three things:

1. **Numbers that happened to be whole.** A price of `7` gives `z.int()`, and `7.50` will be refused tomorrow.
2. **Text with a fixed set of values**, such as a status. Change `z.string()` to `z.enum(["open", "paid"])` yourself.
3. **Limits.** Nobody can read a maximum length out of one example. Add `.max(200)` where your database has a limit.

Use `safeParse` for data from outside. It returns the problems instead of throwing an error.
