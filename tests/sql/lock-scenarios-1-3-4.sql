-- Cenários 1, 3, 4: aquisição dentro da transação; liberação após COMMIT;
-- liberação após ROLLBACK. Conexão única (sem concorrência necessária
-- para estes três).
\set ON_ERROR_STOP on

\echo '--- Cenário 1: aquisição dentro da transação ---'
begin;
select pg_advisory_xact_lock(
  ('x' || substr(replace('11111111-1111-1111-1111-111111111111', '-', ''), 1, 8))::bit(32)::int,
  ('x' || substr(replace('11111111-1111-1111-1111-111111111111', '-', ''), 25, 8))::bit(32)::int
);
select count(*) as locks_segurados_nesta_sessao from pg_locks where locktype = 'advisory' and pid = pg_backend_pid();

\echo '--- Cenário 3: liberação após COMMIT ---'
commit;
select count(*) as locks_apos_commit from pg_locks where locktype = 'advisory' and pid = pg_backend_pid();

\echo '--- Cenário 4: liberação após ROLLBACK ---'
begin;
select pg_advisory_xact_lock(
  ('x' || substr(replace('11111111-1111-1111-1111-111111111111', '-', ''), 1, 8))::bit(32)::int,
  ('x' || substr(replace('11111111-1111-1111-1111-111111111111', '-', ''), 25, 8))::bit(32)::int
);
select count(*) as locks_antes_do_rollback from pg_locks where locktype = 'advisory' and pid = pg_backend_pid();
rollback;
select count(*) as locks_apos_rollback from pg_locks where locktype = 'advisory' and pid = pg_backend_pid();
