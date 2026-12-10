-- Cenário 8 — Conexão B: processa 'evt-8b' (paid) para o MESMO USER_ID,
-- um provider_event_id DIFERENTE de A. Deve bloquear (mesma chave de
-- lock, por usuário) até A commitar, mas ambos os eventos devem terminar
-- persistidos com sucesso (nunca falhar por causa do lock).
\set ON_ERROR_STOP on
set role service_role;
\echo 'B: timestamp antes:' `date +%s.%N`
select apply_purchase_event('11111111-1111-1111-1111-111111111111'::uuid, 'mp', 'evt-8b', '2026-03-01T11:00:00Z'::timestamptz, 'paid', 14790);
\echo 'B: função retornou, timestamp:' `date +%s.%N`
