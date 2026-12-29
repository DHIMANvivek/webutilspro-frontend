title: JSON error messages explained: 19 mistakes, 7 programs
description: What does "Unexpected token < in JSON" mean? We gave 19 broken JSON texts to Chrome, Firefox, Safari, Python, PHP, Go and jq. Find your message and the fix.
lead: The same mistake has a different name in every program. We gave 19 broken texts to seven JSON readers and wrote down what each one says, what it means, and what to do.
finding: 19 × 7 | broken texts and programs. Find the message you see, and the mistake behind it
date: 2026-12-29
tools: json-repair, json-validator, yaml-tools
---

## Find your message

Search this page for a few words of your message with Ctrl+F (⌘F on a Mac). Leave out the numbers, because the position is different in your text.

Three rules help with any message:

1. **The position is where the program gave up.** The mistake is there or just before it, often at the end of the line above.
2. **Only the first mistake is reported.** After you fix it, the next one may show up.
3. **Before you search for a missing comma, look at the first characters.** If the text starts with `<`, or if it's empty, you don't have a JSON problem.

## A web page instead of JSON

```
<!DOCTYPE html>
<html>…
```

| Program | Message |
|---|---|
| Chrome, Edge, Node.js | `Unexpected token '<', "<!DOCTYPE "... is not valid JSON` |
| Firefox | `JSON.parse: unexpected character at line 1 column 1 of the JSON data` |
| Safari | `JSON Parse error: Unrecognized token '<'` |
| Python 3.14 | `Expecting value: line 1 column 1 (char 0)` |
| PHP 8.6 | `Syntax error near location 1:1` |
| Go 1.27 | `invalid character '<' looking for beginning of value` |
| jq 1.8 | `Invalid numeric literal at line 1, column 10` |

**What happened:** Your program asked for data and got a web page. The address is wrong, the server showed an error page, or you were sent to a login. The JSON isn't broken, there just is none.

**What to do:** Look at the status code and the first line of the answer before you read it as JSON. In the browser, both are in the network tab. In JavaScript, check `response.ok` first and print `await response.text()` when something is wrong.

## Nothing at all

```
(empty)
```

| Program | Message |
|---|---|
| Chrome, Edge, Node.js | `Unexpected end of JSON input` |
| Firefox | `JSON.parse: unexpected end of data at line 1 column 1 of the JSON data` |
| Safari | `JSON Parse error: Unexpected EOF` |
| Python 3.14 | `Expecting value: line 1 column 1 (char 0)` |
| PHP 8.6 | `Syntax error` |
| Go 1.27 | `unexpected end of JSON input` |
| jq 1.8 | *says nothing* |

**What happened:** The answer was empty. That is normal for status 204, and for many answers to `DELETE`. It also happens when a file was opened for writing and never filled, or when a program reads the same answer twice.

**What to do:** Check the length before you parse. Note the message from Safari: EOF stands for "end of file".

## The words undefined and [object Object]

```
undefined

[object Object]
```

| Program | For `undefined` | For `[object Object]` |
|---|---|---|
| Chrome, Edge, Node.js | `"undefined" is not valid JSON` | `"[object Object]" is not valid JSON` |
| Firefox | `JSON.parse: unexpected character at line 1 column 1 of the JSON data` | `JSON.parse: unexpected character at line 1 column 2 of the JSON data` |
| Safari | `JSON Parse error: Unexpected identifier "undefined"` | `JSON Parse error: Unexpected identifier "object"` |
| Python 3.14 | `Expecting value: line 1 column 1 (char 0)` | `Expecting value: line 1 column 2 (char 1)` |
| PHP 8.6 | `Syntax error near location 1:1` | `Syntax error near location 1:2` |
| Go 1.27 | `invalid character 'u' looking for beginning of value` | `invalid character 'o' looking for beginning of value` |
| jq 1.8 | `Invalid numeric literal at EOF at line 1, column 9` | `Invalid numeric literal at line 1, column 8` |

**What happened:** A JavaScript value was turned into text by accident. `undefined` usually comes from a variable that was never set, for example `localStorage.setItem('user', user)` before `user` exists. `[object Object]` is what you get when an object is joined to text, or sent as it is.

**What to do:** Always use `JSON.stringify(value)` when you save or send something. And don't call `JSON.parse` on something that is an object already.

## A comma after the last item

```
{"a": 1,}

[1, 2,]
```

| Program | In an object | In a list |
|---|---|---|
| Chrome, Edge, Node.js | `Expected double-quoted property name in JSON at position 8 (line 1 column 9)` | `Unexpected token ']', "[1, 2,]" is not valid JSON` |
| Firefox | `JSON.parse: expected double-quoted property name at line 1 column 9 of the JSON data` | `JSON.parse: unexpected character at line 1 column 7 of the JSON data` |
| Safari | `JSON Parse error: Property name must be a string literal` | `JSON Parse error: Unexpected comma at the end of array expression` |
| Python 3.14 | `Illegal trailing comma before end of object: line 1 column 8 (char 7)` | `Illegal trailing comma before end of array: line 1 column 6 (char 5)` |
| PHP 8.6 | `Syntax error near location 1:9` | `Syntax error near location 1:7` |
| Go 1.27 | `invalid character '}' looking for beginning of object key string` | `invalid character ']' looking for beginning of value` |
| jq 1.8 | `Expected another key-value pair at line 1, column 9` | `Expected another array element at line 1, column 7` |

**What happened:** JavaScript, Python and Go allow a comma at the end of a list. JSON doesn't.

**What to do:** Remove it. Notice how different the messages for the two brackets are, although the mistake is the same. Python 3.14 has the clearest one. Older versions say `Expecting property name enclosed in double quotes` for the object and `Expecting value` for the list.

## Single quotes, or names without quotes

```
{'a': 1}

{a: 1}
```

| Program | Single quotes | No quotes |
|---|---|---|
| Chrome, Edge, Node.js | `Expected property name or '}' in JSON at position 1 (line 1 column 2)` | `Expected property name or '}' in JSON at position 1 (line 1 column 2)` |
| Firefox | `JSON.parse: expected property name or '}' at line 1 column 2 of the JSON data` | `JSON.parse: expected property name or '}' at line 1 column 2 of the JSON data` |
| Safari | `JSON Parse error: Single quotes (') are not allowed in JSON` | `JSON Parse error: Expected '}'` |
| Python 3.14 | `Expecting property name enclosed in double quotes: line 1 column 2 (char 1)` | `Expecting property name enclosed in double quotes: line 1 column 2 (char 1)` |
| PHP 8.6 | `Syntax error near location 1:2` | `Syntax error near location 1:2` |
| Go 1.27 | `invalid character '\'' looking for beginning of object key string` | `invalid character 'a' looking for beginning of object key string` |
| jq 1.8 | `Invalid string literal; expected ", but got ' at line 1, column 5` | `Invalid numeric literal at line 1, column 3` |

**What happened:** Somebody copied a JavaScript object, or printed a Python dictionary. Both look like JSON and aren't.

**What to do:** JSON only knows double quotes, for names as well as for text. In Python use `json.dumps(data)` instead of `str(data)`, in JavaScript `JSON.stringify(data)`.

## A missing comma

```
{"id": 7 "ok": true}
```

| Program | Message |
|---|---|
| Chrome, Edge, Node.js | `Expected ',' or '}' after property value in JSON at position 9 (line 1 column 10)` |
| Firefox | `JSON.parse: expected ',' or '}' after property value in object at line 1 column 10 of the JSON data` |
| Safari | `JSON Parse error: Expected '}'` |
| Python 3.14 | `Expecting ',' delimiter: line 1 column 10 (char 9)` |
| PHP 8.6 | `Syntax error near location 1:10` |
| Go 1.27 | `invalid character '"' after object key:value pair` |
| jq 1.8 | `Expected separator between values at line 1, column 13` |

**What happened:** Two entries stand next to each other without a comma. That often happens when a line is added at the end of an object and the line above it isn't touched.

**What to do:** The position points at the start of the second entry. The comma belongs in front of it, usually at the end of the line above. Safari sends you in the wrong direction here: no bracket is missing.

## A text that was cut off

```
{"a": [1, 2

{"a": "hel
```

| Program | Between two values | Inside a text |
|---|---|---|
| Chrome, Edge, Node.js | `Expected ',' or ']' after array element in JSON at position 11 (line 1 column 12)` | `Unterminated string in JSON at position 10 (line 1 column 11)` |
| Firefox | `JSON.parse: end of data when ',' or ']' was expected at line 1 column 12 of the JSON data` | `JSON.parse: unterminated string at line 1 column 11 of the JSON data` |
| Safari | `JSON Parse error: Expected ']'` | `JSON Parse error: Unterminated string` |
| Python 3.14 | `Expecting ',' delimiter: line 1 column 12 (char 11)` | `Unterminated string starting at: line 1 column 7 (char 6)` |
| PHP 8.6 | `Syntax error near location 1:12` | `Syntax error near location 1:7` |
| Go 1.27 | `unexpected end of JSON input` | `unexpected end of JSON input` |
| jq 1.8 | `Unfinished JSON term at EOF at line 1, column 11` | `Unfinished string at EOF at line 1, column 10` |

**What happened:** The end is missing. A connection broke, a column in the database was too short, a log line has a maximum length, or an AI model reached its output limit.

**What to do:** Compare the length with what you expected. If it is a round number such as 255, 4,096 or 65,535, you have found a limit. Repairing the text doesn't bring the rest back.

## A comment

```
{"a": 1 // note
}
```

| Program | Message |
|---|---|
| Chrome, Edge, Node.js | `Expected ',' or '}' after property value in JSON at position 8 (line 1 column 9)` |
| Firefox | `JSON.parse: expected ',' or '}' after property value in object at line 1 column 9 of the JSON data` |
| Safari | `JSON Parse error: Unrecognized token '/'` |
| Python 3.14 | `Expecting ',' delimiter: line 1 column 9 (char 8)` |
| PHP 8.6 | `Syntax error near location 1:9` |
| Go 1.27 | `invalid character '/' after object key:value pair` |
| jq 1.8 | `Invalid numeric literal at line 1, column 11` |

**What happened:** JSON has no comments. Files such as `tsconfig.json` contain them because the programs that read those files make an exception.

**What to do:** Take them out, or use a reader made for "JSON with comments". If you want to leave a note in a file, add an entry such as `"_comment": "…"`.

## A line break inside a text

```
{"a": "one
two"}
```

| Program | Message |
|---|---|
| Chrome, Edge, Node.js | `Bad control character in string literal in JSON at position 10 (line 1 column 11)` |
| Firefox | `JSON.parse: bad control character in string literal at line 1 column 11 of the JSON data` |
| Safari | `JSON Parse error: Unterminated string` |
| Python 3.14 | `Invalid control character at: line 1 column 11 (char 10)` |
| PHP 8.6 | `Control character error, possibly incorrectly encoded near location 1:7` |
| Go 1.27 | `invalid character '\n' in string` |
| jq 1.8 | `Invalid string: control characters from U+0000 through U+001F must be escaped at line 2, column 4` |

**What happened:** There is a real line break between the quotes. A tab does the same.

**What to do:** Inside a text, a line break has to be written as `\n` and a tab as `\t`. This happens when somebody builds JSON by joining strings. `JSON.stringify` or `json.dumps` do it right.

## A single backslash

```
{"path": "C:\Users"}
```

| Program | Message |
|---|---|
| Chrome, Edge, Node.js | `Bad escaped character in JSON at position 13 (line 1 column 14)` |
| Firefox | `JSON.parse: bad escaped character at line 1 column 14 of the JSON data` |
| Safari | `JSON Parse error: Invalid escape character U` |
| Python 3.14 | `Invalid \escape: line 1 column 13 (char 12)` |
| PHP 8.6 | `Syntax error near location 1:10` |
| Go 1.27 | `` invalid escape sequence `\U` in string `` |
| jq 1.8 | `Invalid escape at line 1, column 19` |

**What happened:** In JSON the backslash starts a special character, and `\U` isn't one. It is almost always a Windows path or a regular expression.

**What to do:** Double it: `"C:\\Users"`. Be careful with paths such as `C:\temp`, because `\t` *is* a special character. No program complains then, and you get a tab in the middle of your path.

## Words from Python: True and NaN

```
{"a": True}

{"a": NaN}
```

| Program | For `True` | For `NaN` |
|---|---|---|
| Chrome, Edge, Node.js | `Unexpected token 'T', "{"a": True}" is not valid JSON` | `Unexpected token 'N', "{"a": NaN}" is not valid JSON` |
| Firefox | `JSON.parse: unexpected character at line 1 column 7 of the JSON data` | `JSON.parse: unexpected character at line 1 column 7 of the JSON data` |
| Safari | `JSON Parse error: Unexpected identifier "True"` | `JSON Parse error: Unexpected identifier "NaN"` |
| Python 3.14 | `Expecting value: line 1 column 7 (char 6)` | *accepts it* |
| PHP 8.6 | `Syntax error near location 1:7` | `Syntax error near location 1:7` |
| Go 1.27 | `invalid character 'T' looking for beginning of value` | `invalid character 'N' looking for beginning of value` |
| jq 1.8 | `Invalid numeric literal at line 1, column 11` | *accepts it and makes it* `null` |

**What happened:** Python writes `True`, `False` and `None`, JSON `true`, `false` and `null`. `NaN`, "not a number", doesn't exist in JSON at all.

**What to do:** The second one is a trap. Python's own `json.dumps` writes `NaN` without a warning, and Python reads it again. Every browser refuses the file. Call `json.dumps(data, allow_nan=False)`, and Python tells you at the right moment.

## A number with a zero in front

```
{"a": 007}
```

| Program | Message |
|---|---|
| Chrome, Edge, Node.js | `Unexpected number in JSON at position 7 (line 1 column 8)` |
| Firefox | `JSON.parse: expected ',' or '}' after property value in object at line 1 column 8 of the JSON data` |
| Safari | `JSON Parse error: Expected '}'` |
| Python 3.14 | `Expecting ',' delimiter: line 1 column 8 (char 7)` |
| PHP 8.6 | `Syntax error near location 1:8` |
| Go 1.27 | `invalid character '0' after object key:value pair` |
| jq 1.8 | *accepts it and makes it* `7` |

**What happened:** Numbers in JSON can't start with a zero, except for `0` itself and `0.5`.

**What to do:** If the zeros matter, it isn't a number but a text: `"007"`. That goes for postcodes, phone numbers and article numbers.

## Two values, one after the other

```
{"a": 1}{"a": 2}
```

| Program | Message |
|---|---|
| Chrome, Edge, Node.js | `Unexpected non-whitespace character after JSON at position 8 (line 1 column 9)` |
| Firefox | `JSON.parse: unexpected non-whitespace character after JSON data at line 1 column 9 of the JSON data` |
| Safari | `JSON Parse error: Unable to parse JSON string` |
| Python 3.14 | `Extra data: line 1 column 9 (char 8)` |
| PHP 8.6 | `Syntax error near location 1:9` |
| Go 1.27 | `invalid character '{' after top-level value` |
| jq 1.8 | *accepts it and gives both back* |

**What happened:** A JSON text is one single value. Log files and exports often have one object per line, a format called JSON Lines or NDJSON.

**What to do:** Read the file line by line, and parse each line. Or put the objects into a list, with `[`, `]` and commas.

## An invisible mark at the start

```
(BOM){"a": 1}
```

| Program | Message |
|---|---|
| Chrome, Edge, Node.js | `Unexpected token '', "{"a": 1}" is not valid JSON` |
| Firefox | `JSON.parse: unexpected character at line 1 column 1 of the JSON data` |
| Safari | `JSON Parse error: Unrecognized token ''` |
| Python 3.14 | `Unexpected UTF-8 BOM (decode using utf-8-sig): line 1 column 1 (char 0)` |
| PHP 8.6 | `Syntax error near location 1:1` |
| Go 1.27 | `invalid character '\ufeff' looking for beginning of value` |
| jq 1.8 | *accepts it* |

**What happened:** Some Windows programs put a byte order mark in front of a text. You can't see it in an editor, so the message looks absurd: the first character is fine, and it's still wrong.

**What to do:** Save the file as "UTF-8 without BOM". In Python, open it with `encoding="utf-8-sig"`. In JavaScript, `text.replace(/^\uFEFF/, "")` removes it. `response.json()` does that by itself, `JSON.parse` doesn't.

## Who gives the best hints?

- **Python, Firefox and Node.js** tell you the line, the column and what they expected. That is usually all you need.
- **Go** names the character that surprised it. The position is in a separate field: use `errors.As` with `*json.SyntaxError` and read `Offset`.
- **PHP** said nothing but `Syntax error` for years. Since version 8.6 it adds the line and column.
- **Safari** never gives a position. If a page fails on an iPhone only, paste the text into another program.
- **jq** is generous. It let five of our 19 texts pass: `NaN`, the number with zeros, two values in a row, the invisible mark and the empty text. Don't use it to prove that a file is valid.

## How we did it

On 29 December 2026 we gave each text to `JSON.parse` in Node.js 24 (the same engine as Chrome and Edge), in Firefox's engine (version 140) and in WebKit, the engine of Safari. For the other languages we used `json.loads` in Python 3.14, `json_decode` in PHP 8.6, `json.Unmarshal` in Go 1.27 and jq 1.8. The messages are copied as they came out. Older versions often use other words: Node.js up to version 18 said `Unexpected token < in JSON at position 0` for the first case.

You can check your own text with the [JSON validator](/tools/json-validator), which shows the line with the mistake. The [JSON repair tool](/tools/json-repair) fixes most of these cases by itself, all in one go.
