-- Chat entre cada cliente y el dueño de la página.
-- A un cliente se le habilita cuando envía un diseño (o cuando el dueño le escribe primero).
-- Pegar completo en Supabase > SQL Editor, después de disenador.sql. Se puede ejecutar más de una vez.

create table if not exists public.mensajes (
    id       bigint generated always as identity primary key,
    cliente  uuid not null references auth.users on delete cascade,
    de_dueno boolean not null,
    texto    text not null check (char_length(texto) between 1 and 500),
    creado   timestamptz not null default now()
);
create index if not exists mensajes_por_cliente on public.mensajes (cliente, id);
alter table public.mensajes enable row level security;
revoke all on public.mensajes from anon, authenticated;

-- ¿Esta cuenta tiene chat?
create or replace function public.mi_chat() returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.disenos where user_id = auth.uid())
        or exists (select 1 from public.mensajes where cliente = auth.uid() and de_dueno);
$$;
revoke all on function public.mi_chat() from public, anon;
grant execute on function public.mi_chat() to authenticated;

-- Sin p_cliente, cada cuenta habla en su propia conversación. Solo el dueño puede indicar otra.
create or replace function public.enviar_mensaje(p_texto text, p_cliente uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
    uid    uuid := auth.uid();
    hilo   uuid := coalesce(p_cliente, auth.uid());
    dueno  boolean := public.es_dueno();
begin
    if uid is null then raise exception 'Tenés que iniciar sesión.'; end if;
    if hilo <> uid and not dueno then raise exception 'No podés escribir en esa conversación.'; end if;
    if not dueno and not public.mi_chat() then raise exception 'El chat se habilita cuando enviás tu diseño.'; end if;
    if char_length(btrim(coalesce(p_texto, ''))) not between 1 and 500 then raise exception 'El mensaje debe tener de 1 a 500 letras.'; end if;
    if not dueno and (select count(*) from public.mensajes where cliente = uid and not de_dueno and creado > now() - interval '10 minutes') >= 20 then
        raise exception 'Mandaste muchos mensajes seguidos. Esperá unos minutos.';
    end if;
    insert into public.mensajes (cliente, de_dueno, texto) values (hilo, hilo <> uid, btrim(p_texto));
end $$;
revoke all on function public.enviar_mensaje(text, uuid) from public, anon;
grant execute on function public.enviar_mensaje(text, uuid) to authenticated;

create or replace function public.leer_mensajes(p_cliente uuid default null) returns json
language plpgsql security definer set search_path = '' as $$
declare hilo uuid := coalesce(p_cliente, auth.uid());
begin
    if auth.uid() is null or (hilo <> auth.uid() and not public.es_dueno()) then raise exception 'No podés ver esa conversación.'; end if;
    return (select coalesce(json_agg(x order by x.id), '[]'::json) from (
        select id, de_dueno, texto, creado from public.mensajes where cliente = hilo order by id desc limit 100) x);
end $$;
revoke all on function public.leer_mensajes(uuid) from public, anon;
grant execute on function public.leer_mensajes(uuid) to authenticated;

-- Lista de conversaciones: solo para el dueño.
create or replace function public.conversaciones() returns json
language plpgsql security definer set search_path = '' as $$
begin
    if not public.es_dueno() then return null; end if;
    return (select coalesce(json_agg(x order by x.id desc), '[]'::json) from (
        select distinct on (m.cliente) m.cliente, m.id, m.texto, m.de_dueno, p.display_name as nombre
        from public.mensajes m join public.profiles p on p.id = m.cliente
        order by m.cliente, m.id desc) x);
end $$;
revoke all on function public.conversaciones() from public, anon;
grant execute on function public.conversaciones() to authenticated;

-- Borrar una conversación entera: solo el dueño.
create or replace function public.borrar_chat(p_cliente uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
    if not public.es_dueno() then raise exception 'No autorizado.'; end if;
    delete from public.mensajes where cliente = p_cliente;
end $$;
revoke all on function public.borrar_chat(uuid) from public, anon;
grant execute on function public.borrar_chat(uuid) to authenticated;
