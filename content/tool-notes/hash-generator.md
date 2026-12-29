runs: device
privacy: Texts and files are read by your browser only. Nothing is uploaded, however big the file is.

---

## Your result differs? It's nearly always a line break

```
echo "hello" | sha256sum      5891b5b522d5df08…
printf "hello" | sha256sum    2cf24dba5fb0a30e…
```

`echo` adds an invisible new line at the end, and a hash changes completely with a single character. The second result is the one you get here. Other usual suspects are a space at the end, Windows line breaks in a file, and a text saved in another encoding, which matters as soon as there's an é in it.

## Did my download arrive in one piece?

Drop the file above and paste the published value into the field below it. Or do it on your own computer:

| System | Command |
|---|---|
| Windows | `Get-FileHash setup.exe` in PowerShell |
| macOS | `shasum -a 256 setup.dmg` |
| Linux | `sha256sum setup.iso` |

A match proves that the file is the one the value was made from. It doesn't prove that the file is harmless. If both come from the same hacked website, the attacker has changed both. Look for a signature, or for the value on a second website.

## Which one to use

| Name | Characters | Good for |
|---|---:|---|
| MD5 | 32 | Finding duplicates, comparing with old systems |
| SHA-1 | 40 | Reading old values. Most Git projects still use it for commits |
| SHA-256 | 64 | Everything new |
| SHA-512 | 128 | The same, if a system asks for it |

With MD5 and SHA-1, people can build two different files with the same hash. MD5 has been broken this way since 2004 and SHA-1 since 2017. Never use them where somebody might want to cheat.

## Not for passwords

All four are made to be fast, and that helps attackers. To store passwords, use Argon2, scrypt or bcrypt. They are slow on purpose, and they mix in a random value, so that two people with the same password get different results.

## Can I turn a hash back into text?

No. A hash has a fixed length, so a whole film ends up in 64 characters, and most of it is lost. Websites that promise to "decrypt" one only look it up in a big list of words that somebody hashed before. That works for `hello`, and not for a random password.
