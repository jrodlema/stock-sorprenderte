-- =====================================================================
--  Stock Sorprenderte · esquema para Supabase
--  Pégalo completo en SQL Editor › New query y presiona Run una vez.
--  Se puede volver a ejecutar sin perder datos.
--  Al final agrega tu correo a la tabla "equipo" (último bloque).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Quién puede usar la app
--    Solo los correos de esta tabla ven y cambian datos, aunque alguien
--    logre crearse una cuenta en tu proyecto.
-- ---------------------------------------------------------------------
create table if not exists public.equipo (
  email text primary key check (email = lower(email))
);
alter table public.equipo enable row level security;   -- sin políticas: la app no puede leerla ni cambiarla
revoke all on table public.equipo from anon, authenticated;

create or replace function public.es_equipo()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.equipo
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.es_equipo() from public, anon;
grant execute on function public.es_equipo() to authenticated;

-- Revisa que una lista de prendas venga bien armada:
-- [{ "p": id del producto, "c": código, "n": nombre, "s": talla, "q": cantidad, "v": precio }]
create or replace function public.items_validos(x jsonb)
returns boolean
language sql immutable
as $$
  select jsonb_typeof(x) = 'array'
     and jsonb_array_length(x) between 1 and 100
     and not exists (
       select 1 from jsonb_array_elements(x) e
       where jsonb_typeof(e) <> 'object'
          or coalesce(e ->> 'p', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          or coalesce(e ->> 's', '') = ''
          or coalesce(e ->> 'q', '') !~ '^[1-9][0-9]{0,3}$'
          or coalesce(e ->> 'v', '') !~ '^[0-9]{1,9}$'
     );
$$;

-- ---------------------------------------------------------------------
-- 2. Tablas
-- ---------------------------------------------------------------------
create table if not exists public.productos (
  id        uuid primary key default gen_random_uuid(),
  codigo    text not null check (length(codigo) between 1 and 40),
  nombre    text not null default '' check (length(nombre) <= 120),
  precio    integer not null default 0 check (precio between 0 and 100000000),
  categoria text not null default 'ropa' check (categoria in ('ropa', 'calzado')),
  kit       text not null default '',
  tallas    text[] not null default '{}',
  foto      text,
  activo    boolean not null default true,
  creado    timestamptz not null default now()
);
-- Un código no se repite entre los productos activos (J9209 y j9209 cuentan como el mismo)
create unique index if not exists productos_codigo_activo
  on public.productos (upper(codigo)) where activo;

-- Cada ingreso o corrección de stock queda como un movimiento (+ o −)
create table if not exists public.ajustes (
  id          uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.productos (id),
  talla       text not null check (length(talla) between 1 and 12),
  delta       integer not null check (delta between -100000 and 100000),
  creado      timestamptz not null default now(),
  autor       uuid default auth.uid()
);
create index if not exists ajustes_producto on public.ajustes (producto_id);

create table if not exists public.pedidos (
  id      uuid primary key default gen_random_uuid(),
  cliente text not null default '' check (length(cliente) <= 120),
  fecha   date,
  hora    text not null default '' check (length(hora) <= 10),
  lugar   text not null default '' check (length(lugar) <= 200),
  nota    text not null default '' check (length(nota) <= 1000),
  pagado  boolean not null default false,
  items   jsonb not null check (public.items_validos(items)),
  total   integer not null default 0 check (total between 0 and 100000000),
  estado  text not null default 'pendiente' check (estado in ('pendiente', 'entregado', 'cancelado')),
  creado  timestamptz not null default now(),
  autor   uuid default auth.uid()
);
create index if not exists pedidos_estado on public.pedidos (estado);

create table if not exists public.ventas (
  id        uuid primary key default gen_random_uuid(),
  momento   timestamptz not null default now(),
  fecha     date not null,                                  -- día local (Chile) de la venta
  items     jsonb not null check (public.items_validos(items)),
  total     integer not null check (total between 0 and 100000000),
  pago      text not null check (pago in ('Efectivo', 'Transferencia', 'Tarjeta')),
  pedido_id uuid references public.pedidos (id),
  cliente   text not null default '' check (length(cliente) <= 120),
  anulada   boolean not null default false,
  autor     uuid default auth.uid()
);
create index if not exists ventas_fecha on public.ventas (fecha);

-- ---------------------------------------------------------------------
-- 3. Stock disponible = ingresos y ajustes − ventas no anuladas
--    (los pedidos pendientes los aparta la app al mostrarlos)
-- ---------------------------------------------------------------------
create or replace view public.stock
with (security_invoker = on) as
select producto_id, talla, sum(cantidad)::integer as cantidad
from (
  select producto_id, talla, delta as cantidad
  from public.ajustes
  union all
  select (e ->> 'p')::uuid, e ->> 's', -((e ->> 'q')::integer)
  from public.ventas v
  cross join lateral jsonb_array_elements(v.items) e
  where not v.anulada
) movimientos
group by producto_id, talla;

-- ---------------------------------------------------------------------
-- 4. Entregar o anular un pedido mueve su estado solo
-- ---------------------------------------------------------------------
create or replace function public.ventas_mueven_pedido()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.pedido_id is not null then
    if tg_op = 'INSERT' and not new.anulada then
      update public.pedidos set estado = 'entregado' where id = new.pedido_id;
    elsif tg_op = 'UPDATE' and new.anulada and not old.anulada then
      update public.pedidos set estado = 'pendiente' where id = new.pedido_id;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists ventas_mueven_pedido on public.ventas;
create trigger ventas_mueven_pedido
  after insert or update of anulada on public.ventas
  for each row execute function public.ventas_mueven_pedido();

-- Una venta anulada no se puede "desanular" ni cambiar sus prendas
create or replace function public.ventas_protegidas()
returns trigger
language plpgsql
as $$
begin
  if old.anulada and not new.anulada then
    raise exception 'Una venta anulada no se puede reactivar';
  end if;
  if new.items is distinct from old.items or new.pedido_id is distinct from old.pedido_id then
    raise exception 'Las prendas de una venta no se cambian: anúlala y registra otra';
  end if;
  return new;
end;
$$;

drop trigger if exists ventas_protegidas on public.ventas;
create trigger ventas_protegidas
  before update on public.ventas
  for each row execute function public.ventas_protegidas();

-- ---------------------------------------------------------------------
-- 5. Permisos (RLS): solo el equipo lee, agrega y edita. Nadie borra.
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['productos', 'ajustes', 'pedidos', 'ventas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon', t);
    execute format('revoke delete, truncate, references, trigger on table public.%I from authenticated', t);
    execute format('grant select, insert, update on table public.%I to authenticated', t);

    execute format('drop policy if exists "equipo lee" on public.%I', t);
    execute format('drop policy if exists "equipo agrega" on public.%I', t);
    execute format('drop policy if exists "equipo edita" on public.%I', t);
    execute format('create policy "equipo lee" on public.%I for select to authenticated using (public.es_equipo())', t);
    execute format('create policy "equipo agrega" on public.%I for insert to authenticated with check (public.es_equipo())', t);
    execute format('create policy "equipo edita" on public.%I for update to authenticated using (public.es_equipo()) with check (public.es_equipo())', t);
  end loop;
end $$;

-- Los ajustes no se editan: para corregir se agrega otro movimiento
revoke update on table public.ajustes from authenticated;
drop policy if exists "equipo edita" on public.ajustes;

revoke all on table public.stock from anon;
grant select on table public.stock to authenticated;

-- ---------------------------------------------------------------------
-- 6. Fotos de los productos (bucket "fotos")
--    Se ven con su enlace (son las mismas fotos de Instagram),
--    pero solo el equipo puede subir, reemplazar o borrar.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "fotos: equipo ve" on storage.objects;
drop policy if exists "fotos: equipo sube" on storage.objects;
drop policy if exists "fotos: equipo borra" on storage.objects;
create policy "fotos: equipo ve" on storage.objects
  for select to authenticated using (bucket_id = 'fotos' and public.es_equipo());
create policy "fotos: equipo sube" on storage.objects
  for insert to authenticated with check (bucket_id = 'fotos' and public.es_equipo());
create policy "fotos: equipo borra" on storage.objects
  for delete to authenticated using (bucket_id = 'fotos' and public.es_equipo());

-- ---------------------------------------------------------------------
-- 7. Cambios en vivo entre teléfonos (Realtime)
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['productos', 'ajustes', 'pedidos', 'ventas'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 8. TU CORREO: cámbialo por el de tu cuenta y ejecuta esta línea.
--    Repite la línea con el correo de cada persona que venda contigo.
-- ---------------------------------------------------------------------
-- insert into public.equipo (email) values (lower('tu.correo@ejemplo.com')) on conflict do nothing;
