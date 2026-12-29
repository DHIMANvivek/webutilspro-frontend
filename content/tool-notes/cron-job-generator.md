runs: device
privacy: The schedule is worked out in your browser. Nothing is saved or sent.

---

## Five fields, left to right

```
┌ minute (0-59)
│ ┌ hour (0-23)
│ │ ┌ day of the month (1-31)
│ │ │ ┌ month (1-12)
│ │ │ │ ┌ day of the week (0-7, both 0 and 7 are Sunday)
0 9 * * 1-5
```

`*` means every, `1-5` a range, `1,15` a list, and `*/10` every tenth.

## Four schedules that don't do what they say

| Written | Meant | What really happens |
|---|---|---|
| `*/45 * * * *` | every 45 minutes | At minute 0 and 45. Counting starts again every hour, so the gaps are 45 and 15 minutes |
| `* 9 * * *` | once at nine | 60 times, every minute from 9:00 to 9:59 |
| `0 0 13 * 5` | on Friday the 13th | On every 13th *and* on every Friday |
| `0 0 31 * *` | at the end of the month | Only in the seven months with 31 days |

The third one is a rule of its own: when both the day of the month and the weekday are set, one match is enough. For a real Friday the 13th, use `0 0 13 * *` and let the command check the weekday first. For the last day of a month, run daily and check whether tomorrow is the 1st.

## Whose clock is it?

- **A crontab** follows the clock of the server, which is often set to UTC.
- **GitHub Actions** uses UTC unless you add a `timezone`. It can't run more often than every 5 minutes, and [runs can be late or left out](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) when many people start theirs, above all at the full hour. Pick an odd minute such as 17.
- **Kubernetes** uses the clock of its control plane. Set `timeZone` to be sure.

In a zone with summer time, avoid the hours from 1:00 to 3:00. In one night of the year that time doesn't exist, and in another it happens twice.

## It works by hand, but not in cron

Cron starts your command with almost nothing around it. That explains most of the trouble:

1. **"command not found".** Cron doesn't know your `PATH`. Write the full address, such as `/usr/bin/node`. The command `which node` shows it.
2. **A file isn't found.** Cron starts in the home folder. Begin with `cd /srv/app &&`.
3. **A `%` cuts the command short.** In a crontab it means a new line. Write `\%`, for example in `date +\%F`.
4. **You never see an error.** Add `>> /var/log/job.log 2>&1` to the end of the line.
5. **Two copies run at once.** If a job can take longer than its interval, start it through `flock -n /tmp/job.lock`.
