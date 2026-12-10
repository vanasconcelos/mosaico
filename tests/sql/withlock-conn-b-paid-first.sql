\set ON_ERROR_STOP on
set role service_role;
\echo 'B (paid, COM lock, inicia primeiro): timestamp antes:' `date +%s.%N`
begin;
select apply_purchase_event('11111111-1111-1111-1111-111111111111'::uuid, 'mp', 'evt-cmp-b-paid', '2026-04-01T11:00:00Z'::timestamptz, 'paid', 14790);
select pg_sleep(2);
commit;
\echo 'B: COMMIT feito, timestamp:' `date +%s.%N`
