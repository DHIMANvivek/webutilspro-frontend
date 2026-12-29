runs: device
privacy: Decoding and checking happen in this tab. Neither the token nor the key is sent anywhere.

---

## What's inside the three parts

A JWT is two pieces of JSON and a signature, joined with dots. `eyJ` at the start is simply how `{"` and a letter look in Base64. These are the names you'll meet most:

| Claim | Meaning | Look out for |
|---|---|---|
| `exp` | When it ends, in seconds since 1970 | Thirteen digits are milliseconds. The token then lasts for more than 50,000 years |
| `iat`, `nbf` | When it was made, and from when it counts | A clock that is a minute ahead makes a fresh token "not valid yet" |
| `iss` | Who made it | The address has to match exactly, including a `/` at the end |
| `aud` | Which app it is for | It can be a list |
| `sub` | Who it's about | Use this to find the user. An email address can change |

## Your server says 401. Why?

Go through these in order:

1. **Is it over?** That's the big line at the top of the result.
2. **Is it complete?** There must be exactly two dots. Copying from a terminal often loses the end.
3. **Is it the right one?** Sign-in services hand out two kinds. An *ID token* tells your app who signed in. An *access token* is the one for the API. Compare `aud`.
4. **Does the signature fit?** Enter the secret or the public key below the result. If it doesn't fit, the token usually comes from another environment, such as staging.
5. **Is the word "Bearer" there?** The header has to read `Authorization: Bearer eyJ…`, with a space.

## Reading isn't checking

Anyone can write a token that says `"role": "admin"`. Only the signature shows whether your server made it. In your code, that is the difference between `decode()` and `verify()`, and confusing the two lets everyone in.

For the same reason, don't put secrets into a token. You can read this one without a key, and so can everybody who gets hold of it.

## Is it safe to paste a real token here?

It stays in your tab. You can switch off your internet connection and the page still works. As a habit, though, use a token that is about to end. While a token is valid, it works like a password.

## The hash box below

It turns text into MD5, SHA-1, SHA-256 and SHA-512, for example to compare a value from your database. For files, use the [hash generator](/tools/hash-generator).
