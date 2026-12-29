runs: device
privacy: Your code runs in a closed-off part of your own browser. It isn't sent to a server.

---

## Watch the program think

Printing values with `console.log` shows you what you thought of asking for. After a run, this page lets you move through the program line by line and see every variable at that moment, forwards and backwards.

Choose *Find the bug* from the examples. The function should return the largest number of `[4, 9, 2, 7]`, but returns something else. Step through it and watch `best`: in the first round of the loop it changes to `1`, the position of the 9 instead of the 9 itself. Reading the code, most people miss it.

Up to 3,000 steps are recorded. For a long loop, make the list shorter first.

## What runs first?

This is a common interview question. The order surprises nearly everyone at first:

```
console.log('1: now');
setTimeout(() => console.log('4: timer'), 0);
Promise.resolve().then(() => console.log('3: promise'));
console.log('2: still now');
```

JavaScript finishes the normal code first. Then come promises, then timers. A timer of 0 milliseconds still has to wait until everything else is done.

## What works here

| Works | Doesn't work |
|---|---|
| Everything in your browser's JavaScript, including `await` on the top level | `document`, `window` and `alert`: there is no page |
| `fetch`, if the server allows other websites | Reading files from your computer |
| `console.table`, `console.time`, `console.group` | `require()` and npm packages |
| Classes, generators, `Map`, `Intl`, big numbers | TypeScript types |

The last value is shown even without `console.log`, as in the console of your browser.

An endless loop can't freeze the page. The code runs in the background and is stopped after 3 seconds, or after 10 or 30 if you choose so.

## Is this a compiler?

Not in the strict sense, though many people search for it by that name. JavaScript isn't turned into a program file first. The browser reads the text and translates it while it runs. That also means a result here is the result you get in *your* browser. A function that is too new for an old phone still works on this page.
