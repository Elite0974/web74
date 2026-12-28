-- Permite que cada cuenta cancele su propio pedido pendiente.
-- Pegar en Supabase > SQL Editor y ejecutar. Se puede ejecutar más de una vez.

create or replace function public.cancelar_pedido(p_pedido bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
    update public.orders set status = 'cancelado'
    where id = p_pedido and user_id = auth.uid() and status = 'pendiente';
    if not found then raise exception 'Ese pedido ya no se puede cancelar.'; end if;
end $$;
revoke all on function public.cancelar_pedido(bigint) from public, anon;
grant execute on function public.cancelar_pedido(bigint) to authenticated;
