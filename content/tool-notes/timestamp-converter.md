runs: device
privacy: The conversion uses the clock and the time zones of your browser. Nothing is sent.

---

## What is a Unix Timestamp?

It's the number of seconds since the start of 1970 in UTC, the world's reference time. Right now it has ten digits. Computers like it because it's one plain number, and it's the same everywhere on earth. `1798761600` is New Year 2027 in London, half past five in the morning in Delhi and still New Year's Eve in New York.

## How many digits does yours have?

| Digits | Unit | You meet it in |
|---:|---|---|
| 10 | Seconds | Unix, PHP, Python, databases, JWT |
| 13 | Milliseconds | JavaScript, Java, Android |
| 16 | Microseconds | Logs, PostgreSQL, Google services |
| 19 | Nanoseconds | Go, tracing tools |

Mixing them up gives two well-known results. A date in **January 1970** means that seconds were read as milliseconds. A year such as **58,970** means the opposite. The fix is to multiply or divide by 1,000.

## Common Use Cases

**In code**, this is how you get the current one:

| Language | Seconds since 1970 |
|---|---|
| JavaScript | `Math.floor(Date.now() / 1000)` |
| Python | `int(time.time())` |
| PHP | `time()` |
| Go | `time.Now().Unix()` |
| PostgreSQL | `extract(epoch from now())` |
| MySQL | `UNIX_TIMESTAMP()` |
| Terminal | `date +%s` |

**In a spreadsheet**, with the number in A1: `=A1/86400 + DATE(1970,1,1)`, and then format the cell as a date.

## The mistake that costs a day

```
new Date("2027-03-01")          // midnight in UTC
new Date("2027-03-01T00:00")    // midnight where you are
```

In America, `getDate()` says 28 for the first one, because it was still the evening of 28 February there. If a birthday or a deadline is off by one day, this is almost always why. For dates without a time, keep them as text.

## The year 2038

Old systems store the number in 32 bits. The highest value is `2147483647`, and it's reached on 19 January 2038 at 03:14:07 UTC. One second later, they jump back to 1901. New systems use 64 bits. A MySQL column of the type `TIMESTAMP` is still limited to that day, so use `DATETIME` for contracts and loans that run longer.

## Leap seconds

Since 1972, 27 extra seconds have been added to our clocks. Unix time leaves them out, so every day has exactly 86,400 seconds. For everything except astronomy and satellites, you can forget about them.
