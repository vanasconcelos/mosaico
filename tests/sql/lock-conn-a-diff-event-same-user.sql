-- Cenário 8 — Conexão A: processa 'evt-8a' (pending) para USER_ID, depois
-- dorme 3s segurando a transação/lock antes do COMMIT.
\set ON_ERROR_STOP on
reset role;
truncate public.purchases;
update public.profiles set has_paid_access = false;
set role service_role;

\echo 'A: timestamp antes:' `date +%s.%N`
begin;
select apply_purchase_event('11111111-1111-1111-1111-111111111111'::uuid, 'mp', 'evt-8a', '2026-03-01T10:00:00Z'::timestamptz, 'pending', 14790);
\echo 'A: função retornou, dormindo 3s, timestamp:' `date +%s.%N`
select pg_sleep(3);
commit;
\echo 'A: COMMIT feito, timestamp:' `date +%s.%N`
