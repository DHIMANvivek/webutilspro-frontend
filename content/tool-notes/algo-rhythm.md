runs: device
privacy: Everything is calculated, drawn and played on your device.

---

## What you see and hear

Each bar is a number. Yellow bars are being compared, red ones are being moved, and green ones are in their final place. The pitch follows the height of the bar, so you can hear how a method works. Bubble sort climbs the same scale again and again. Merge sort plays short runs that grow longer.

## Who wins depends on the list

We let the seven methods sort 40 bars, 300 times for each kind of order, and counted the comparisons. These are the averages:

| Method | Mixed up | Nearly in order | Backwards |
|---|---:|---:|---:|
| Merge sort | 165 | 121 | 100 |
| Quick sort | 189 | 605 | 780 |
| Shell sort | 267 | 179 | 254 |
| Heap sort | 307 | 321 | 278 |
| Insertion sort | 469 | 95 | 858 |
| Bubble sort | 780 | 780 | 780 |
| Selection sort | 780 | 780 | 780 |

Two things stand out. **Insertion sort**, a slow method on paper, beats everything when the list is nearly in order. And **quick sort** gets three times slower on the same list. It takes the last value as the one to divide by, and in an ordered list that is always the largest. Real libraries choose that value more carefully for this reason.

Comparisons aren't everything. Selection sort needs only 36 moves, fewer than any other. Where writing is expensive, that can matter more.

## Twice the bars, how much more work?

That is what O(n²) and O(n log n) are about. We went from 40 to 80 bars in mixed order:

- Bubble sort: from 780 to 3,160 comparisons, **four times** as many.
- Merge sort: from 165 to 408, **two and a half times** as many.

With 40 bars you hardly notice. For a million numbers, merge sort took 0.2 seconds on our computer. Bubble sort took 19 seconds for a tenth of them, which makes about half an hour for all.

## What your language uses

You will rarely write one of these yourself. Python, Java and the engine behind Chrome and Node.js use Timsort or a close relative of it. It combines merge sort with insertion sort for short pieces, because real data is often partly in order. That is exactly what the table shows.

Set the bars to *nearly sorted*, choose *Race all seven*, and bet on a winner before you press play.
