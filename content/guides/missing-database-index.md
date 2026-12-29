title: What a missing database index really costs, measured
description: We added indexes to a PostgreSQL database with 400,000 orders and timed 16 changes. One made a query 2,600 times faster. Others changed nothing or hurt.
lead: "Add an index" is the first advice for every slow query. Often it's right, sometimes it's useless. We tried the usual advice on a shop database with 400,000 orders and noted what each change brought.
finding: 495 → 0.19 ms | for the number of orders of 40 customers, after adding one index to one column
date: 2026-12-29
tools: sql-performance-architect, database-architect, json-to-csv
---

## The short version

- **An index on a foreign key is the best deal there is.** PostgreSQL doesn't create one for you.
- **The order of the columns matters.** The right order was almost three times faster than the wrong one.
- **Sometimes the query is the problem.** We wrote one of them differently, and it went from 147 seconds to 42 milliseconds.
- **Every index slows down writing.** With three more of them, adding 100,000 orders took almost eight times as long.

## The classic: a foreign key without an index

Each order belongs to a customer, so `orders` has a column `customer_id`. We want to know how many orders 40 customers have:

```
SELECT c.id,
       (SELECT count(*) FROM orders o WHERE o.customer_id = c.id) AS orders
FROM customers c
WHERE c.country = 'DE'
LIMIT 40;
```

Without an index, the database can only do one thing: read all 400,000 orders, and do it again for each customer. In the plan, that looks like this:

```
Seq Scan on orders o  (actual time=1.336..11.734 rows=8 loops=40)
  Filter: (customer_id = c.id)
  Rows Removed by Filter: 399992
```

12 milliseconds look harmless, until you see `loops=40`. It read 16 million rows to find 320. One line changes that:

```
CREATE INDEX ON orders (customer_id);
```

```bars
Time for the query above
Without an index | 495 ms
With an index on customer_id | 0.19 ms | yes
```

There is a second reason for this index, and many people only learn it when it hurts. If you delete a customer, the database has to make sure that no order is left behind. Without an index, it reads the whole table for that too. In our test this check took 12 ms for each deleted customer, and 0.13 ms with the index.

MySQL creates these indexes by itself. PostgreSQL, SQL Server and SQLite don't. This finds the ones that are missing in PostgreSQL:

```
SELECT c.conrelid::regclass AS table_name, a.attname AS column_name
FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
WHERE c.contype = 'f'
  AND NOT EXISTS (SELECT 1 FROM pg_index i
                  WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1]);
```

## Which column comes first?

This query counts the cancelled orders of the last 30 days:

```
SELECT count(*) FROM orders
WHERE status = 'cancelled' AND created_at > now() - interval '30 days';
```

| Index | Time |
|---|---:|
| `(created_at)` | 5.6 ms |
| `(status)` | 2.9 ms |
| `(created_at, status)` | 0.40 ms |
| `(status, created_at)` | 0.15 ms |

Put the column with `=` first and the one with `<` or `>` last. Think of a phone book: it's sorted by surname, then by first name. All the people called Smith whose first name starts with A to F are on one page. All the people called Anna are scattered over the whole book.

## When an index does nothing

**The column is wrapped in a function.** `WHERE lower(email) = 'user4711@example.com'` took 11.5 ms without an index and 11.2 ms with one on `email`. The database can't use it, because the index contains the addresses as they were typed. An index on `lower(email)` brought it down to 0.09 ms.

**The value is everywhere.** 95% of our orders are shipped. To add up their totals, PostgreSQL ignored the index on `status` and read the whole table: 32.5 ms before, 32.7 ms after. That's the right decision. Nobody uses the index of a book to find the word "the".

**The text starts with a wildcard.** For `LIKE '%99@example.com'` we tried the trigram index that is often recommended. It made the query slower, from 3.5 to 7.3 ms. Every address in our table ends in `@example.com`, so the index hardly narrowed anything down.

**The sorting doesn't fit into memory.** Another popular tip is a higher `work_mem`. Sorting all 400,000 orders took 213.6 ms before and 213.9 ms after. On a fast disk, that wasn't the problem.

## When the query is the problem

Which customers have never ordered anything? This looks fine, and took **147 seconds**:

```
SELECT count(*) FROM customers
WHERE id NOT IN (SELECT customer_id FROM orders);
```

The list of 400,000 numbers didn't fit into the memory that PostgreSQL gives to such a query (4 MB, unless you change it). So it went through the list again for every customer. This asks the same question and took **42 milliseconds**:

```
SELECT count(*) FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
```

`NOT IN` has another trap. If a single `customer_id` is empty (`NULL`), the answer is always zero.

**Pages with a high number** are a problem too. `LIMIT 20 OFFSET 200000` reads 200,020 rows and throws 200,000 away. With an index it still took 77 ms. If you remember the last row of the page before and continue from there, it takes 0.21 ms, no matter how far you go:

```
SELECT * FROM orders
WHERE (created_at, id) < ('2026-03-14 09:26:53+00', 184213)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

## All results

| Query | Change | Before | After |
|---|---|---:|---:|
| Orders of 40 customers | Index on `customer_id` | 495 ms | 0.19 ms |
| Customers without orders | `NOT EXISTS` instead of `NOT IN` | 147,000 ms | 42 ms |
| Page 10,001 | Continue from the last row | 101 ms | 0.21 ms |
| One customer by `lower(email)` | Index on `lower(email)` | 11.5 ms | 0.09 ms |
| Cancelled orders, last 30 days | Index on `(status, created_at)` | 5.6 ms | 0.15 ms |
| One customer by `email` | Index on `email` | 2.2 ms | 0.09 ms |
| 20 newest pending orders | Index on `(status, created_at)` | 5.0 ms | 0.35 ms |
| All pending orders | Index on `status` | 15.9 ms | 2.6 ms |
| Sales by country, three tables | Two indexes on foreign keys | 60.4 ms | 14.8 ms |
| Sums per customer | More `work_mem` | 208 ms | 167 ms |
| Sum of all shipped orders | Index on `status` | 32.5 ms | 32.7 ms |
| Sort all orders | More `work_mem` | 213.6 ms | 213.9 ms |
| Search with a wildcard at the start | Trigram index | 3.5 ms | 7.3 ms |

## What an index costs

Each new row has to be entered into every index, like a new page in a book with five registers. We added 100,000 orders to a table with 400,000:

```bars
Time to add 100,000 orders
Only the primary key | 0.17 s
1 more index | 0.37 s
2 more | 0.80 s
3 more | 1.32 s
5 more | 2.16 s
```

The five indexes took 90 MB, the table itself 29 MB. So don't add them just in case. This lists the ones that nobody has used since the counters were last reset:

```
SELECT relname, indexrelname, pg_size_pretty(pg_relation_size(indexrelid))
FROM pg_stat_user_indexes
WHERE idx_scan = 0
ORDER BY pg_relation_size(indexrelid) DESC;
```

Keep those that belong to a primary key or a unique column. They guard your data, even if no query uses them.

## A good way to go about it

1. Find the slow query. Put `EXPLAIN (ANALYZE, BUFFERS)` in front of it. Our [plan reader](/tools/sql-performance-architect) shows which step takes the time.
2. Look for `Seq Scan` with many "Rows Removed by Filter", and for large numbers of `loops`.
3. Change one thing.
4. Measure again. If it isn't faster, undo it.

On a database in use, write `CREATE INDEX CONCURRENTLY`. It takes longer, but others can keep writing to the table in the meantime.

## How we did it

On 29 December 2026 we filled a PostgreSQL 17 database with 50,000 customers, 400,000 orders and a million order lines, all made up at random. 0.3% of the orders are pending, 5% cancelled, the rest shipped. Each query ran five times, and we took the middle value. (Only the one with 147 seconds ran once.) The settings were the defaults, except where the table says otherwise.

**What this can't tell you.** The whole database fitted into the memory of a laptop. If yours has to read from a disk, the times get longer and the differences usually larger. Your data is not spread as evenly as ours either. So take the numbers as a guide to what is worth trying, and measure on your own database.
