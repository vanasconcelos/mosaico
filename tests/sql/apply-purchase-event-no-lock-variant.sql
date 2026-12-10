-- Variante de COMPARAÇÃO, só para este experimento local: idêntica à
-- função real, MENOS o pg_advisory_xact_lock. Nome diferente
-- (apply_purchase_event_no_lock) para nunca substituir nem conflitar com
-- a função real já aplicada neste mesmo banco descartável. Nunca aplicar
-- isto a nenhum ambiente real.
create or replace function public.apply_purchase_event_no_lock(p_user_id uuid, p_provider text, p_provider_event_id text, p_provider_event_at timestamp with time zone, p_status text, p_amount_cents integer)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_has_access boolean;
begin
  -- SEM pg_advisory_xact_lock aqui — única diferença em relação à função real.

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

  -- Atraso artificial, só nesta variante de comparação, só para alargar a
  -- janela entre a leitura de v_has_access e a escrita em profiles a uma
  -- escala observável por orquestração via bash (a race real, sem isto,
  -- ocorreria numa janela de microssegundos — o atraso não cria a
  -- condição de corrida, só a torna observável de forma determinística).
  perform pg_sleep(2);

  update public.profiles set has_paid_access = v_has_access where id = p_user_id;

  return v_has_access;
end;
$function$;

grant execute on function public.apply_purchase_event_no_lock(uuid, text, text, timestamptz, text, int) to service_role;
