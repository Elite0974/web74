-- Panel del dueño: borrar diseños y avisar en Discord cuando llega uno.
-- Pegar completo en Supabase > SQL Editor y ejecutar, después de disenador.sql. Se puede repetir.

-- 1) Borrar un diseño (solo el dueño).
create or replace function public.borrar_diseno(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
    if not exists (select 1 from public.duenos where user_id = auth.uid()) then raise exception 'No autorizado.'; end if;
    delete from public.disenos where user_id = p_user;
end $$;
revoke all on function public.borrar_diseno(uuid) from public, anon;
grant execute on function public.borrar_diseno(uuid) to authenticated;

-- Y sus archivos.
drop policy if exists diseno_borrar on storage.objects;
create policy diseno_borrar on storage.objects for delete to authenticated
    using (bucket_id = 'disenos' and exists (select 1 from public.duenos where user_id = auth.uid()));

-- 2) Aviso en Discord.
create extension if not exists pg_net;

-- Datos privados: con la seguridad por filas y sin permisos, desde la web nadie los puede leer.
create table if not exists public.ajustes_privados (clave text primary key, valor text not null);
alter table public.ajustes_privados enable row level security;
revoke all on public.ajustes_privados from anon, authenticated;

create table if not exists public.avisos_diseno (user_id uuid primary key, enviado timestamptz not null default now());
alter table public.avisos_diseno enable row level security;
revoke all on public.avisos_diseno from anon, authenticated;

create or replace function public.avisar_diseno() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
    url     text := (select valor from public.ajustes_privados where clave = 'discord_webhook');
    dueno   text := (select valor from public.ajustes_privados where clave = 'discord_usuario');
    cliente text := (select display_name from public.profiles where id = new.user_id);
    reciente boolean;
    mensaje text;
begin
    if url is null then return new; end if;
    -- Como mucho un aviso cada 10 minutos por persona.
    select exists (select 1 from public.avisos_diseno where user_id = new.user_id and enviado > now() - interval '10 minutes') into reciente;
    if reciente then return new; end if;
    insert into public.avisos_diseno (user_id) values (new.user_id) on conflict (user_id) do update set enviado = now();
    mensaje := coalesce('<@' || dueno || '> ', '') || 'Llegó un diseño de launcher' || chr(10)
        || 'Nombre del launcher: ' || left(new.nombre, 40) || chr(10)
        || 'Cliente: ' || left(coalesce(cliente, 'sin nombre'), 40) || chr(10)
        || 'Discord: ' || coalesce(nullif(left(new.datos ->> 'discord', 40), ''), 'no lo dejó') || chr(10)
        || 'Verlo: https://web74.vercel.app/disenar.html?ver=' || new.user_id;
    perform net.http_post(
        url := url,
        -- Solo se puede mencionar al dueño: lo que escriba la gente no etiqueta a nadie.
        body := jsonb_build_object('content', mensaje, 'allowed_mentions', jsonb_build_object('parse', '[]'::jsonb,
            'users', case when dueno is null then '[]'::jsonb else jsonb_build_array(dueno) end)));
    return new;
exception when others then
    -- El aviso nunca impide guardar el diseño.
    return new;
end $$;
revoke all on function public.avisar_diseno() from public, anon, authenticated;

drop trigger if exists al_enviar_diseno on public.disenos;
create trigger al_enviar_diseno after insert or update of actualizado on public.disenos
    for each row execute function public.avisar_diseno();
