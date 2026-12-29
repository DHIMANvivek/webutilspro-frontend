runs: device
privacy: Both versions stay in your browser. That makes it safe to compare contracts, settings and private code.

---

## Reading the result

A minus marks a line that is only in the old version, a plus a line that is only in the new one. A changed line shows up as both, one below the other, and only the words that differ are coloured. The two numbers at the front are the line numbers in each version. Long stretches without a change are folded away.

If every line is marked although the texts look the same, one of these is usually the reason:

- **Spaces at the end of lines, or tabs instead of spaces.** Tick *Ignore spaces* and see whether the differences disappear.
- **The file went through a formatter.** Format both versions first, for example with the [code formatter](/tools/code-formatter), and compare again.
- **One version is all on one line.** The comparison works line by line, so minified files need line breaks first.

Windows and Unix files end their lines in different ways. The tool treats both as the same.

## Taking the changes with you

*Copy as patch* gives you the differences in the format that Git and `patch` understand:

```
--- old.txt
+++ new.txt
@@ -1,4 +1,5 @@
 server:
   host: localhost
-  port: 80
+  port: 8080
   timeout: 30s
+  compress: true
```

`@@ -1,4 +1,5 @@` means: four lines from line 1 of the old file became five lines in the new one. To apply it to a copy of the old file, save it as `changes.patch` and run:

```
patch old.txt changes.patch
```

This works on macOS and Linux, and on Windows inside Git Bash. The other person doesn't need the whole new file, and can read what will happen first.

## When Git is the better choice

For files in a repository you don't need to copy anything. These three do the same job in a terminal:

| Command | Compares |
|---|---|
| `git diff` | your changes with the last staged version |
| `git diff main...my-branch` | everything a branch changed |
| `git diff --no-index a.txt b.txt` | any two files, also outside a repository |

A comparison shows *what* changed, not whether a moved paragraph is the same one. Text that moved is shown as removed in one place and added in another.
