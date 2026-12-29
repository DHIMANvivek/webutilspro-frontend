runs: device
privacy: The text is made up on your device each time you press the button.

---

## Where the words come from

They look like nonsense, and they are, but with a source. The text goes back to *De finibus bonorum et malorum*, a book on ethics that Cicero wrote in 45 BC. "Lorem" isn't a word at all. It is the second half of *dolorem*, pain. The original sentence says that nobody loves pain for its own sake.

Somebody cut it up and shuffled it so that a reader sees the shape of the text and doesn't start reading. Sheets of dry-transfer letters made it popular with designers in the 1960s, and page layout programs took it over in the 1980s.

## How much do you need?

In this generator a sentence has 6 to 15 words, and a paragraph 4 to 7 sentences. That makes roughly 40 to 80 words per paragraph. As a guide for a layout:

| For | Ask for |
|---|---|
| A button or a menu item | 1 to 3 words |
| A heading | 4 to 8 words |
| A card in a shop or a blog list | 1 or 2 sentences |
| An article page | 5 paragraphs or more |

## Filler text hides problems

A design that looks perfect with Lorem Ipsum can break with real content. Test these before you show it to anyone:

- **A very long word.** German has *Geschwindigkeitsbegrenzung* (speed limit). Does it run out of its box on a phone?
- **Text that is twice as long.** English gets longer in most translations. A short label can double.
- **No text at all.** What does the card look like for a product without a description?
- **Accents and other scripts.** `Ærøskøbing`, `Dvořák` and `東京` show whether your font has the letters.
- **Real names and prices.** `1.299,00 €` needs more room than `$9`.

If you already know what a page is about, write a rough version of the real sentences. The design gets better, and nobody has to swap the text later.

## Before you publish

Search the finished site for "lorem". It happens to everyone. Filler text on a live page looks unfinished to visitors, and search engines index it like any other text. In an editor, this search finds leftovers in a whole project:

```
grep -rin "lorem ipsum" src/
```
