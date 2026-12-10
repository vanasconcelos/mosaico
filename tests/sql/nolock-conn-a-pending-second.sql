-- Comparação sem lock — Conexão A (inicia DEPOIS, ~0.7s): evento
-- 'pending'. Sem o advisory lock, A pode ler v_has_access ANTES do
-- insert 'paid' de B ficar visível, e sobrescrever has_paid_access com um
-- valor obsoleto quando acordar e escrever DEPOIS de B.
\set ON_ERROR_STOP on
set role service_role;
\echo 'A (pending, inicia depois): timestamp antes:' `date +%s.%N`
select apply_purchase_event_no_lock('11111111-1111-1111-1111-111111111111'::uuid, 'mp', 'evt-cmp-a-pending', '2026-04-01T10:00:00Z'::timestamptz, 'pending', 14790);
\echo 'A: função retornou, timestamp:' `date +%s.%N`
