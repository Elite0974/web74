-- Diseñador completo: pantallas, posiciones, imágenes y video.
-- Pegar completo en Supabase > SQL Editor, después de extras.sql. Se puede ejecutar más de una vez.

alter table public.disenos add column if not exists datos jsonb not null default '{}'
    check (octet_length(datos::text) <= 12000);

create or replace function public.es_dueno() returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.duenos where user_id = auth.uid());
$$;
revoke all on function public.es_dueno() from public, anon;
grant execute on function public.es_dueno() to authenticated;

drop function if exists public.guardar_diseno(text, text, text, text, text, text, text);
create or replace function public.guardar_diseno(p_nombre text, p_color text, p_fondo text, p_texto text, p_botones text, p_menu text, p_comentario text, p_datos jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
    if auth.uid() is null then raise exception 'Tenés que iniciar sesión.'; end if;
    insert into public.disenos (user_id, nombre, color, fondo, texto, botones, menu, comentario, datos)
    values (auth.uid(), btrim(p_nombre), p_color, p_fondo, p_texto, p_botones, p_menu, btrim(coalesce(p_comentario, '')), coalesce(p_datos, '{}'))
    on conflict (user_id) do update set nombre = excluded.nombre, color = excluded.color, fondo = excluded.fondo,
        texto = excluded.texto, botones = excluded.botones, menu = excluded.menu,
        comentario = excluded.comentario, datos = excluded.datos, actualizado = now();
end $$;
revoke all on function public.guardar_diseno(text, text, text, text, text, text, text, jsonb) from public, anon;
grant execute on function public.guardar_diseno(text, text, text, text, text, text, text, jsonb) to authenticated;

-- Archivos de cada diseño: carpeta privada, 4 nombres fijos por cuenta y 20 MB por archivo como máximo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('disenos', 'disenos', false, 20971520, array['image/webp', 'image/png', 'video/mp4', 'video/webm', 'audio/wav'])
on conflict (id) do update set allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists diseno_ver on storage.objects;
drop policy if exists diseno_subir on storage.objects;
drop policy if exists diseno_cambiar on storage.objects;
create policy diseno_ver on storage.objects for select to authenticated
    using (bucket_id = 'disenos' and (split_part(name, '/', 1) = auth.uid()::text or public.es_dueno()));
create policy diseno_subir on storage.objects for insert to authenticated
    with check (bucket_id = 'disenos' and name in (auth.uid()::text || '/fondo', auth.uid()::text || '/boton', auth.uid()::text || '/logo', auth.uid()::text || '/video', auth.uid()::text || '/sonido', auth.uid()::text || '/sonidojugar'));
create policy diseno_cambiar on storage.objects for update to authenticated
    using (bucket_id = 'disenos' and split_part(name, '/', 1) = auth.uid()::text)
    with check (bucket_id = 'disenos' and name in (auth.uid()::text || '/fondo', auth.uid()::text || '/boton', auth.uid()::text || '/logo', auth.uid()::text || '/video', auth.uid()::text || '/sonido', auth.uid()::text || '/sonidojugar'));

create or replace function public.panel_dueno() returns json
language plpgsql security definer set search_path = '' as $$
declare hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
begin
    if not public.es_dueno() then return null; end if;
    return json_build_object(
        'hoy',    (select coalesce(sum(total), 0) from public.visitas where dia = hoy),
        'semana', (select coalesce(sum(total), 0) from public.visitas where dia > hoy - 7),
        'total',  (select coalesce(sum(total), 0) from public.visitas),
        'disenos', (select coalesce(json_agg(x), '[]'::json) from (
            select d.user_id, d.nombre, d.color, d.fondo, d.texto, d.botones, d.menu, d.comentario, d.datos, p.display_name as cliente, u.email as correo
            from public.disenos d
            join public.profiles p on p.id = d.user_id
            join auth.users u on u.id = d.user_id
            order by d.actualizado desc limit 50) x));
end $$;
