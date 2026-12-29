runs: device
privacy: The code is written in your browser. The JSON you paste, including real names or emails in it, isn't sent.

---

## One example, six files

Paste an answer from an API once, and take what you need:

| Choose | You get |
|---|---|
| TypeScript | An `interface` for each kind of object |
| Zod | A schema that checks data while the program runs |
| Mongoose | A model for MongoDB |
| Prisma | A model for PostgreSQL or MySQL |
| React | A hook for TanStack Query that loads the data and handles errors |
| Test data | A function that makes up realistic entries with Faker |

## Why TypeScript alone isn't enough

Types disappear when the program is built. This line compiles, whatever the server sends:

```
const user = (await response.json()) as User;
```

If the server renames a field next month, nothing complains here. The error appears somewhere else, as "cannot read properties of undefined". Checking the answer with the Zod schema turns this into a clear message at the right place:

```
const user = userSchema.parse(await response.json());
```

With Zod you don't need both files. `z.infer<typeof userSchema>` gives you the type for free.

## A good example makes good types

The code can only be as complete as the JSON. Three habits help:

- **Paste a list with several entries.** The tool compares them. A field that is missing in one becomes optional, and one that is sometimes `null` is marked as such.
- **Include a full list and an empty one.** From `"items": []` alone, nobody can tell what an item looks like. The type becomes `unknown[]`.
- **Watch the numbers.** A price of `12` looks like a whole number. In TypeScript both are `number`, but Zod and Prisma make a difference.

Give the outer object a name in *Call it*. The names inside come from the fields: `customer` becomes `Customer`, and a list called `items` holds an `Item`.

## If you have an official description

An example shows one answer. An OpenAPI file or a GraphQL schema describes all of them. If the API offers one, generate the types from it with `openapi-typescript` or GraphQL Code Generator, and use this page for the many APIs that offer neither. For GraphQL types and TypeScript, see the [Zod generator](/tools/zod-schema-generator).
