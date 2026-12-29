-- Galería de la portada: diseños que su autor pidió mostrar y que el dueño aprobó.
-- Pegar en Supabase > SQL Editor y ejecutar, después de disenador.sql. Se puede repetir.
-- Si volvés a ejecutar disenador.sql, ejecutá este después.

alter table public.disenos add column if not exists publico boolean not null default false;
alter table public.disenos add column if not exists aprobado boolean not null default false;

-- Cualquier cambio en lo que se ve obliga a aprobarlo otra vez.
create or replace function public.revisar_de_nuevo() returns trigger
language plpgsql set search_path = '' as $$
begin
    if (new.nombre, new.color, new.fondo, new.texto, new.botones, new.datos) is distinct from (old.nombre, old.color, old.fondo, old.texto, old.botones, old.datos) then
        new.aprobado := false;
    end if;
    return new;
end $$;
revoke all on function public.revisar_de_nuevo() from public, anon, authenticated;
drop trigger if exists al_cambiar_diseno on public.disenos;
create trigger al_cambiar_diseno before update on public.disenos for each row execute function public.revisar_de_nuevo();

create or replace function public.publicar_diseno(p_publico boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
    if auth.uid() is null then raise exception 'Tenés que iniciar sesión.'; end if;
    update public.disenos set publico = coalesce(p_publico, false) where user_id = auth.uid();
end $$;
revoke all on function public.publicar_diseno(boolean) from public, anon;
grant execute on function public.publicar_diseno(boolean) to authenticated;

create or replace function public.aprobar_diseno(p_user uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
    if not exists (select 1 from public.duenos where user_id = auth.uid()) then raise exception 'No autorizado.'; end if;
    update public.disenos set aprobado = coalesce(p_ok, false) where user_id = p_user and publico;
end $$;
revoke all on function public.aprobar_diseno(uuid, boolean) from public, anon;
grant execute on function public.aprobar_diseno(uuid, boolean) to authenticated;

-- Lo único que ve un visitante: nombre y estilo. Nunca quién lo hizo, sus comentarios ni sus archivos.
create or replace function public.galeria() returns json
language sql stable security definer set search_path = '' as $$
    select coalesce(json_agg(x), '[]'::json) from (
        select nombre, color, fondo, texto, coalesce(datos ->> 'botones', botones) as botones,
               datos ->> 'textura' as textura, datos ->> 'letra' as letra, datos ->> 'color2' as color2
        from public.disenos where publico and aprobado order by actualizado desc limit 12) x;
$$;
revoke all on function public.galeria() from public;
grant execute on function public.galeria() to anon, authenticated;

create or replace function public.panel_dueno() returns json
language plpgsql security definer set search_path = '' as $$
declare hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
begin
    if not exists (select 1 from public.duenos where user_id = auth.uid()) then return null; end if;
    return json_build_object(
        'hoy',    (select coalesce(sum(total), 0) from public.visitas where dia = hoy),
        'semana', (select coalesce(sum(total), 0) from public.visitas where dia > hoy - 7),
        'total',  (select coalesce(sum(total), 0) from public.visitas),
        'disenos', (select coalesce(json_agg(x), '[]'::json) from (
            select d.user_id, d.nombre, d.color, d.fondo, d.texto, d.botones, d.menu, d.comentario, d.datos, d.publico, d.aprobado, p.display_name as cliente, u.email as correo
            from public.disenos d
            join public.profiles p on p.id = d.user_id
            join auth.users u on u.id = d.user_id
            order by d.actualizado desc limit 50) x));
end $$;
revoke all on function public.panel_dueno() from public, anon;
grant execute on function public.panel_dueno() to authenticated;
