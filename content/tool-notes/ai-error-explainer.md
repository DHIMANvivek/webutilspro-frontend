runs: device
privacy: The message is compared with our list in this page and isn't sent to us. It only leaves your device if you press one of the buttons for Claude or ChatGPT.

---

## What is the AI Error Explainer?

It's two things in one. First, your message is compared with 122 errors that we wrote up by hand, from JavaScript and Python to Git, Docker and PostgreSQL. If it's one of them, you see at once what it means, what usually causes it, and code that breaks next to code that works. No AI is needed for that, so there's no waiting and nothing is made up.

If it isn't on the list, or if you're still stuck, the page writes a good question for you, with your message in it. One click takes it to Claude or ChatGPT. Some versions of Chrome can answer it on your own computer.

## How to Use the AI Error Explainer

1. **Copy the whole message**, including the lines below it. They look like noise, but they say where it happened.
2. **Paste it in.** The language is found by itself.
3. **Look at "Start looking in".** From dozens of lines, the page picks the first one that belongs to *your* code and not to a library.
4. **Compare the two pieces of code.** Does yours look like the first?

## Common Error Types

The same message has the same cause surprisingly often. These are the ones to check first:

| Message | First thing to look at |
|---|---|
| `Cannot read properties of undefined (reading 'map')` | Data that isn't there yet on the first draw. Start with an empty list |
| `Unexpected token '<', "<!DOCTYPE "... is not valid JSON` | The server sent a web page, usually a 404 or a login. Open the address itself |
| `blocked by CORS policy` | The server has to allow your page. Nothing in your own code can fix it |
| `ModuleNotFoundError: No module named 'requests'` | The package went to another Python. Use `python -m pip install` |
| `failed to push some refs` | Somebody pushed before you. Pull first, don't force |
| `duplicate key value violates unique constraint` | The row exists already, or the counter for new IDs is behind |
| `502 Bad Gateway` | The web server runs, but the app behind it doesn't answer |

## Best Practices for Error Debugging

**Read the first error, not the last.** One missing bracket can cause thirty more messages. Fix the first and run it again. Python is the exception: there, the most important line is at the very bottom.

**Go back to the last version that worked.** What did you change since then? `git diff` answers that faster than any explanation.

**Make it smaller.** Take things out until the error is gone. The last thing you removed is where to look.

**Say it out loud.** "At this point, the list is empty." Is it, really? Print it. Most bugs hide in something you were sure about.

## Frequently Asked Questions

### Why doesn't it know my error?

Programs can write any text they like into a message, and many of them are unique to one app. For those, the page shows you which line is worth searching for.

### Can an AI see my code from this?

No. It only gets the message that you paste. That's why the prepared question asks the AI to tell you which file it needs, instead of guessing.

### Is anything private in an error message?

Often, yes: file paths with your user name, addresses of servers, sometimes a password in a connection string. The [secret remover](/tools/redact-text) takes them out before you share it.
