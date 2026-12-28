-- OPCIONAL: borra el chat de la base. La página ya no lo usa.
-- ATENCIÓN: elimina para siempre todos los mensajes guardados.
drop function if exists public.enviar_mensaje(text, uuid);
drop function if exists public.leer_mensajes(uuid);
drop function if exists public.conversaciones();
drop table if exists public.mensajes;
