-- Aviso en Discord cuando un cliente escribe en el chat.
-- Usa el mismo webhook que el aviso de diseños (tabla ajustes_privados). Ejecutar después de chat.sql y panel.sql.
-- No manda el texto del mensaje: solo quién escribió y el enlace para verlo.

create table if not exists public.avisos_chat (cliente uuid primary key, enviado timestamptz not null default now());
alter table public.avisos_chat enable row level security;
revoke all on public.avisos_chat from anon, authenticated;

create or replace function public.avisar_chat() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
    url     text := (select valor from public.ajustes_privados where clave = 'discord_webhook');
    dueno   text := (select valor from public.ajustes_privados where clave = 'discord_usuario');
    quien   text := (select display_name from public.profiles where id = new.cliente);
    ultimo  timestamptz := (select enviado from public.avisos_chat where cliente = new.cliente);
begin
    if new.de_dueno or url is null then return new; end if;
    -- Un aviso cada 10 minutos por persona, salvo que ya le hayas contestado desde el último.
    if ultimo > now() - interval '10 minutes'
       and not exists (select 1 from public.mensajes where cliente = new.cliente and de_dueno and creado > ultimo) then
        return new;
    end if;
    insert into public.avisos_chat (cliente) values (new.cliente) on conflict (cliente) do update set enviado = now();
    perform net.http_post(
        url := url,
        -- Solo se puede mencionar al dueño: el nombre de la persona no etiqueta a nadie.
        body := jsonb_build_object(
            'content', coalesce('<@' || dueno || '> ', '') || 'Te escribieron en el chat de la página' || chr(10)
                || 'Cliente: ' || left(coalesce(quien, 'sin nombre'), 40) || chr(10)
                || 'Responder: https://web74.vercel.app/cuenta.html',
            'allowed_mentions', jsonb_build_object('parse', '[]'::jsonb,
                'users', case when dueno is null then '[]'::jsonb else jsonb_build_array(dueno) end)));
    return new;
exception when others then
    -- El aviso nunca impide guardar el mensaje.
    return new;
end $$;
revoke all on function public.avisar_chat() from public, anon, authenticated;

drop trigger if exists al_escribir_mensaje on public.mensajes;
create trigger al_escribir_mensaje after insert on public.mensajes
    for each row execute function public.avisar_chat();
