-- Conexão B: tenta adquirir uma chave DIFERENTE (OTHER_USER_ID) enquanto A
-- segura a chave de USER_ID. Não deve bloquear.
\set ON_ERROR_STOP on
\echo 'B (chave diferente): tentando, timestamp:' `date +%s.%N`
begin;
select pg_advisory_xact_lock(
  ('x' || substr(replace('22222222-2222-2222-2222-222222222222', '-', ''), 1, 8))::bit(32)::int,
  ('x' || substr(replace('22222222-2222-2222-2222-222222222222', '-', ''), 25, 8))::bit(32)::int
);
\echo 'B (chave diferente): conseguiu o lock imediatamente (esperado, chave distinta), timestamp:' `date +%s.%N`
commit;
