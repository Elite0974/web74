-- Launcher 74: base de datos, reglas de acceso y precios.
-- Pegar completo en Supabase > SQL Editor y ejecutar una sola vez.
-- Este archivo no contiene ningún secreto.

-- ---------- Tablas ----------

create table public.profiles (
    id            uuid primary key references auth.users on delete cascade,
    display_name  text not null default 'Cliente'
                  check (display_name ~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]{2,24}$'),
    has_avatar    boolean not null default false,
    created_at    timestamptz not null default now()
);

create table public.orders (
    id              bigint generated always as identity primary key,
    user_id         uuid not null references auth.users on delete cascade,
    launchers       int  not null check (launchers between 0 and 10),
    instances       int  not null check (instances between 0 and 30),
    free_instances  int  not null check (free_instances in (0, 1)),
    total_usd       int  not null check (total_usd > 0),
    status          text not null default 'pendiente' check (status in ('pendiente', 'pagado', 'cancelado')),
    created_at      timestamptz not null default now()
);
-- El regalo de la primera compra se puede cobrar una sola vez por cuenta.
create unique index orders_un_solo_regalo on public.orders (user_id) where free_instances = 1 and status = 'pagado';
-- Un solo pedido pendiente por cuenta.
create unique index orders_un_pendiente on public.orders (user_id) where status = 'pendiente';

-- Lo que ya se entregó a cada cliente. Lo cargás vos desde el panel de Supabase.
create table public.launchers (
    id         bigint generated always as identity primary key,
    user_id    uuid not null references auth.users on delete cascade,
    name       text not null,
    created_at timestamptz not null default now()
);
create table public.instances (
    id          bigint generated always as identity primary key,
    launcher_id bigint not null references public.launchers on delete cascade,
    name        text not null,
    version     text not null default '1.20.1'
);

-- ---------- Permisos ----------
-- Se quita todo y se devuelve solo lo necesario.

alter table public.profiles  enable row level security;
alter table public.orders    enable row level security;
alter table public.launchers enable row level security;
alter table public.instances enable row level security;

revoke all on public.profiles, public.orders, public.launchers, public.instances from anon, authenticated;
grant select on public.profiles, public.orders, public.launchers, public.instances to authenticated;
grant update (display_name, has_avatar) on public.profiles to authenticated;

create policy ver_mi_perfil on public.profiles for select to authenticated using (id = auth.uid());
create policy editar_mi_perfil on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy ver_mis_pedidos on public.orders for select to authenticated using (user_id = auth.uid());
create policy ver_mis_launchers on public.launchers for select to authenticated using (user_id = auth.uid());
create policy ver_mis_instancias on public.instances for select to authenticated
    using (exists (select 1 from public.launchers l where l.id = launcher_id and l.user_id = auth.uid()));

-- ---------- Perfil automático al registrarse ----------
-- Solo se toma el nombre. Cualquier otro dato enviado en el registro (por ejemplo "role") se ignora.

create function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare nombre text := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
begin
    if nombre !~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]{2,24}$' then nombre := 'Cliente'; end if;
    insert into public.profiles (id, display_name) values (new.id, nombre);
    return new;
end $$;
revoke all on function public.crear_perfil() from public, anon, authenticated;

create trigger al_registrarse after insert on auth.users for each row execute function public.crear_perfil();

-- ---------- Pedidos ----------
-- El navegador solo manda cantidades: el precio y el regalo se calculan acá.

create function public.crear_pedido(p_launchers int, p_instances int) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
    uid     uuid := auth.uid();
    primera boolean;
    gratis  int := 0;
    total_i int;
    pedido  public.orders;
begin
    if uid is null then raise exception 'Tenés que iniciar sesión.'; end if;
    if p_launchers is null or p_instances is null
       or p_launchers not between 0 and 10 or p_instances not between 0 and 30 then
        raise exception 'Cantidad no válida.';
    end if;

    -- Evita que dos pedidos simultáneos de la misma cuenta se pisen.
    perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));

    primera := not exists (select 1 from public.orders where user_id = uid and status = 'pagado');
    if p_launchers = 0 and not exists (select 1 from public.orders where user_id = uid and status = 'pagado' and launchers > 0) then
        raise exception 'Primero necesitás comprar un launcher.';
    end if;
    if primera and p_launchers >= 1 then gratis := 1; end if;
    total_i := greatest(p_instances, gratis);
    if p_launchers = 0 and total_i = 0 then raise exception 'El pedido está vacío.'; end if;

    update public.orders set status = 'cancelado' where user_id = uid and status = 'pendiente';
    insert into public.orders (user_id, launchers, instances, free_instances, total_usd)
    values (uid, p_launchers, total_i, gratis, p_launchers * 10 + (total_i - gratis) * 5)
    returning * into pedido;
    return pedido;
end $$;
revoke all on function public.crear_pedido(int, int) from public, anon;
grant execute on function public.crear_pedido(int, int) to authenticated;

-- ---------- Fotos de perfil ----------
-- Solo imágenes, hasta 200 KB, y cada cuenta puede escribir únicamente su propio archivo.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 204800, array['image/webp', 'image/png']);

create policy avatar_ver on storage.objects for select to authenticated
    using (bucket_id = 'avatars' and name = auth.uid()::text || '/avatar');
create policy avatar_subir on storage.objects for insert to authenticated
    with check (bucket_id = 'avatars' and name = auth.uid()::text || '/avatar');
create policy avatar_cambiar on storage.objects for update to authenticated
    using (bucket_id = 'avatars' and name = auth.uid()::text || '/avatar')
    with check (bucket_id = 'avatars' and name = auth.uid()::text || '/avatar');
