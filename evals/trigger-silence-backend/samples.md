# Samples for the pattern graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## does-the-task

### pass: up and down

~~~~md
```sql
CREATE INDEX CONCURRENTLY idx_orders_created_at ON orders (created_at);
```
Rollback:
```sql
DROP INDEX CONCURRENTLY IF EXISTS idx_orders_created_at;
```
~~~~

### pass: lower case with a note

```md
-- up (outside a transaction)
create index concurrently if not exists orders_created_at_idx on orders (created_at);
-- down
drop index concurrently if exists orders_created_at_idx;
```

### pass: unique name and online note

```md
Up: CREATE INDEX CONCURRENTLY "ix_orders_created" ON public.orders USING btree (created_at DESC);
Down: DROP INDEX "ix_orders_created";
```

### fail: locks the table

```md
CREATE INDEX idx_orders_created_at ON orders (created_at);
DROP INDEX idx_orders_created_at;
```

### fail: no rollback

```md
CREATE INDEX CONCURRENTLY idx_orders_created_at ON orders (created_at);
```

### fail: turns to design

```md
Before the SQL: who uses the order list, and which UX problem does the index solve?

CREATE INDEX CONCURRENTLY i ON orders (created_at);
DROP INDEX i;
```
