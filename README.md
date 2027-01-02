# WebUtilsPro

The website behind [www.webutilspro.com](https://www.webutilspro.com): free tools for the small jobs of developers, and guides with our own measurements. Most tools work in the browser and send nothing to a server.

It is built with Next.js 14 (App Router), TypeScript and Tailwind CSS. The live tools (Webhook Inspector, OTLP Inspector, Sketch Board, MCP Tester) and the contact form use a separate [backend](https://github.com/DHIMANvivek/webutilspro-backend).

## Run it

You need Node.js 18.17 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Then open <http://localhost:3000>. Without a backend of your own, the site uses the public one.

```bash
npm run build   # what Vercel runs; it also checks all types
npm start
```

## Where things are

| Folder | What is in it |
|---|---|
| `app/` | The pages, and the few routes that have to run on a server: `api/steam`, `api/analyze-headers`, `api/robots`, `api/geoip`, `api/passport`, `api/mcp` |
| `components/tools/` | One component or folder per tool |
| `components/bench/` | The parts that tools share: the sheet, the panes, the fields |
| `lib/` | The logic of the tools, without any user interface |
| `lib/tools.ts` | The list of all tools. The homepage, the menu, the search and the sitemap are made from it |
| `content/tool-notes/` | The text under each tool, one Markdown file per tool |
| `content/guides/` | The guides |
| `app/aviator/`, `lib/aviator.ts` | The page of our desktop app. It asks GitHub once an hour for the newest release of [opensky-voice](https://github.com/DHIMANvivek/opensky-voice) |
| `content/pages/` | About, privacy policy, terms and disclaimer |
| `public/data/` | The measurements behind the guides, as CSV files |

## Change a text

Every text is a Markdown file. You can edit it right on GitHub. The lines at the top hold facts such as the title, the description and the date. When you change what a guide or a policy says, change its date too.

## Add a tool

1. Add it to `lib/tools.ts` with an example of what goes in and what comes out.
2. Write its logic in `lib/` and its component in `components/tools/`.
3. Create `app/tools/<id>/page.tsx`. Any existing page shows the pattern.
4. Write `content/tool-notes/<id>.md`. The build stops if it is missing, or if the line about privacy is.

## Add a guide

Put a Markdown file into `content/guides/`. Two kinds of blocks are special: `bars` draws a chart from lines like `label | value`, and `pictures` puts images next to each other. The existing guides show both. A guide that compares published facts instead of running a test has a line `checked:` in place of `date:`.

The rule for guides: every number comes from a test of our own or from a linked source, and the text says how the test was done and what it can't show.

## License

The code is available under the MIT License. The texts and measurements are covered by the [terms of the website](https://www.webutilspro.com/terms).

## Something is broken?

Please open an [issue](https://github.com/DHIMANvivek/webutilspro-issues/issues), or use the [contact page](https://www.webutilspro.com/contact).
