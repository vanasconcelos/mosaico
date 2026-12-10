# Validação local do `pg_advisory_xact_lock` em `apply_purchase_event` — reconciliação documental e técnica

**Natureza deste documento:** fecha a rastreabilidade da validação isolada feita em container PostgreSQL 17 local/descartável (Docker, sem porta publicada, destruído ao final). Não é uma nova rodada de testes — consolida e reconcilia o que já foi executado, sem repetir nada.

**O que não foi feito ao preparar este documento:** nenhuma conexão ao Supabase real, nenhuma consulta remota, nenhuma alteração de função SQL de produção, CSV, allowlist, validador ou qualquer mecanismo de distribuição. Nenhum commit, push, merge ou deploy.

---

## 1-2. Comparação: função testada × última definição de produção capturada localmente

Duas fontes locais existem, de naturezas diferentes:

| Fonte | O que é |
|---|---|
| `supabase/migrations_archive/0004_atomic_purchase_access.sql` | Script de migration completo (inclui `begin`/`commit`, uma checagem de ownership pré-voo, e as 3 funções) — nunca aplicado remotamente segundo seu próprio cabeçalho |
| `tests/sql/apply-purchase-event-real-with-lock.sql` | Reconstrução de **só as 3 funções**, via `pg_get_functiondef` contra o projeto Supabase real, capturada numa fase **anterior** desta sessão de trabalho (não nesta etapa) |

Diff feito só no SQL executável (comentários removidos de ambos os lados antes de comparar, para isolar diferença de conteúdo real):

| Aspecto | Diferença encontrada |
|---|---|
| **Assinatura** (nome, parâmetros, tipos, ordem, retorno) | **Nenhuma diferença funcional** — `timestamptz` vs `timestamp with time zone` e `$$` vs `$function$` são formas equivalentes que `pg_get_functiondef` normaliza; `set search_path = public` vs `set search_path to 'public'` é a mesma instrução |
| **Corpo SQL — `apply_purchase_event`** | **1 diferença real:** a versão capturada tem `perform pg_advisory_xact_lock(...)` como primeira instrução do corpo; o arquivo local (0004) não tem essa chamada em lugar nenhum |
| **Chave do advisory lock** | Só existe na versão capturada. Deriva de `p_user_id` (UUID sem hífens, dividido em duas metades hex de 8 caracteres, cada uma convertida via `::bit(32)::int`) — **o lock é por usuário**, nunca por compra individual |
| **Ordem das operações** | Capturada: lock → `insert ... on conflict` → recomputa `has_paid_access` → `update profiles` → `return`. Local (0004): mesma sequência, **sem** o passo de lock no início |
| **Tratamento de exceções** | **Idêntico** nas duas fontes — inteiramente dentro de `purchase_conflict_guard`, que não tem nenhuma diferença de conteúdo entre as duas versões |
| **Regras de titularidade** | **Idênticas** — mesma função `purchase_conflict_guard`, byte a byte igual (fora de formatação), nas duas fontes |
| **Escopo do arquivo (não é diferença de função)** | 0004 inclui `begin`/`commit` do script de migration e uma checagem de ownership pré-voo (`do $$ ... end $$`) que nunca fez parte da função em si — `pg_get_functiondef` nunca devolveria isso, por definição, já que reconstrói só a função |

**Conclusão desta comparação:** a única diferença funcional real, em qualquer dimensão pedida, é a presença do `pg_advisory_xact_lock` — já era a divergência conhecida e registrada (`docs/canva-licenciamento-migracao-schema.md`), agora confirmada com precisão linha a linha, sem nenhuma diferença adicional de assinatura, exceção ou titularidade.

## 3. Limitação expressa — não é uma leitura de produção em tempo real

**A versão "capturada" usada nesta e na etapa anterior é um snapshot de uma fase anterior desta sessão, não uma leitura feita agora.** Não há, a partir dos arquivos locais, nenhuma forma de confirmar que a função atualmente implantada no Supabase real ainda é exatamente essa — ela pode ter mudado desde a captura, por qualquer caminho fora deste repositório (SQL Editor do painel, outra sessão, etc.), e nada aqui detectaria isso. **O teste local valida o comportamento desta cópia específica — nunca "a versão de produção comprovada", presente ou futura.**

## 4. Arquivos de teste — 1 por cenário

| Arquivo | Linhas | Cenário coberto |
|---|---|---|
| `setup-lock-test-schema.sql` | 30 | Schema descartável mínimo (`profiles`, `purchases`, 2 usuários de teste, role `service_role`) |
| `apply-purchase-event-real-with-lock.sql` | 107 | A função real capturada (com lock) + as 2 funções auxiliares, aplicada ao container |
| `apply-purchase-event-no-lock-variant.sql` | 53 | Variante de comparação — idêntica, menos o lock, com atraso artificial só para tornar a corrida observável |
| `lock-scenarios-1-3-4.sql` | 26 | Cenários 1, 3, 4 — aquisição dentro da transação; liberação após `COMMIT`; liberação após `ROLLBACK` (conexão única) |
| `lock-conn-a-holds.sql` | 14 | Cenário 2/6 — conexão A, segura o lock de `USER_ID` por 4s |
| `lock-conn-b-same-key.sql` | 11 | Cenário 2 — conexão B, tenta a MESMA chave enquanto A segura (bloqueio real comprovado) |
| `lock-conn-b-different-key.sql` | 11 | Cenário 6 — conexão B, chave DIFERENTE (`OTHER_USER_ID`), nunca bloqueia |
| `lock-scenario-5-exception.sql` | 43 | Cenário 5 — liberação do lock quando ocorre exceção (titularidade), não capturada e capturada em bloco `DO` |
| `lock-conn-a-same-event.sql` | 17 | Cenário 7 — conexão A, processa `evt-concorrente` e segura a transação |
| `lock-conn-b-same-event.sql` | 9 | Cenário 7 — conexão B, mesmo evento, mesmo usuário, concorrente |
| `lock-conn-a-diff-event-same-user.sql` | 15 | Cenário 8 — conexão A, evento `evt-8a`, segura a transação |
| `lock-conn-b-diff-event-same-user.sql` | 9 | Cenário 8 — conexão B, evento `evt-8b` diferente, mesmo usuário, concorrente |
| `nolock-conn-b-paid-first.sql` | 8 | Comparação sem lock — conexão B (`paid`), inicia primeiro |
| `nolock-conn-a-pending-second.sql` | 9 | Comparação sem lock — conexão A (`pending`), inicia depois — reproduz a corrupção |
| `withlock-conn-b-paid-first.sql` | 8 | Comparação com lock, mesma ordem exata — conexão B (`paid`), inicia primeiro |
| `withlock-conn-a-pending-second.sql` | 5 | Comparação com lock, mesma ordem exata — conexão A (`pending`), inicia depois — confirma a correção |

Também reutilizado, sem alteração: `tests/sql/verify-apply-purchase-event.sql` (já existente, roteiro original — rodado integralmente contra a função real, scripts 1-9/O1-O6, todos confirmados).

## 5-6. Resultados preservados (não repetidos nesta etapa)

| Cenário | Resultado |
|---|---|
| 1 — aquisição | 1 lock em `pg_locks` dentro da transação |
| 2 — mesma chave bloqueia | B tentou às `...314.94`, só conseguiu às `...317.94` (mesmo instante do `COMMIT` de A) |
| 3 — libera após `COMMIT` | 0 locks imediatamente depois |
| 4 — libera após `ROLLBACK` | 0 locks imediatamente depois |
| 5 — exceção | Transação aborta (titularidade), `ROLLBACK` necessário, 0 locks depois — testado capturada e não capturada |
| 6 — chaves diferentes | B concluiu em 0,098s sem esperar A |
| 7 — mesmo evento concorrente | B bloqueou ~2s; resultado final: 1 única linha, status mais novo venceu, `has_paid_access = true` |
| 8 — eventos diferentes, mesmo usuário | B bloqueou ~2s; ambas as compras persistidas; `has_paid_access` corretamente `true` |
| 9 — sem duplicação | Confirmado no cenário 7: exatamente 1 linha para o evento repetido |
| 10 — titularidade/transição | Roteiro original (`verify-apply-purchase-event.sql`), 1-9/O1-O6, todos confirmados contra a função real |

**Comparação com/sem lock, preservada integralmente:**

| | Sem lock | Com lock (real) |
|---|---|---|
| `evt-cmp-b-paid` | persistido, `paid` | persistido, `paid` |
| `evt-cmp-a-pending` | persistido, `pending` | persistido, `pending` |
| **`has_paid_access` final** | **`false`** ❌ (corrupção real) | **`true`** ✅ |

## 7. O que esta reconciliação NÃO afirma

Não transforma o teste local em comprovação da versão atualmente implantada — ver seção 3. Confirma apenas: (a) exatamente qual é a única diferença funcional entre o arquivo local rastreado e a função testada; (b) que a função testada corresponde a um snapshot já obtido, não a uma leitura corrente; (c) que, nessa cópia específica, o lock previne uma corrupção real e reproduzível.
