runs: device
privacy: The repair happens in this page. Your text is never uploaded.

---

## What it can put right

| You paste | You get | Where it comes from |
|---|---|---|
| `{'ok': True, 'next': None}` | `{"ok":true,"next":null}` | A Python dictionary printed to a log |
| `{"a": 1, "b": [2, 3` | `{"a":1,"b":[2,3]}` | An answer from an AI that hit its length limit |
| `{"say": "he said "hi" to me"}` | `{"say":"he said \"hi\" to me"}` | Text pasted in by hand |
| `callback({"a": 1});` | `{"a":1}` | An old JSONP address |
| `{"id": ObjectId("65a1f0")}` | `{"id":"65a1f0"}` | A document copied from the MongoDB shell |
| `{"path": "C:\Users\ana"}` | `{"path":"C:\\Users\\ana"}` | A Windows path |
| `{"n": 1_000, "h": 0xFF}` | `{"n":1000,"h":255}` | A JavaScript or Python file |

It also removes comments, trailing commas and the ``` marks that chat assistants put around code.

## Read the list of changes

Broken JSON has lost information, so a repair is always a guess. The list under the result shows each change and the line it was made on. Two cases deserve a second look:

1. **Text that was cut off.** The tool closes the open brackets, but it can't know what came after the cut. The last item may be half a value.
2. **Quotes inside text.** In `"he said "hi" to me"` it decides from the characters around each quote which ones belong to the sentence. That works for normal sentences. It can be wrong when a sentence itself looks like JSON.

We tested the repair on 6,000 valid files made at random, to be sure it leaves correct JSON alone. All 6,000 came out unchanged.

## Stop the problem at its source

If you repair the same kind of file every week, fix the program that writes it:

- In Python, use `json.dumps(data)`. `str(data)` and `print(data)` write Python, not JSON.
- In JavaScript, use `JSON.stringify(data)` instead of joining strings by hand.
- With an AI model, switch on its JSON or structured output mode, and raise the output limit if answers get cut off.

If you only want to know what is wrong and fix it yourself, the [JSON validator](/tools/json-validator) names the first problem and its line.
