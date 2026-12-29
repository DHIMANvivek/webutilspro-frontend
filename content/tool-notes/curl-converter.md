runs: device
privacy: The command is read by this page and never runs. Tokens in it stay on your device.

---

## A flag for flag dictionary

API documentation speaks curl, your project doesn't. This is what the common options mean, and what the converter makes of them:

| In curl | Meaning | In the code |
|---|---|---|
| `-X DELETE` | the method | `method: 'DELETE'` |
| `-H "Name: value"` | a header | one line under `headers` |
| `-d '…'` | a body, which also turns the request into a POST | `body`, written as a real object when it is JSON |
| `-G -d 'q=tea'` | puts the data into the address | `?q=tea` |
| `-u ana:secret` | name and password | a Basic `Authorization` header, or `auth` in Python |
| `-F photo=@me.jpg` | a form with a file | a form object, with the file to open |
| `-I` | only the headers | `method: 'HEAD'` |
| `-k` | ignore a wrong certificate | the matching setting, for testing only |

Anything the code can't do for you, such as a proxy, is listed under the result, so nothing goes missing quietly.

## The trap with `-d`

Without a content type, curl sends `-d` as if it came from a web form:

```
curl -d '{"a": 1}' https://api.example.com
```

This is JSON, but the request says `application/x-www-form-urlencoded`. Some APIs accept it, others answer with "400 Bad Request" or see an empty body. Add `-H "Content-Type: application/json"`, or use `--json` in curl 7.82 and later. The converter copies what curl would really send, including this mistake.

## Copy a request from your browser

You can turn anything a website does into code:

1. Open the developer tools (F12) and the **Network** tab.
2. Click the button on the page, so that the request appears.
3. Right-click it and choose **Copy → Copy as cURL**.
4. Paste it here.

Such a command contains your cookies. They work like your password until you sign out. Delete the `cookie` line before you send the code to anyone. Most of the other headers, such as `sec-ch-ua`, aren't needed and can go too.

## Before you ship it

Put tokens in environment variables, not in the file. The Python and JavaScript code stops on an error status such as 404 or 500. Curl itself doesn't, unless you add `--fail`.
