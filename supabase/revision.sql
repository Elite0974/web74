-- Solo lee: muestra si la base quedó bien configurada. Todas las filas deberían decir OK.
with r(chequeo, ok) as (
    select 'Seguridad por filas en ' || c.relname, c.relrowsecurity
    from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
    union all select 'Un visitante no puede leer ' || c.relname, not has_table_privilege('anon', c.oid, 'select')
    from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
    union all select 'Un cliente no puede cambiar pedidos', not has_table_privilege('authenticated', 'public.orders', 'update')
    union all select 'La función de pagos puede leer pedidos', has_table_privilege('service_role', 'public.orders', 'select')
    union all select 'La función de pagos puede marcar pagados', has_column_privilege('service_role', 'public.orders', 'status', 'update')
    union all select 'Precio en pesos activo', exists (select 1 from pg_trigger where tgname = 'al_crear_pedido')
    union all select 'Perfil automático al registrarse', exists (select 1 from pg_trigger where tgname = 'al_registrarse')
    union all select 'Carpeta de fotos creada', exists (select 1 from storage.buckets where id = 'avatars')
    union all select 'Carpeta de diseños creada', exists (select 1 from storage.buckets where id = 'disenos')
    union all select 'El panel permite abrir diseños', exists (select 1 from pg_proc where proname = 'panel_dueno' and prosrc like '%d.user_id, d.nombre%')
    union all select 'Se pueden subir sonidos', exists (select 1 from storage.buckets where id = 'disenos' and 'audio/wav' = any(allowed_mime_types))
    union all select 'Galería de la portada', to_regprocedure('public.galeria()') is not null
    union all select 'Página web como opcional', to_regprocedure('public.crear_pedido(int,int,boolean)') is not null
    union all select 'Diseñador y visitas instalados', to_regprocedure('public.panel_dueno()') is not null
    union all select 'Hay un dueño cargado', coalesce((xpath('/row/n/text()', query_to_xml(
        case when to_regclass('public.duenos') is null then 'select 0 as n' else 'select count(*) as n from public.duenos' end, true, true, '')))[1]::text::int, 0) > 0
)
select chequeo, case when ok then 'OK' else 'REVISAR' end as estado from r order by ok, chequeo;
