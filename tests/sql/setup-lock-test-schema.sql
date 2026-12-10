-- Schema mínimo descartável para validar pg_advisory_xact_lock, isolado em
-- container Docker local (postgres:17, sem porta publicada, sem conexão
-- remota). NUNCA aplicar isto a nenhum banco real — nomes de tabela iguais
-- aos de produção de propósito, só para a função real rodar sem alteração.

create role service_role;

create table public.profiles (
  id uuid primary key,
  has_paid_access boolean not null default false
);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  provider text not null,
  provider_event_id text not null,
  provider_event_at timestamptz not null,
  status text not null check (status in ('pending','paid','refused','refunded','disputed')),
  amount_cents int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);

-- Dois usuários de teste (necessário para cenários de titularidade e para
-- confirmar que chaves diferentes nunca bloqueiam uma à outra).
insert into public.profiles (id, has_paid_access) values
  ('11111111-1111-1111-1111-111111111111', false),
  ('22222222-2222-2222-2222-222222222222', false);
