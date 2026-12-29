runs: device
privacy: Your file is converted in this page. It is not uploaded.

---

## How nested data fits into a table

JSON can hold objects inside objects. A table can't, so each path becomes a column of its own. This list:

```
[
  { "id": 1, "address": { "city": "Lisbon" }, "tags": ["a", "b"] },
  { "id": 2, "extra": true }
]
```

turns into this table:

| id | address.city | tags | extra |
|---|---|---|---|
| 1 | Lisbon | ["a","b"] | |
| 2 | | | true |

- Every name that appears anywhere gets a column, also when only one row uses it.
- A list inside a row stays in one cell, written as JSON.
- If your list is wrapped, as in `{"data": [ … ]}`, the tool finds it and leaves the wrapper out.

In the other direction, a column called `address.city` becomes an object again, so data can go to a spreadsheet and come back in the same shape.

## Numbers that aren't numbers

Going from CSV to JSON, the tool has to decide what is a number. `7` becomes a number. These stay text, because turning them into numbers would change them:

- `007` and other codes with zeros in front
- `1.10`, which would become 1.1
- IDs with more digits than a program can count exactly

A spreadsheet is less careful. Excel removes the zeros from `007` as soon as you double-click the file. To keep them, open an empty sheet, choose **Data → From Text/CSV** and set that column to Text.

## If everything lands in one column

Excel splits a file at the sign that is normal for your country. In much of Europe that is a semicolon, because the comma is used for decimals. Choose **semicolon** above and make the file again.

A cell that starts with `=`, `+`, `-` or `@` can be run as a formula when a spreadsheet opens it. The converter leaves such cells exactly as they are, so look through data that came from strangers before you open it in Excel.
