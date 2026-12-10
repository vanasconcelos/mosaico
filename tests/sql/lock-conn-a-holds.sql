-- Conexão A: adquire o lock para USER_ID e segura por 4 segundos antes de
-- liberar (COMMIT), para dar tempo da Conexão B tentar a mesma chave
-- enquanto A ainda segura.
\set ON_ERROR_STOP on
\echo 'A: iniciando, timestamp:' `date +%s.%N`
begin;
select pg_advisory_xact_lock(
  ('x' || substr(replace('11111111-1111-1111-1111-111111111111', '-', ''), 1, 8))::bit(32)::int,
  ('x' || substr(replace('11111111-1111-1111-1111-111111111111', '-', ''), 25, 8))::bit(32)::int
);
\echo 'A: lock adquirido, dormindo 4s, timestamp:' `date +%s.%N`
select pg_sleep(4);
commit;
\echo 'A: COMMIT feito (lock liberado), timestamp:' `date +%s.%N`
