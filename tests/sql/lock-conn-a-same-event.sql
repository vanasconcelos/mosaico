-- Cenário 7 — Conexão A: processa o evento 'evt-concorrente' como
-- 'pending', depois dorme 3s SEGURANDO a transação (e o lock, adquirido
-- dentro de apply_purchase_event) antes do COMMIT — dá tempo da Conexão B
-- tentar o MESMO provider_event_id enquanto A ainda não terminou.
\set ON_ERROR_STOP on
reset role;
truncate public.purchases;
update public.profiles set has_paid_access = false;
set role service_role;

\echo 'A: timestamp antes:' `date +%s.%N`
begin;
select apply_purchase_event('11111111-1111-1111-1111-111111111111'::uuid, 'mp', 'evt-concorrente', '2026-02-01T10:00:00Z'::timestamptz, 'pending', 14790);
\echo 'A: função retornou, dormindo 3s antes do COMMIT, timestamp:' `date +%s.%N`
select pg_sleep(3);
commit;
\echo 'A: COMMIT feito, timestamp:' `date +%s.%N`
