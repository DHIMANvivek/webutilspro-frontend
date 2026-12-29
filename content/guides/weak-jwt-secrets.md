title: Weak JWT secrets: the same key in 18,240 public files
description: We searched public code for JWT secrets from tutorials. Some are in tens of thousands of files. Check yours, and see how fast a weak one is guessed.
lead: Whoever knows the secret behind your login tokens can sign in as any user. We looked for secrets from tutorials in public code, and measured how fast a computer guesses the others.
finding: 18,240 | public files contain the same random-looking key, passed on from one Spring Boot project to the next
date: 2026-12-29
tools: jwt-security-audit, jwt-decoder, password-generator
---

## Is your secret one of these?

These four look like good secrets: long, random, nothing you could guess. But anyone can look them up, because they come from tutorials and documentation. If your app uses one of them, change it today.

**In 18,240 public files,** mostly settings of Spring Boot projects:

```
404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970
```

**In 6,744 files.** It's the example key in the documentation of FastAPI. The text next to it says "don't use the one in the example".

```
09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7
```

**In 4,912 files,** again mostly Spring Boot:

```
5367566B59703373367639792F423F4528482B4D6251655468576D5A71347437
```

**In 2,124 files:**

```
3cfa76ef14937c1c0ea519f8fc057a80fcd04a7420f8e8bcd0a7567c272e007b
```

A token is signed with the secret and nothing else. If it's known, an attacker writes `"role": "admin"` into a token of their own, signs it, and your server believes every word.

## The fallback that nobody notices

This line is even more common than copied keys:

```
const secret = process.env.JWT_SECRET || 'your-secret-key';
```

It was meant for the first day on your own computer. Then the app moves to a server, and somebody forgets the setting or misspells its name. No error appears. The login works, the tests are green, and the secret is `your-secret-key`.

```bars
Public files with a known secret in place of a missing setting
'your-secret-key…' | 32,256
'secret' | 15,488
```

The words `your-secret-key-change-in-production` alone are in 58,304 files. Nobody knows how many of them were changed in production.

Let the app refuse to start instead:

```
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) throw new Error('JWT_SECRET is missing or too short');
```

In Python, `os.environ["JWT_SECRET"]` does the same. It stops with an error, while `os.getenv("JWT_SECRET", "secret")` carries on.

## What the libraries show in their examples

We read the introductions of 17 well-known libraries and frameworks:

| Library | Secret in the example |
|---|---|
| jsonwebtoken (Node.js) | `shhhhh` and `secret` |
| PyJWT, python-jose (Python) | `secret` |
| jsonwebtoken (Rust) | `secret` |
| golang-jwt (Go) | `AllYourBase` |
| express-jwt | `shhhhhhared-secret` |
| koa-jwt | `shared-secret` |
| fastify-jwt | `supersecret` |
| @hapi/jwt | `some_shared_secret` |
| Flask-JWT-Extended | `super-secret`, with the note "Change this!" |
| ruby-jwt | `my$ecretK3y-at-least-32-bytes-long` |
| php-jwt | `example_key_of_sufficient_length` |
| FastAPI, jose, lcobucci/jwt | A long random key, always the same one |
| NestJS | `DO NOT USE THIS VALUE. INSTEAD, CREATE A COMPLEX SECRET…` |
| JJWT (Java) | None. The example makes a new random key |

This is no criticism. An example has to show something. But all of these values are on the lists that attackers try first, and they are in the list of [our own tester](/tools/jwt-security-audit) too. By the way, the sentence from NestJS is in 880 public files, although it says so clearly what not to do.

## How fast is a secret guessed?

An attacker needs one single token from your app, for example their own. From then on they guess on their own computer, and your server never notices.

Our laptop, with four processor cores, tried 27 million secrets per second. A graphics card for gamers does [4.2 billion](https://gist.github.com/Chick3nman/32e662a5bb63bc4f51b847bb422222fd). On average, that takes:

| Secret | Laptop | One graphics card |
|---|---:|---:|
| A word from a list with 10 billion entries | 3 minutes | 1 second |
| 8 small letters | 1 hour | 25 seconds |
| 10 small letters | 30 days | 5 hours |
| 8 letters and digits, mixed | 47 days | 7 hours |
| 12 small letters | 56 years | 131 days |
| 10 letters and digits, mixed | 493 years | 3 years |
| 32 random bytes | never | never |

These times are for truly random letters. `Autumn2026` has ten characters, with a capital letter and digits, and our tester still finds it in half a second. It simply tries the seasons with every year.

## How to do it right

1. **Let a computer choose.** This gives you 48 random bytes:

```
openssl rand -base64 48
```

2. **Make it long enough.** The [standard](https://www.rfc-editor.org/rfc/rfc7518#section-3.2) demands at least as many bytes as the signature has: 32 for `HS256`, 48 for `HS384` and 64 for `HS512`.
3. **Keep it out of the code.** Put it into the settings of your server or a secret store. A secret that was once in a public repository stays in its history, even if you delete the line.
4. **Use a different one for tests and for the real thing.**
5. **Several services check your tokens?** Use `RS256` or `ES256`. Then only one of them has the private key, and the others get by with the public one.

You have to replace a secret? Everyone will have to sign in again. If you suspect that somebody else used the old one, that is exactly what you want.

## How we did it

On 29 December 2026 we asked GitHub's code search for each of these values. For the largest numbers we looked at the first 100 hits: 98 or more of them really contained the value, and they came from 95 to 100 different projects. The numbers go up and down a little, because GitHub doesn't search every file of every project.

A file is not a hacked website. Many of the hits are examples, exercises and instructions. We didn't try any of these secrets on anybody's site, and neither should you. The speed of the laptop comes from a small C program for `HS256`, and the one of the graphics card from a public test of an RTX 4090 with the program hashcat.
