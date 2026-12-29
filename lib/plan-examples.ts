// Plans from real test databases: PostgreSQL 17.12 with 50,000 customers, 400,000 orders and 1,000,000 order lines, and MySQL 8.4 with 20,000 customers and 120,000 orders.

export const PLAN_EXAMPLES: [string, string, string][] = [
    ['orders', 'Orders per customer, 0.5 seconds', `Limit  (cost=0.00..318725.50 rows=40 width=12) (actual time=31.600..487.657 rows=40 loops=1)
  ->  Seq Scan on customers c  (cost=0.00..79027988.34 rows=9918 width=12) (actual time=13.784..469.816 rows=40 loops=1)
        Filter: (country = 'DE'::text)
        Rows Removed by Filter: 175
        SubPlan 1
          ->  Aggregate  (cost=7968.02..7968.03 rows=1 width=8) (actual time=11.740..11.740 rows=1 loops=40)
                ->  Seq Scan on orders o  (cost=0.00..7968.00 rows=9 width=0) (actual time=1.336..11.734 rows=8 loops=40)
                      Filter: (customer_id = c.id)
                      Rows Removed by Filter: 399992
Planning Time: 0.700 ms
JIT:
  Functions: 11
  Options: Inlining false, Optimization false, Expressions true, Deforming true
  Timing: Generation 0.402 ms (Deform 0.130 ms), Inlining 0.000 ms, Optimization 4.224 ms, Emission 13.620 ms, Total 18.246 ms
Execution Time: 596.762 ms`],
    ['join', 'Sales of three joined tables', `Sort  (cost=20083.06..20083.07 rows=3 width=43) (actual time=56.762..62.408 rows=5 loops=1)
  Sort Key: (sum(((i.quantity)::numeric * i.price))) DESC
  Sort Method: quicksort  Memory: 25kB
  ->  Finalize GroupAggregate  (cost=20081.58..20083.04 rows=3 width=43) (actual time=56.595..62.375 rows=5 loops=1)
        Group Key: c.country
        ->  Gather Merge  (cost=20081.58..20082.94 rows=6 width=43) (actual time=56.559..62.361 rows=15 loops=1)
              Workers Planned: 2
              Workers Launched: 2
              ->  Partial GroupAggregate  (cost=19081.56..19082.22 rows=3 width=43) (actual time=53.246..53.388 rows=5 loops=3)
                    Group Key: c.country
                    ->  Sort  (cost=19081.56..19081.66 rows=42 width=13) (actual time=53.206..53.230 rows=651 loops=3)
                          Sort Key: c.country
                          Sort Method: quicksort  Memory: 45kB
                          Worker 0:  Sort Method: quicksort  Memory: 44kB
                          Worker 1:  Sort Method: quicksort  Memory: 45kB
                          ->  Parallel Hash Join  (cost=6981.01..19080.42 rows=42 width=13) (actual time=16.683..52.958 rows=651 loops=3)
                                Hash Cond: (i.order_id = o.id)
                                ->  Parallel Seq Scan on order_items i  (cost=0.00..10536.67 rows=416667 width=14) (actual time=0.013..15.141 rows=333333 loops=3)
                                ->  Parallel Hash  (cost=6980.71..6980.71 rows=24 width=7) (actual time=16.496..16.497 rows=272 loops=3)
                                      Buckets: 1024  Batches: 1  Memory Usage: 104kB
                                      ->  Hash Join  (cost=1042.06..6980.71 rows=24 width=7) (actual time=2.562..16.414 rows=272 loops=3)
                                            Hash Cond: (o.customer_id = c.id)
                                            ->  Parallel Seq Scan on orders o  (cost=0.00..5320.94 rows=235294 width=8) (actual time=0.007..6.529 rows=133333 loops=3)
                                            ->  Hash  (cost=1042.00..1042.00 rows=5 width=7) (actual time=2.441..2.442 rows=111 loops=3)
                                                  Buckets: 1024  Batches: 1  Memory Usage: 13kB
                                                  ->  Seq Scan on customers c  (cost=0.00..1042.00 rows=5 width=7) (actual time=0.017..2.422 rows=111 loops=3)
                                                        Filter: (email ~~ 'user123%'::text)
                                                        Rows Removed by Filter: 49889
Planning Time: 1.864 ms
Execution Time: 62.627 ms`],
    ['notin', 'NOT IN, two and a half minutes', `Finalize Aggregate  (cost=169575740.23..169575740.24 rows=1 width=8) (actual time=146974.468..146983.804 rows=1 loops=1)
  ->  Gather  (cost=169575740.11..169575740.22 rows=1 width=8) (actual time=145337.340..146983.774 rows=2 loops=1)
        Workers Planned: 1
        Workers Launched: 1
        ->  Partial Aggregate  (cost=169574740.11..169574740.12 rows=1 width=8) (actual time=146145.728..146145.729 rows=1 loops=2)
              ->  Parallel Index Only Scan using customers_pkey on customers  (cost=0.29..169574703.35 rows=14706 width=0) (actual time=22092.444..146145.668 rows=6 loops=2)
                    Filter: (NOT (ANY (id = (SubPlan 1).col1)))
                    Rows Removed by Filter: 24994
                    Heap Fetches: 0
                    SubPlan 1
                      ->  Materialize  (cost=0.00..10531.00 rows=400000 width=4) (actual time=0.001..3.862 rows=50066 loops=50000)
                            ->  Seq Scan on orders  (cost=0.00..6968.00 rows=400000 width=4) (actual time=0.001..2.408 rows=49918 loops=17793)
Planning Time: 0.653 ms
JIT:
  Functions: 14
  Options: Inlining true, Optimization true, Expressions true, Deforming true
  Timing: Generation 0.717 ms (Deform 0.103 ms), Inlining 84.752 ms, Optimization 23.984 ms, Emission 22.378 ms, Total 131.831 ms
Execution Time: 147000.831 ms`],
    ['mysql', 'MySQL: the newest pending orders', `-> Limit: 10 row(s)  (cost=27095 rows=10) (actual time=18.7..18.8 rows=10 loops=1)
    -> Nested loop inner join  (cost=27095 rows=120032) (actual time=18.7..18.7 rows=10 loops=1)
        -> Sort: o.total DESC  (cost=12091 rows=120032) (actual time=18.7..18.7 rows=10 loops=1)
            -> Filter: (o.\`status\` = 'pending')  (cost=12091 rows=120032) (actual time=0.198..18.7 rows=300 loops=1)
                -> Table scan on o  (cost=12091 rows=120032) (actual time=0.165..13.9 rows=120000 loops=1)
        -> Single-row index lookup on c using PRIMARY (id=o.customer_id)  (cost=0.25 rows=1) (actual time=0.00238..0.0024 rows=1 loops=10)`],
];
