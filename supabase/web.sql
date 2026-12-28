-- Página web de descarga como opcional del pedido: $20.000 ARS o US$ 13.
-- Pegar en Supabase > SQL Editor y ejecutar, después de esquema.sql y pagos.sql. Se puede repetir.
-- Si volvés a ejecutar pagos.sql, ejecutá este después para no perder el precio de la página.

alter table public.orders add column if not exists web boolean not null default false;

create or replace function public.precio_en_pesos() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.total_ars := new.launchers * 15000 + (new.instances - new.free_instances) * 5000 + case when new.web then 20000 else 0 end;
    return new;
end $$;
revoke all on function public.precio_en_pesos() from public, anon, authenticated;

drop function if exists public.crear_pedido(int, int);
create or replace function public.crear_pedido(p_launchers int, p_instances int, p_web boolean default false) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
    uid     uuid := auth.uid();
    primera boolean;
    tiene   boolean;
    gratis  int := 0;
    total_i int;
    con_web boolean := coalesce(p_web, false);
    pedido  public.orders;
begin
    if uid is null then raise exception 'Tenés que iniciar sesión.'; end if;
    if p_launchers is null or p_instances is null
       or p_launchers not between 0 and 10 or p_instances not between 0 and 30 then
        raise exception 'Cantidad no válida.';
    end if;

    perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));

    primera := not exists (select 1 from public.orders where user_id = uid and status = 'pagado');
    tiene := exists (select 1 from public.orders where user_id = uid and status = 'pagado' and launchers > 0);
    if p_launchers = 0 and not tiene then raise exception 'Primero necesitás comprar un launcher.'; end if;
    if primera and p_launchers >= 1 then gratis := 1; end if;
    total_i := greatest(p_instances, gratis);
    if p_launchers = 0 and total_i = 0 and not con_web then raise exception 'El pedido está vacío.'; end if;

    update public.orders set status = 'cancelado' where user_id = uid and status = 'pendiente';
    insert into public.orders (user_id, launchers, instances, free_instances, total_usd, web)
    values (uid, p_launchers, total_i, gratis, p_launchers * 10 + (total_i - gratis) * 5 + case when con_web then 13 else 0 end, con_web)
    returning * into pedido;
    return pedido;
end $$;
revoke all on function public.crear_pedido(int, int, boolean) from public, anon;
grant execute on function public.crear_pedido(int, int, boolean) to authenticated;
