-- Cenário 5: comportamento quando ocorre uma exceção DEPOIS do lock já
-- adquirido (dentro de apply_purchase_event, a guarda de titularidade de
-- purchase_conflict_guard). Reproduz o caminho real de produção: cada
-- chamada da rota é 1 transação só, sem BEGIN explícito do cliente — a
-- exceção não é capturada por ninguém em SQL, aborta a transação inteira,
-- e é o PostgREST (fora deste teste) que traduz isso num {error} pro
-- client JS, sem nunca deixar a conexão numa transação pendente.
\set ON_ERROR_STOP off

reset role;
truncate public.purchases;
update public.profiles set has_paid_access = false;
set role service_role;

\echo '--- prepara: compra existente pertence a USER_ID ---'
select apply_purchase_event('11111111-1111-1111-1111-111111111111'::uuid, 'mp', 'evt-titularidade', '2026-01-01T10:00:00Z'::timestamptz, 'paid', 14790);

\echo '--- Parte A: exceção NÃO capturada por ninguém em SQL (caminho real de producao) ---'
begin;
select apply_purchase_event('22222222-2222-2222-2222-222222222222'::uuid, 'mp', 'evt-titularidade', '2026-01-02T10:00:00Z'::timestamptz, 'paid', 14790);
-- A linha acima deve FALHAR aqui (erro esperado) — a transação entra em
-- estado abortado; a linha abaixo é só pra sair desse estado.
rollback;

\set ON_ERROR_STOP on
\echo '--- confirma: nenhum lock preso na sessão após o ROLLBACK forçado pela exceção ---'
select count(*) as locks_na_sessao_apos_excecao_nao_capturada from pg_locks where locktype = 'advisory' and pid = pg_backend_pid();

\echo '--- confirma: a compra original NUNCA foi alterada pela tentativa que falhou ---'
reset role;
select user_id, status from public.purchases where provider_event_id = 'evt-titularidade';
set role service_role;

\echo '--- Parte B: exceção capturada internamente (DO block), pra comparação ---'
do $$
begin
  perform apply_purchase_event('22222222-2222-2222-2222-222222222222'::uuid, 'mp', 'evt-titularidade', '2026-01-02T10:00:00Z'::timestamptz, 'paid', 14790);
exception when others then
  raise notice 'Exceção capturada internamente pelo DO block: %', sqlerrm;
end;
$$;
\echo '--- confirma: lock também liberado quando a exceção é capturada e o DO/transação implícita termina normalmente ---'
select count(*) as locks_na_sessao_apos_do_block from pg_locks where locktype = 'advisory' and pid = pg_backend_pid();
