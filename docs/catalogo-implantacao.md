# Procedimento de implantação do catálogo no Supabase — Mosaico

Este documento descreve como aplicar `scripts/catalog-seed.sql` ao projeto Supabase real (`mosaico-sp`, `irfmkiikyquqjmasmzaj`) quando isso for autorizado. Não execute nenhum passo remoto sem autorização expressa da Ana para aquela ação específica.

## ⚠️ Defeito confirmado e migration corretiva já escrita (não aplicada remotamente)

**Causa (confirmada em PostgreSQL 17 descartável, nunca inferida):** o constraint `templates_check`, criado por `0001_schema.sql` como
```sql
check (original_canva_url is distinct from canva_editable_url)
```
rejeita qualquer linha onde as duas colunas são `NULL` ao mesmo tempo — em SQL, `NULL IS DISTINCT FROM NULL` é **falso** (confirmado por consulta direta: `select null::text is distinct from null::text` → `f`). Como os 323 templates reais têm as duas colunas `NULL` hoje, **toda inserção falhava**.

**Nome real do constraint**, confirmado via `pg_get_constraintdef`/`pg_constraint` (nunca presumido): `templates_check`.

**Correção escrita e testada**: `supabase/migrations/0009_fix_templates_canva_url_check.sql` (número 0009, não 0008 — "0008" está reservado para a migration de autorização por compra individual/chargeback, ainda não escrita, ver seção 9.3 de `docs/mosaico-context.md`). **Nunca aplicada a nenhum ambiente remoto** — só testada em container Docker descartável.

```sql
alter table templates drop constraint templates_check;
alter table templates add constraint templates_check
  check (
    original_canva_url is null
    or canva_editable_url is null
    or original_canva_url <> canva_editable_url
  );
```

**Resultado real da matriz de testes** (PostgreSQL 17 descartável, cada caso isolado em transação própria com ROLLBACK):

| Original | Editável | Resultado | Confirmado |
|---|---|---|---|
| NULL | NULL | ACEITO | ✅ |
| URL A | NULL | ACEITO | ✅ |
| NULL | URL A | ACEITO | ✅ |
| URL A | URL B (distintas) | ACEITO | ✅ |
| URL A | URL A (idênticas) | REJEITADO | ✅ |
| `''` | `''` | REJEITADO (strings vazias contam como valor, e são iguais) | ✅ |
| `''` | NULL | ACEITO | ✅ |
| URL A?x=1 | URL A?x=2 | ACEITO (valores distintos) | ✅ |

**Importante — estado do ambiente remoto real**: o schema (`kits`/`templates`/etc., RLS habilitada) já existe no projeto Supabase real `mosaico-sp` — confirmado em fase anterior via `list_tables` — mas **sem histórico de migration rastreado** (`list_migrations` retorna vazio; foi aplicado por execução direta de SQL, não pelo fluxo de CLI). Isso significa que o `templates_check` **buggy já existe no banco real hoje**, herdado de quando o schema foi aplicado — a migration 0009 precisa ser aplicada **sobre esse estado já existente**, não como parte de uma sequência "do zero".

## 1. Pré-requisitos
- Migration `0009_fix_templates_canva_url_check.sql` revisada e autorizada para aplicação remota (escrita e testada nesta fase — aplicação real ainda pendente de autorização).
- `scripts/validate-seed-postgres.sh` rodado com sucesso (todos os cenários) na véspera da aplicação real, contra a versão mais recente do seed.
- Token de acesso Supabase com permissão de escrita no projeto `mosaico-sp` (nunca revelado no chat — obtido e usado por você diretamente).

## 2. Identificação do projeto correto
- Projeto: `mosaico-sp`
- Ref: `irfmkiikyquqjmasmzaj`
- Região: `sa-east-1`
- Confirme isso na própria URL/console do Supabase antes de colar qualquer SQL.

## 3. Confirmação do ambiente
Nunca presuma — rode (leitura, sem risco):
```sql
select current_database(), inet_server_addr();
```
E confirme visualmente contra o painel do Supabase que é o projeto certo, não um branch/preview acidental.

## 4. Verificação do schema
```sql
select relname, relrowsecurity from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r'
  and relname in ('kits','packs','templates','tags','template_tags','profiles','purchases');
```
Esperado: 7 linhas, todas `relrowsecurity = t`. Ou rode `node scripts/preflight-catalog-deploy.mjs` apontado para o projeto real (variáveis `PG*`, nunca `.env.local`).

Confirme também se `0009_fix_templates_canva_url_check.sql` já foi aplicada:
```sql
select pg_get_constraintdef(oid) from pg_constraint
where conrelid = 'public.templates'::regclass and conname = 'templates_check';
```
Se a definição ainda contiver só `IS DISTINCT FROM` (sem `IS NULL`), a migration 0009 **ainda não foi aplicada** — aplique-a antes do seed, ou toda inserção vai falhar exatamente como documentado acima.

## 5. Verificação de registros existentes
```sql
select count(*) from kits; select count(*) from templates;
```
Esperado antes da primeira aplicação: `0` e `0` (confirmado remotamente em fases anteriores).

## 6. Conferência de slugs
`node scripts/preflight-catalog-deploy.mjs` já faz isso — lista quantos slugs do catálogo atual já colidem com o que existe no banco.

## 7. Conferência de links do Canva
Antes de aplicar qualquer seed, confirme quantas linhas já têm `canva_editable_url` preenchido (se for uma segunda aplicação futura) — **nunca aplique um seed que não passou por `scripts/import-canva-links.mjs` se a intenção é já trazer os links reais junto**.

## 8. Estratégia de recuperação
Antes de aplicar, exporte o estado atual (mesmo vazio, para registro):
```bash
# via Supabase CLI ou pg_dump, feito por você, fora deste repositório
pg_dump --schema-only --table=kits --table=templates ...
```
Como o banco está vazio hoje, "recuperação" nesta primeira aplicação significa apenas: se algo der errado, `truncate table templates, kits cascade;` e recomeçar — não há dado de produção para perder ainda.

## 9. Revisão do SQL
Leia `scripts/catalog-seed.sql` gerado na hora (`node scripts/generate-catalog-seed.mjs`) — nunca um arquivo antigo. Confirme contagem no topo do próprio arquivo (`-- Fonte: ... (11 kits) + ... (323 templates)`).

## 10. Aplicação
Via SQL Editor do Supabase (ou `psql` contra a connection string do projeto) — nunca via este agente diretamente, é escrita remota fora do escopo de qualquer fase já autorizada até agora.

## 11. Verificação pós-aplicação
Repita a Seção 5 — esperado agora `11` e `323`.

## 12. Contagem de registros
Igual à seção 11.

## 13. Verificação de relacionamentos
```sql
select count(*) from templates t left join kits k on k.id = t.kit_id where t.kit_id is not null and k.id is null;
```
Esperado: `0`.

## 14. Testes funcionais

**Atualizado em 2026-11-23 (Fase 2 da "Operação Conclusão Total do
Site") — a frase original abaixo ficou desatualizada e foi corrigida:**
desde a Fase 2, `/kits`, `/kits/[slug]`, `/templates/[slug]`, `/sobre`,
`/conta` e `sitemap.xml` passaram a ler de `src/lib/catalog.ts`, que
**prefere o banco real** e só cai para o catálogo estático quando o
banco está vazio/indisponível. Isso significa que, a partir do momento
em que este seed for aplicado, essas páginas passam a servir os dados
reais automaticamente — **sem precisar de nenhum deploy ou mudança de
código adicional**, e também **sem precisar pedir autorização de novo
para "ligar" a leitura** (essa parte já está pronta e testada: 178/178
testes, `tsc`/`lint`/`build` limpos, verificação visual ao vivo).

Consequência prática que não existia quando este documento foi
escrito: aplicar o seed deixa de ser "só linhas numa tabela, invisíveis
no site" e passa a ser **imediatamente visível para qualquer visitante
real** em produção, no instante em que for aplicado lá. Por isso, a
aplicação remota deste seed não deve ser feita sem checar antes a
regra já vigente de "não libere templates sem links reais e aprovação"
— especificamente, confirmar que `canva_editable_url` só vem
preenchido (via `scripts/import-canva-links.mjs`) para os templates
que já passaram pela allowlist de distribuição existente; qualquer
template com `canva_editable_url` ainda `NULL` continua
correto/esperado (não é um defeito — é a mesma semântica de
"ainda sem link" já coberta pela migration 0009).

Teste funcional real desta etapa, sem mudança: consultas SQL diretas
(seções 11-13) continuam sendo a prova de que o seed foi aplicado
corretamente. O que muda é que, **depois** dessa confirmação, abrir
`/kits`/`/templates/[slug]` no ambiente onde a aplicação ocorreu já é,
em si, um teste funcional adicional (rendering real, não só contagem).

## 15. Critérios para interromper
- Qualquer contagem diferente do esperado.
- Qualquer erro além do já documentado (constraint corrigido).
- Qualquer sinal de estar no projeto errado.
- Qualquer `UPDATE`/`DELETE` inesperado no plano de execução do SQL Editor.

## 16. Procedimento de recuperação
Primeira aplicação (banco vazio antes): `truncate table templates, kits cascade;` reverte completamente, sem risco — nenhum dado de usuário/compra é afetado (tabelas `profiles`/`purchases` não fazem parte deste seed). Aplicações futuras (banco já populado com links reais): **nunca** use `truncate` — seria destruir trabalho real; nesse caso, qualquer correção deve ser um `UPDATE` cirúrgico, revisado antes de rodar, nunca um re-seed completo.
