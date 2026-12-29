runs: device
privacy: Your table definitions stay in the browser. The page needs only the structure, so leave out the data.

---

## Get your tables into the diagram

You don't need to write anything. Every database can print its own structure:

| Database | Command |
|---|---|
| PostgreSQL | `pg_dump --schema-only mydb > schema.sql` |
| MySQL, MariaDB | `mysqldump --no-data mydb > schema.sql` |
| SQLite | `sqlite3 my.db .schema > schema.sql` |

Drop the file on the left side. Tables you can drag around, and the lines follow. Then save the picture as PNG or SVG for your documentation.

## What the lines mean

Each line is a foreign key: a column that holds the key of a row in another table. The end with the fork is the side that can have many rows. *One customer, many orders* has its fork at the orders.

If two tables are both "many", there is a third one in between. An order has many products and a product is in many orders, so a table such as `order_items` holds one row for each pair, along with the quantity.

## The mistakes it looks for

A database accepts all of these without a word:

- **A foreign key without an index.** PostgreSQL and SQLite don't create one. In our [test with a million rows](/guides/missing-database-index), adding two of them made a query four times faster. MySQL does it by itself, so you won't see this remark there.
- **Money in a `float` or `real` column.** Such a column can't hold 0.10 exactly, and sums drift by a cent.
- **A link between different types**, such as `int` to `bigint`. It works until the numbers pass 2,147,483,647.
- **`customer_id` without a foreign key.** The database then accepts orders for customers who don't exist.
- **A password column that is too short** for a hash. bcrypt needs 60 characters.
- **No primary key**, or an index that another one already covers.

These are hints, not errors. A log table without a foreign key can be a good decision.

## Moving to another database

The same tables can be written for PostgreSQL, MySQL, SQLite, Prisma, Drizzle or as a Mermaid diagram for a README. Types that don't exist elsewhere are replaced by the nearest one: a `uuid` becomes `char(36)` in MySQL, for example. Triggers, views and stored procedures aren't carried over. Run the result on an empty database first.
