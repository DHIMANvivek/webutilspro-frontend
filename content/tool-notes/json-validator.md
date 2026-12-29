runs: device
privacy: Your JSON is checked by this page, on your own device. Nothing is sent anywhere.

---

## The same mistake, in six programs

Every program has its own words for a problem. We gave this text to six of them. The comma after the 7 is missing:

```
{"id": 7 "ok": true}
```

| Program | What it says |
|---|---|
| Chrome, Edge, Node.js | Expected ',' or '}' after property value in JSON at position 9 (line 1 column 10) |
| Firefox | JSON.parse: expected ',' or '}' after property value in object at line 1 column 10 of the JSON data |
| Safari | JSON Parse error: Expected '}' |
| Python 3.14 | Expecting ',' delimiter: line 1 column 10 (char 9) |
| PHP 8.6 | Syntax error near location 1:10 |
| Go 1.27 | invalid character '"' after object key:value pair |

The position in these messages is where the program gave up, which is just after the real mistake. That is why the line you are sent to often looks fine: check the end of the line above it. Safari gives no position at all. The [guide to JSON error messages](/guides/json-error-messages) goes through 19 mistakes this way.

## What usually breaks a file

- **A comma after the last item.** JavaScript allows it, JSON does not.
- **Single quotes, or names without quotes.** JSON only knows double quotes.
- **Comments.** JSON has none. Files that contain them, such as `tsconfig.json`, are read by programs that make an exception.
- **Words from Python or JavaScript**, such as `None`, `True`, `undefined` or `NaN`.
- **A web page instead of JSON.** "Unexpected token '<'" means the server answered with HTML, often a login or error page. The JSON is fine, because there is none. Look at the address and the status code.

If there is more than one of these in the file, the [JSON repair tool](/tools/json-repair) fixes them all and lists what it changed.

## Valid, but still wrong

Some files pass every check and lose data later. This page warns about two cases:

- **Long numbers.** `12345678901234567890` is valid JSON, but JavaScript reads it as `12345678901234567000`. IDs of this length should be text.
- **The same name twice in one object.** Most programs quietly keep the last value and drop the first.

The formatter only changes spaces and line breaks. Numbers such as `19.90` and those long IDs come out exactly as you wrote them.
