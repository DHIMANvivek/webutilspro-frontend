runs: device
privacy: The plan is read in your browser. It can contain values from your query, so nothing is sent.

---

## How to get a plan

Put this in front of your query and paste what comes back:

| Database | In front of the query |
|---|---|
| PostgreSQL | `EXPLAIN (ANALYZE, BUFFERS)` |
| MySQL 8 | `EXPLAIN ANALYZE` |

`ANALYZE` really runs the query. For an `UPDATE` or `DELETE`, wrap it so that nothing changes:

```
BEGIN;
EXPLAIN (ANALYZE, BUFFERS) DELETE FROM orders WHERE placed_at < '2020-01-01';
ROLLBACK;
```

Without `ANALYZE` you only get the database's guess, and no times.

## Reading it yourself

A plan is read from the inside out: the steps furthest to the right run first. Three things are worth looking for:

1. **Time that belongs to the step itself.** The times in a plan include everything below them. This page subtracts that, so you see where the time is really spent.
2. **`loops`.** "0.02 ms, loops=50000" isn't 0.02 ms. It is a whole second.
3. **Rows expected against rows found.** If the database guessed 10 and got 100,000, it chose its plan with the wrong number. `ANALYZE table_name;` often repairs that.

## What the usual fixes bring

We tried the advice of this page on PostgreSQL 17 with 50,000 customers, 400,000 orders and a million order lines:

| Problem | Before | After |
|---|---:|---:|
| Orders of each customer, no index on `customer_id` | 495 ms | 0.19 ms |
| Page 10,001 with `OFFSET 200000` | 101 ms | 0.21 ms |
| `NOT IN` with a list from another table | 147 s | 42 ms |
| Sort that didn't fit in memory, `work_mem` raised | 213.6 ms | 213.9 ms |

The last line is there on purpose. More memory is common advice, and on a fast disk it changed nothing. Measure before and after, and keep only what helps. The [guide to missing indexes](/guides/missing-database-index) has the queries and all the results.

## An index isn't free

Every index takes space and has to be updated with every write. A table with ten of them is slow to fill. Before you add one, check whether an existing index already starts with the same column. On a busy PostgreSQL server, use `CREATE INDEX CONCURRENTLY`. The plain form blocks all writes to the table until it is finished.
