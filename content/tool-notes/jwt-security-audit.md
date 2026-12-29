runs: device
privacy: All guesses are made on your own computer. The token isn't sent anywhere, and neither is a secret that is found.

---

## What it does

Tokens with `HS256`, `HS384` or `HS512` are signed with a secret. Whoever knows the secret can make tokens for any user, including the admin. And whoever has *one* of your tokens can guess the secret offline, without your server noticing anything.

This page does exactly that. It signs your token again with 11,848 weak secrets and compares the result. Each guess takes a few hundredths of a millisecond: on our laptop, a token signed with `Autumn2026` was solved in less than half a second.

If you have a word list of your own, for example with your company and project names, add it as a file.

## A secret that holds

```
openssl rand -base64 48
```

That gives you 48 random bytes. Nobody guesses those, no matter how fast their computer is. A sentence you make up yourself isn't good enough, and neither is anything from a tutorial. `your-256-bit-secret` is one of the first things that attackers try. So are keys from tutorials that look perfectly random: [one of them is in 18,240 public files](/guides/weak-jwt-secrets).

## You found a weak one. What now?

1. Make a new secret and store it where your app reads its settings, not in the code.
2. Let your server sign with the new one, but accept both for as long as your longest token lives.
3. Then remove the old one. If you suspect that somebody already used it, skip step 2. Everyone has to sign in again, and that's the lesser evil.

## The other checks, and why they matter

| Finding | What can go wrong |
|---|---|
| `alg` is `none` | There's no signature. Anyone can write their own token |
| No `exp` | A stolen token works for ever |
| Valid for more than 30 days | It works long enough to be sold |
| `jku`, `x5u` or `jwk` in the header | The token says which key to check it with. An attacker names their own |
| Private data inside | Everyone who sees the token can read it |

## What it can't see

The token doesn't show what your server does with it. The most common hole is there: tell your library which algorithm you use, for example `algorithms: ['HS256']`. Otherwise it may follow whatever the token claims.

Only test tokens from apps that are yours or that you've been asked to test.
