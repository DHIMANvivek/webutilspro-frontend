runs: device
privacy: Your text never leaves this page. That is the whole point of it.

---

## What comes out

This log has five things in it that nobody else should see:

```
ERROR checkout failed for ana.silva@example.com
  client 203.0.113.42 -> api 10.0.4.17:8443
  DATABASE_URL=postgres://shop:Tr0ub4dor&3@db.internal:5432/orders
  at charge (/home/ana/shop/src/pay.js:88:14)
Retry for ana.silva@example.com from 203.0.113.42 also failed
```

It becomes this:

```
ERROR checkout failed for [EMAIL_1]
  client [IP_1] -> api [IP_2]:8443
  DATABASE_URL=postgres://shop:[PASSWORD_1]@db.internal:5432/orders
  at charge (/home/[USER_1]/shop/src/pay.js:88:14)
Retry for [EMAIL_1] from [IP_1] also failed
```

The same value always gets the same label. Whoever helps you can still see that the retry came from the same customer and the same address. Replace everything with `***`, and that clue is gone.

## Ask an AI, then get your real values back

Paste the safe text into ChatGPT, Claude or a forum. When an answer comes back with `[IP_2]` in it, paste it into the lower box. The labels turn into your real values again, and you can run the command as it is.

## What it recognises

- **Keys and tokens** of AWS, Google, OpenAI, Anthropic, Stripe, GitHub, GitLab, Slack, Shopify, npm, SendGrid and others, private key blocks, JWTs, and any line such as `API_SECRET=…`
- **Passwords** after `password:` or inside a database address
- **Card numbers**, only if their check digit is right. A long order number stays. The same goes for IBANs.
- **IP addresses.** `127.0.0.1` stays, because it's the same on every computer.
- Email addresses, phone numbers and the user name in a file path

## What slips through

Patterns see shapes, not meaning. These stay in the text, so read it once before you share it:

- Names of people, companies and projects
- "the password is hunter2" in a normal sentence
- A secret without any name next to it, such as a bare `x7Kq92LmPz`
- Addresses inside your network, such as `db.internal`

A version number with four parts, like `1.2.3.4`, looks the same as an IP address. Untick it in the list and it stays.

## You already posted a key?

Deleting the message doesn't help. Programs search public code and forums for keys all the time. Make a new key first and switch the old one off. Clean up afterwards.
