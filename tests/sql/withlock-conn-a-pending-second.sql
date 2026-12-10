\set ON_ERROR_STOP on
set role service_role;
\echo 'A (pending, COM lock, inicia depois): timestamp antes:' `date +%s.%N`
select apply_purchase_event('11111111-1111-1111-1111-111111111111'::uuid, 'mp', 'evt-cmp-a-pending', '2026-04-01T10:00:00Z'::timestamptz, 'pending', 14790);
\echo 'A: função retornou, timestamp:' `date +%s.%N`
