runs: server
privacy: MCP servers don't answer web pages directly, so your messages and your token pass through our server to yours. Nothing is stored or logged. Use a test token if you have one.

---

## What is MCP?

The Model Context Protocol is a common plug for AI apps. Somebody builds a server once, for example for a calendar or a database, and Claude, ChatGPT, editors and others can use it. The server offers up to three things:

- **Tools** that the AI can run, such as "search issues"
- **Resources** that it can read, such as files or records
- **Prompts** that a person can pick from a list

This page connects like an AI app would, shows you all three, and turns every tool into a form. You see what an AI gets to see, without an AI in between.

## Try it with a server that is open to everyone

Click *DeepWiki* below the address field. It answers questions about public GitHub projects and needs no account. Then pick a tool, fill in the form and run it. Under *Messages* you'll find everything that was sent and received, word for word.

## It doesn't connect. What does the answer mean?

| What you see | What it means |
|---|---|
| 401 or 403 | It wants to know who you are. Enter a token, if it accepts fixed ones. Servers with a sign-in window (OAuth) can't be tested here |
| 404 | The path is missing. Many servers live at `/mcp` |
| 405 | It probably speaks the older way with two addresses, HTTP+SSE, which was [replaced in March 2025](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports) |
| A web page | You have the address of the website, not of the server |

## If you are building one

- **Test the description, not only the code.** An AI chooses a tool by its name and text alone. Read yours here without looking at the code. Would you know when to use it, and what to put into each field?
- **Send errors that help.** "Error 500" ends the conversation. "No customer with this ID. Use find_customer first" lets the AI go on by itself.
- **Mark what's dangerous.** With `destructiveHint` and `readOnlyHint`, apps know when to ask the person first. This page shows a warning too.
- **Keep the list short.** Every tool's text is sent along with each request and takes up room.

## Local servers

A server on your own computer, at `localhost` or started as a command, can't be reached from a website. Use the official inspector for that, with `npx @modelcontextprotocol/inspector`, and come back when yours is online.
