-- Precio en pesos de cada pedido. Ejecutar una vez en Supabase > SQL Editor, después de esquema.sql.
-- Para cambiar los precios: editá los números de la función y volvé a ejecutar solo ese bloque.

alter table public.orders add column if not exists total_ars int;

create or replace function public.precio_en_pesos() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.total_ars := new.launchers * 15000 + (new.instances - new.free_instances) * 5000;
    return new;
end $$;
revoke all on function public.precio_en_pesos() from public, anon, authenticated;

drop trigger if exists al_crear_pedido on public.orders;
create trigger al_crear_pedido before insert on public.orders for each row execute function public.precio_en_pesos();

update public.orders set total_ars = launchers * 15000 + (instances - free_instances) * 5000 where total_ars is null;

-- Permisos de las funciones de pago (usan la clave interna de Supabase, nunca la del navegador).
grant select on public.orders to service_role;
grant update (status) on public.orders to service_role;
