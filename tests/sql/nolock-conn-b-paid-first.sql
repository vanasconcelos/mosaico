-- Comparação sem lock — Conexão B (inicia PRIMEIRO): evento 'paid'. O
-- atraso artificial dentro da função (pg_sleep(2)) está entre a leitura
-- de v_has_access e a escrita em profiles.
\set ON_ERROR_STOP on
set role service_role;
\echo 'B (paid, inicia primeiro): timestamp antes:' `date +%s.%N`
select apply_purchase_event_no_lock('11111111-1111-1111-1111-111111111111'::uuid, 'mp', 'evt-cmp-b-paid', '2026-04-01T11:00:00Z'::timestamptz, 'paid', 14790);
\echo 'B: função retornou, timestamp:' `date +%s.%N`
