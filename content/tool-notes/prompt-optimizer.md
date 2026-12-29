runs: device
privacy: Your prompt is checked in this page and not sent to us. It only leaves your device if you press one of the buttons for Claude or ChatGPT.

---

## What is the Prompt Optimizer?

It's a checklist that knows what you are asking for. An AI can't look over your shoulder. Whatever your prompt leaves out, it fills in with the most common guess, and that's why so many answers sound the same.

This page reads your prompt, finds the kind of task, and shows the questions that the AI would have to answer for itself. You answer the ones that matter, and the clearer prompt is put together as you go. It never makes up facts for you.

## Before & After Examples

**Before:** `write a good email to my customers about the new opening hours`

Five of the seven points for a piece of writing are missing, and two words could mean anything: *good* and *new*. After five short answers, the prompt reads:

```
Write a good email to my customers about the new opening hours.

What you need to know:
- Goal: after reading, they should know when we are open
- These facts must be in it, and nothing that isn't here: From 1 February
  we open at 8:00 instead of 9:00, Monday to Friday. Saturday stays the same
- Leave out: Buzzwords and exclamation marks

Your answer:
- Tone: Friendly and plain
- Length: About 100 words

If anything important is missing or unclear, ask me before you start.
Don't guess.
```

The first version can only produce an email with gaps, or with opening hours that somebody invented.

## How to Use the Prompt Optimizer

1. **Type your prompt the way you always do.** Short and messy is fine.
2. **Check the kind of task** above the box. The questions for code are different from those for a letter.
3. **Answer two or three questions.** You don't have to fill in everything. Skip what you don't care about, because a rule that doesn't matter to you only narrows the answer.
4. **Copy the result** into ChatGPT, Claude, Gemini or whatever you use. It's plain text and works everywhere.

If you'd rather have an AI rewrite it, use the buttons at the bottom. Some versions of Chrome can even do it on your own computer.

## Key Prompt Engineering Principles

**Say what you'll do with the answer.** "Explain solar panels" gives you a school essay. "Explain solar panels, because I have to decide by Friday whether to put some on a north-facing roof" gives you an answer about north-facing roofs.

**Show one example.** Two sentences in the style you like say more than ten adjectives.

**Say what you want, not only what you don't.** "Write in full paragraphs" works better than "no bullet points".

**Keep your text and your instructions apart.** Put a long quote between `"""` marks. Otherwise a sentence inside it can be taken for an order.

**Leave out the tricks.** Capital letters, threats and "you are a world-class expert" matter less than they once did. [Anthropic's own advice](https://claude.com/blog/best-practices-for-prompt-engineering) is to be clear and specific, give the reasons, and let the model say when it doesn't know.

**The second message counts too.** If the answer is nearly right, say what's wrong with it. That's quicker than looking for the perfect first prompt.

## Frequently Asked Questions

### Is this an AI?

No. It's a set of rules that we wrote, so the same prompt always gives the same result, and it costs nothing to run. The buttons at the bottom are the only part that involves an AI.

### Does a longer prompt give a better answer?

Only if the extra words carry information. One fact that nobody else knows, such as your budget or your reader, is worth more than a paragraph about quality.

### Is there a limit?

No. There's no account and no daily number of tries either.

### What shouldn't I put into a prompt?

Passwords, keys, and other people's personal details. If you want to ask about a log or a config file, run it through the [secret remover](/tools/redact-text) first.
