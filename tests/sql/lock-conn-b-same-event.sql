-- Cenário 7 — Conexão B: tenta processar o MESMO provider_event_id
-- ('evt-concorrente'), mesmo usuário, com status/timestamp mais novo
-- ('paid', depois de A). Deve bloquear dentro de apply_purchase_event até
-- A commitar, e então vencer (timestamp mais novo).
\set ON_ERROR_STOP on
set role service_role;
\echo 'B: tentando o MESMO evento, timestamp antes:' `date +%s.%N`
select apply_purchase_event('11111111-1111-1111-1111-111111111111'::uuid, 'mp', 'evt-concorrente', '2026-02-02T10:00:00Z'::timestamptz, 'paid', 14790);
\echo 'B: função retornou (só deveria acontecer DEPOIS do COMMIT de A), timestamp:' `date +%s.%N`
