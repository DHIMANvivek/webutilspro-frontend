runs: device
privacy: Passwords are made on your device and never sent. If you use the leak check, only the first 5 of 40 characters of a scrambled form go to Have I Been Pwned.

---

## Longer beats more complicated

This is how long it takes on average to guess one at 100 billion tries a second. That's roughly what an attacker with good hardware can do after stealing a badly protected list:

| Password | Time |
|---|---|
| 8 characters, all kinds | 4 hours |
| 10 characters, all kinds | 4 years |
| 12 characters, all kinds | 26,000 years |
| 16 characters, only small letters | 7,000 years |
| 20 characters, only small letters | 3 billion years |

Eight characters with symbols look strong and aren't. Four more of them change hours into thousands of years.

This only counts for *random* passwords. `Autumn2026` has ten characters with a capital and numbers, and still falls in less than a second. Attackers don't start at `aaaaaaaa`. They start with words, names and years, and they know about `@` for `a`.

## The rules have changed

The US standards office NIST gives the advice that many others follow. Its [current guideline](https://pages.nist.gov/800-63-4/sp800-63b.html) says:

- At least 15 characters if the password is the only protection
- No forced mix of capitals, numbers and symbols
- No regular changes. Change a password when there are signs that it leaked

If you build a sign-up form, that means fewer rules, a check against leaked passwords, and support for password managers.

## Which one do you type yourself?

You only need to remember two or three: for your computer, your password manager and perhaps your email. For those, five random words are easier than symbols. Let the manager keep all the others, and make them 16 characters or longer. Use a different one everywhere, because the first thing that happens with a leaked password is that it's tried on other websites.

Tick *No look-alikes* for anything that is read aloud or typed from paper, such as a Wi-Fi password.

## How the leak check keeps your password secret

Your browser turns the password into a hash with 40 characters and sends the first five. The service answers with every leaked hash that starts the same way, usually between one and two thousand. Your browser looks for yours in that list. The service never learns which one you meant, or whether it was there.
