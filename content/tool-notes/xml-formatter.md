runs: device
privacy: Your XML is read by this page on your own device. Nothing is uploaded.

---

## Why the parser stopped

XML has few rules, but it doesn't forgive. These are the usual reasons a document is refused:

| Broken | What is wrong | Works |
|---|---|---|
| `<p>Fish & chips</p>` | A single `&` starts a code such as `&amp;` | `<p>Fish &amp; chips</p>` |
| `<if>5 < 6</if>` | A `<` always starts a tag | `<if>5 &lt; 6</if>` |
| `<item id=7/>` | Values need quotes | `<item id="7"/>` |
| `<Item>x</item>` | Capitals must match | `<Item>x</Item>` |
| `<a/><b/>` | Only one outer element is allowed | `<list><a/><b/></list>` |

Web browsers accept most of the left column in HTML, which is why these mistakes are easy to carry over.

## How XML becomes JSON

XML has attributes and an order. JSON has lists. There is no official way to turn one into the other, so every converter makes its own choices. Here an attribute gets an `@` in front, and text beside it goes into `#text`:

```
<items><item sku="A">Tea</item></items>

{ "items": { "item": { "#text": "Tea", "@sku": "A" } } }
```

**Watch out for lists with one entry.** With two items you get a list. With one item you get the item itself, as above, because the document doesn't say that more could follow. Code that reads the result has to expect both. In JavaScript, `[].concat(data.items.item)` turns either one into a list.

Numbers stay text unless you ask for numbers. That protects values such as `0071`, which would become 71.

## Formatting can change a document

Adding spaces is harmless in a settings file. It isn't inside running text: in `<p>Hello <b>you</b></p>` an extra line break would show up as a space. The formatter keeps an element on one line when it mixes text and tags. Minify removes comments as well as spaces.

The check here is for *well-formed* XML, meaning it can be read at all. Whether it follows a certain schema (XSD or DTD) is a separate question, which this page doesn't answer.
