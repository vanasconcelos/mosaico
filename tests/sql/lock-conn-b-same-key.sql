-- Conexão B: tenta adquirir a MESMA chave (mesmo USER_ID) que a Conexão A
-- já está segurando. Deve ficar bloqueada até A liberar.
\set ON_ERROR_STOP on
\echo 'B: tentando a MESMA chave de A, timestamp:' `date +%s.%N`
begin;
select pg_advisory_xact_lock(
  ('x' || substr(replace('11111111-1111-1111-1111-111111111111', '-', ''), 1, 8))::bit(32)::int,
  ('x' || substr(replace('11111111-1111-1111-1111-111111111111', '-', ''), 25, 8))::bit(32)::int
);
\echo 'B: conseguiu o lock (só deveria acontecer DEPOIS de A liberar), timestamp:' `date +%s.%N`
commit;
