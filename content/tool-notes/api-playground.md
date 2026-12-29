runs: device
privacy: Requests go straight from your browser to the API. Tokens and answers never pass through our server.

---

## Why a request works in curl, but not here

This page runs in a browser, and browsers follow a rule called CORS: a website may only read answers from another server if that server allows it. Curl, Postman and your own backend don't ask. So "refused" here doesn't mean that your request is wrong.

When it happens, the playground checks what the real reason is and tells you:

| What you see | What it means | What helps |
|---|---|---|
| The server is there, but refuses other websites | CORS | If the API is yours, send the headers we list. If not, call it from your server |
| No server answered | Wrong name, server switched off, or an ad blocker | Check the address |
| This address uses http:// | A page loaded over https may not call it | Use https, or `localhost` |

To see the first case yourself, press *Refused by CORS* above.

## Allow your own site, not everyone

These headers let a page on `app.example.com` read answers and send JSON with a token:

```
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: authorization, content-type
```

Before a request with a token or JSON, the browser sends one with the method `OPTIONS` to ask for permission. Many servers forget to answer that one. It needs the same headers and a status such as 204.

`Access-Control-Allow-Origin: *` is fine for data that anyone may read. It doesn't work together with cookies.

## Reading the status

- **401** means the API doesn't know who you are. The token is missing, wrong or expired.
- **403** means it knows you, and you may not do this.
- **404** on an address you are sure about often hides a 403. GitHub does this for private projects.
- **422** and **400** mean the data you sent isn't right. The reason is usually in the body.
- **429** means too many requests. Look for a `Retry-After` header.

## Good to know

You can paste a whole curl command into the address field, and *As code* gives you the finished request for your project. Some headers, such as `Cookie`, `Host` and `Origin`, can't be set by a website. The tool tells you when it leaves one out.

Files can't be sent from here, and WebSocket and gRPC addresses don't work either.
