# Add a tool to WebUtilsPro

Anyone can add a tool, and as many as they like. If it helps you, it probably helps others too. You need to know a little React, and that's all.

No time to build it? [Suggest a tool](https://github.com/DHIMANvivek/webutilspro-issues/issues/new?title=Tool%20idea%3A%20), and maybe somebody else builds it.

## 1. Get the project running

Press **Fork** at the top of the [project page](https://github.com/DHIMANvivek/webutilspro-frontend), then run this with your own name in the address. You need Git and Node.js 18.17 or newer.

```bash
git clone https://github.com/YOUR-NAME/webutilspro-frontend.git
cd webutilspro-frontend
git checkout -b my-tool
npm install
npm run dev
```

Open <http://localhost:3000>. You don't need a key or a server of your own.

## 2. Add four things

This example adds a tool that turns text around. Use your own name in place of `reverse-text` everywhere.

**The entry in the list.** Add one line to [`lib/tools.ts`](lib/tools.ts), next to the tools of the same group. The homepage, the menu, the search and the sitemap are made from it.

```ts
tool('Data and text', 'reverse-text', 'Reverse Text', 'Turn a text around, letter by letter.', 'hello', 'olleh', 'reverse text backwards mirror'),
```

In this order: the group, the address, the name, one line about it, an example of what goes in, what comes out, and words that people may search for.

**The tool itself,** in `components/tools/ReverseText.tsx`:

```tsx
'use client';

import { useState } from 'react';

export default function ReverseText() {
    const [text, setText] = useState('');
    return (
        <div className="wup-sheet p-5">
            <label htmlFor="text" className="font-bold">Your text</label>
            <textarea id="text" value={text} onChange={(event) => setText(event.target.value)} className="input-field mt-2 h-32 font-mono" />
            <output htmlFor="text" className="mt-4 block break-words font-mono">{Array.from(text).reverse().join('')}</output>
        </div>
    );
}
```

If there is more logic than this, put it into its own file in `lib/`.

**The page,** in `app/tools/reverse-text/page.tsx`:

```tsx
import ReverseText from '@/components/tools/ReverseText';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Reverse Text Online',
    description: 'Turn any text around, letter by letter. Free, and your text stays in your browser.',
    canonical: '/tools/reverse-text',
});

export default function Page() {
    return (
        <ToolLayout id="reverse-text" title="Reverse Text" description="Type a text and get it back to front." related={['text-tools', 'base64']}>
            <ReverseText />
        </ToolLayout>
    );
}
```

**The text below it,** in `content/tool-notes/reverse-text.md`. Write `runs: device` if everything happens in the browser, or `runs: server` if it doesn't. The line about privacy is shown under the tool.

```md
runs: device
privacy: The text is turned around in this page. It is never uploaded.

---

## When you need this

Say what the tool is good for, and what it can't do.
```

## 3. Check it and send it

```bash
npm run build
```

This also finds mistakes in the types and missing texts. Then commit, push, and open a [pull request](https://github.com/DHIMANvivek/webutilspro-frontend/compare). Say in a sentence or two what your tool does, and add a screenshot. We try every tool before it goes live, and we may ask you to change something.

## What fits

- **It does one job,** and you can see what it does at a glance.
- **It works in the browser if it can.** If it has to send something away, the privacy line says what and where.
- **No tracking, no account, no keys in the code.**
- **The example in the list is real:** the tool gives exactly that result.
- **It works on a phone and with the keyboard.**
- **You wrote it, or you may share it.** Name the source if you build on somebody else's work.

Fixing or improving a tool that is already here is just as welcome.

Your code comes under the [MIT License](LICENSE), like the rest of the project.
