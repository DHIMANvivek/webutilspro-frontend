runs: device
privacy: Your YAML is read by this page and stays on your device, including any passwords in it.

---

## One file, different values

YAML guesses what a value is from how it looks, and programs don't guess the same way. We read the same values with three common parsers:

| You write | js-yaml (JavaScript) | PyYAML 6 (Python) | Psych 5 (Ruby) |
|---|---|---|---|
| `no` | the text "no" | false | false |
| `1.10` | 1.1 | 1.1 | 1.1 |
| `0042` | 42 | 34 | 34 |
| `22:22` | the text "22:22" | 1342 | 80520 |
| `1e3` | 1000 | the text "1e3" | the text "1e3" |
| `2026-12-29` | a date | a date | a date |

The first line is known as the Norway problem: a list of country codes loses Norway, because `NO` turns into false. The fourth is how a port setting such as `22:22` breaks. Older YAML counts in base 60, the way hours and minutes work.

One habit prevents all of it: **put quotes around everything that is meant as text**. Country codes, version numbers, times, phone numbers and IDs. The Check mode lists the values in your file that are at risk.

## Reading an indentation error

"Bad indentation" is the message for several different mistakes:

- **A line that starts one space too far in or out.** The tool tells you how many spaces this line has, and how many the line it belongs to has.
- **A tab.** YAML only accepts spaces at the start of a line. Many editors show both the same way.
- **A colon inside a value**, as in `title: Bean: Leaf`. Write `title: "Bean: Leaf"`.
- **A value that starts with `@`, `` ` `` or `%`.** These need quotes too.

## What this can't check

The tool knows YAML. It doesn't know Kubernetes, GitHub Actions or Docker Compose. A file can be perfect YAML and still use a setting that doesn't exist. For that, ask the program itself, for example with `docker compose config` or `kubectl apply --dry-run=server -f file.yaml`.

Comments are lost when you convert to JSON, because JSON has no place for them. Keep your original file.
