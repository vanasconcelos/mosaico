-- Cópia local da função REAL de produção, EXATAMENTE como capturada via
-- `pg_get_functiondef` contra o projeto Supabase real (irfmkiikyquqjmasmzaj)
-- numa fase anterior desta mesma sessão de trabalho (não é uma conexão
-- nova feita agora — nenhuma conexão remota foi aberta para preparar este
-- arquivo). Essa é a única fonte confiável disponível localmente: o
-- arquivo supabase/migrations_archive/0004_atomic_purchase_access.sql NÃO
-- tem o pg_advisory_xact_lock abaixo (divergência já registrada em
-- docs/canva-licenciamento-migracao-schema.md e em turnos anteriores desta
-- sessão) — por isso este arquivo, não aquele, é usado aqui.
--
-- LIMITAÇÃO REGISTRADA: não há garantia de que a função em produção não
-- mudou novamente desde a captura. Este teste valida o comportamento desta
-- cópia específica, não uma leitura em tempo real do banco de produção.

create or replace function public.purchase_status_precedence(p_status text)
returns int
language sql
immutable
set search_path = public
as $$
  select case p_status
    when 'disputed' then 1
    when 'refunded' then 2
    when 'refused' then 3
    when 'pending' then 4
    when 'paid' then 5
    else 99
  end;
$$;

create or replace function public.purchase_conflict_guard(
  p_existing_user_id uuid,
  p_new_user_id uuid,
  p_existing_at timestamptz,
  p_new_at timestamptz,
  p_existing_status text,
  p_new_status text
)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
begin
  if p_existing_user_id <> p_new_user_id then
    raise exception
      'apply_purchase_event: divergencia de titularidade para compra ja registrada — chamada abortada, nenhuma alteracao aplicada';
  end if;

  return p_new_at > p_existing_at
    or (
      p_new_at = p_existing_at
      and public.purchase_status_precedence(p_new_status)
          <= public.purchase_status_precedence(p_existing_status)
    );
end;
$$;

create or replace function public.apply_purchase_event(p_user_id uuid, p_provider text, p_provider_event_id text, p_provider_event_at timestamp with time zone, p_status text, p_amount_cents integer)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_has_access boolean;
begin
  perform pg_advisory_xact_lock(
    ('x' || substr(replace(p_user_id::text, '-', ''), 1, 8))::bit(32)::int,
    ('x' || substr(replace(p_user_id::text, '-', ''), 25, 8))::bit(32)::int
  );

  insert into public.purchases (
    user_id, provider, provider_event_id, provider_event_at, status, amount_cents
  )
  values (
    p_user_id, p_provider, p_provider_event_id, p_provider_event_at, p_status, p_amount_cents
  )
  on conflict (provider, provider_event_id) do update
    set user_id = excluded.user_id,
        status = excluded.status,
        amount_cents = excluded.amount_cents,
        provider_event_at = excluded.provider_event_at,
        updated_at = now()
    where public.purchase_conflict_guard(
      purchases.user_id, excluded.user_id,
      purchases.provider_event_at, excluded.provider_event_at,
      purchases.status, excluded.status
    );

  select exists (
    select 1 from public.purchases
    where user_id = p_user_id and status = 'paid'
  ) into v_has_access;

  update public.profiles set has_paid_access = v_has_access where id = p_user_id;

  return v_has_access;
end;
$function$;

revoke execute on function public.apply_purchase_event(uuid, text, text, timestamptz, text, int) from public;
grant execute on function public.apply_purchase_event(uuid, text, text, timestamptz, text, int) to service_role;
revoke execute on function public.purchase_status_precedence(text) from public;
grant execute on function public.purchase_status_precedence(text) to service_role;
revoke execute on function public.purchase_conflict_guard(uuid, uuid, timestamptz, timestamptz, text, text) from public;
grant execute on function public.purchase_conflict_guard(uuid, uuid, timestamptz, timestamptz, text, text) to service_role;
