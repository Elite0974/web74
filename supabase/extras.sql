-- Diseñador de launchers, contador de visitas y panel del dueño.
-- Pegar completo en Supabase > SQL Editor, después de esquema.sql. Se puede ejecutar más de una vez.

-- ---------- Dueño de la página ----------
create table if not exists public.duenos (user_id uuid primary key references auth.users on delete cascade);
alter table public.duenos enable row level security;
revoke all on public.duenos from anon, authenticated;

-- ---------- Visitas ----------
-- Solo se guarda un número por día: ningún dato de quien entra.
create table if not exists public.visitas (dia date primary key, total int not null default 0);
alter table public.visitas enable row level security;
revoke all on public.visitas from anon, authenticated;

create or replace function public.contar_visita() returns void
language sql security definer set search_path = '' as $$
    insert into public.visitas as v (dia, total)
    values ((now() at time zone 'America/Argentina/Buenos_Aires')::date, 1)
    on conflict (dia) do update set total = v.total + 1;
$$;
revoke all on function public.contar_visita() from public;
grant execute on function public.contar_visita() to anon, authenticated;

-- ---------- Diseños ----------
create table if not exists public.disenos (
    user_id     uuid primary key references auth.users on delete cascade,
    nombre      text not null check (char_length(nombre) between 2 and 24),
    color       text not null check (color ~ '^#[0-9a-f]{6}$'),
    fondo       text not null check (fondo ~ '^#[0-9a-f]{6}$'),
    texto       text not null check (texto ~ '^#[0-9a-f]{6}$'),
    botones     text not null check (botones in ('redondeados', 'rectos', 'pildora')),
    menu        text not null check (menu in ('abajo', 'izquierda', 'centro')),
    comentario  text not null default '' check (char_length(comentario) <= 500),
    actualizado timestamptz not null default now()
);
alter table public.disenos enable row level security;
revoke all on public.disenos from anon, authenticated;

-- Cada cuenta guarda un solo diseño (el último).
create or replace function public.guardar_diseno(p_nombre text, p_color text, p_fondo text, p_texto text, p_botones text, p_menu text, p_comentario text)
returns void language plpgsql security definer set search_path = '' as $$
begin
    if auth.uid() is null then raise exception 'Tenés que iniciar sesión.'; end if;
    insert into public.disenos (user_id, nombre, color, fondo, texto, botones, menu, comentario)
    values (auth.uid(), btrim(p_nombre), p_color, p_fondo, p_texto, p_botones, p_menu, btrim(coalesce(p_comentario, '')))
    on conflict (user_id) do update set nombre = excluded.nombre, color = excluded.color, fondo = excluded.fondo,
        texto = excluded.texto, botones = excluded.botones, menu = excluded.menu,
        comentario = excluded.comentario, actualizado = now();
end $$;
revoke all on function public.guardar_diseno(text, text, text, text, text, text, text) from public, anon;
grant execute on function public.guardar_diseno(text, text, text, text, text, text, text) to authenticated;

-- ---------- Panel del dueño ----------
-- Devuelve null a cualquiera que no esté en la tabla duenos.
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
            select d.nombre, d.color, d.fondo, d.texto, d.botones, d.menu, d.comentario, p.display_name as cliente, u.email as correo
            from public.disenos d
            join public.profiles p on p.id = d.user_id
            join auth.users u on u.id = d.user_id
            order by d.actualizado desc limit 50) x));
end $$;
revoke all on function public.panel_dueno() from public, anon;
grant execute on function public.panel_dueno() to authenticated;
