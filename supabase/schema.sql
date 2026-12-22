-- Nuestro décimo — esquema de Supabase.
-- Tablas con prefijo nd_, independientes del resto del proyecto. Sin acceso
-- directo desde el cliente: RLS activado sin políticas y todo pasa por funciones
-- SECURITY DEFINER que comprueban quién llama.

-- ───────────────────────── Tablas ─────────────────────────

create table if not exists public.nd_sorteos (
  anio              int primary key,
  fecha_sorteo      date not null,
  fecha_caducidad   date not null,
  precio_decimo_cent int not null default 2000,
  estado            smallint not null default 0,   -- 0 sin empezar · 1 en curso · 2 terminado · 3 lista oficial · 4 verificado
  resumen           jsonb,                         -- {"n1":..,"n13":..} números de los premios mayores
  actualizado_at    timestamptz
);
-- Inicio de la venta de décimos: hasta que SELAE lo anuncie (hacia junio) es una estimación.
alter table public.nd_sorteos add column if not exists fecha_venta date;
alter table public.nd_sorteos add column if not exists venta_confirmada boolean not null default false;
comment on table public.nd_sorteos is 'Un Sorteo de Navidad por año. fecha_caducidad = 3 meses desde el día siguiente al sorteo (+1 si cae en domingo).';

create table if not exists public.nd_premios (
  anio            int not null references public.nd_sorteos on delete cascade,
  numero          int not null check (numero between 0 and 99999),
  importe_billete int not null check (importe_billete > 0),  -- euros por billete (10 décimos)
  primary key (anio, numero)
);
comment on table public.nd_premios is 'Lista de números premiados de cada año, en euros por billete (un décimo cobra la décima parte).';

create table if not exists public.nd_perfiles (
  user_id   uuid primary key references auth.users on delete cascade,
  nombre    text,
  email     text,
  avatar    text,
  creado_at timestamptz not null default now()
);

create table if not exists public.nd_decimos (
  id             uuid primary key default gen_random_uuid(),
  anio           int not null references public.nd_sorteos,
  numero         int not null check (numero between 0 and 99999),
  serie          smallint check (serie between 1 and 999),
  fraccion       smallint check (fraccion between 1 and 10),
  formato        text not null default 'fisico' check (formato in ('fisico','electronico','participacion')),
  jugado_cent    int not null default 2000 check (jugado_cent > 0),  -- lo que se juega al número: 20 € un décimo; en una participación, lo jugado
  reparto_den    int not null default 2000 check (reparto_den between 1 and 100000),  -- denominador del reparto: la parte de cada uno es reparto_num / reparto_den de lo jugado
  administracion text,   -- administración o entidad (peña, asociación)
  codigo         text,   -- código de barras, localizador o nº de participación
  comprado_por   text,
  foto_path      text,
  cobrado_at     date,
  creado_por     uuid not null references auth.users on delete cascade,
  creado_at      timestamptz not null default now(),
  actualizado_at timestamptz not null default now()
);
create index if not exists nd_decimos_anio_idx on public.nd_decimos (anio, numero);
create index if not exists nd_decimos_creador_idx on public.nd_decimos (creado_por);

create table if not exists public.nd_participantes (
  id            uuid primary key default gen_random_uuid(),
  decimo_id     uuid not null references public.nd_decimos on delete cascade,
  nombre        text not null check (length(trim(nombre)) > 0),
  email         text,
  user_id       uuid references auth.users on delete set null,
  importe_cent  int not null default 0 check (importe_cent >= 0),   -- solo para mostrar (redondeado); la parte exacta es reparto_num / reparto_den
  reparto_num   int not null default 0 check (reparto_num >= 0),
  es_custodio   boolean not null default false,
  estado        text not null default 'pendiente' check (estado in ('pendiente','aceptado','rechazado')),
  token         text not null unique default replace(gen_random_uuid()::text, '-', ''),
  aceptado_at   timestamptz,
  compromiso_at timestamptz,   -- el custodio asume guardar el décimo e ir a cobrarlo con el resto
  invitado_id   uuid references auth.users on delete set null,  -- amigo invitado directamente: le llega en la app
  aviso_at      timestamptz,   -- cuándo se le avisó de la invitación (push y correo)
  orden         smallint not null default 0,
  creado_at     timestamptz not null default now()
);
create index if not exists nd_part_decimo_idx on public.nd_participantes (decimo_id);
create index if not exists nd_part_user_idx on public.nd_participantes (user_id);
create index if not exists nd_part_email_idx on public.nd_participantes (lower(email));
create index if not exists nd_part_invitado_idx on public.nd_participantes (invitado_id);
create unique index if not exists nd_part_un_user on public.nd_participantes (decimo_id, user_id) where user_id is not null;
create unique index if not exists nd_part_un_custodio on public.nd_participantes (decimo_id) where es_custodio;

create table if not exists public.nd_push (
  endpoint  text primary key,
  user_id   uuid not null references auth.users on delete cascade,
  sub       jsonb not null,
  creado_at timestamptz not null default now()
);
create index if not exists nd_push_user_idx on public.nd_push (user_id);

create table if not exists public.nd_avisos (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references auth.users on delete cascade,
  decimo_id uuid references public.nd_decimos on delete cascade,
  clave     text not null,     -- premio:<importe> · plazo:<días>
  titulo    text not null,
  cuerpo    text not null,
  creado_at timestamptz not null default now(),
  unique (user_id, decimo_id, clave)
);

create table if not exists public.nd_comentarios (
  id        bigint generated always as identity primary key,
  decimo_id uuid not null references public.nd_decimos on delete cascade,
  user_id   uuid references auth.users on delete set null,
  texto     text not null check (length(trim(texto)) between 1 and 1000),
  creado_at timestamptz not null default now()
);
create index if not exists nd_coment_decimo_idx on public.nd_comentarios (decimo_id, creado_at);

alter table public.nd_sorteos       enable row level security;
alter table public.nd_comentarios   enable row level security;
alter table public.nd_premios       enable row level security;
alter table public.nd_perfiles      enable row level security;
alter table public.nd_decimos       enable row level security;
alter table public.nd_participantes enable row level security;
alter table public.nd_push          enable row level security;
alter table public.nd_avisos        enable row level security;

-- ───────────────────────── Ayudas ─────────────────────────

create or replace function public.nd_hoy() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Europe/Madrid')::date $$;

-- Caducidad: 3 meses desde el día siguiente al sorteo; si el último día es domingo, el lunes.
create or replace function public.nd_caducidad(p_sorteo date) returns date
language sql immutable set search_path = '' as $$
  select case when extract(isodow from d) = 7 then d + 1 else d end
  from (select (p_sorteo + 1 + interval '3 months' - interval '1 day')::date as d) x
$$;

-- Estimación del inicio de venta: el primer lunes desde el 28 de junio (2023: 3 de julio;
-- 2026: 29 de junio). Se corrige con la fecha oficial en cuanto SELAE la anuncia.
create or replace function public.nd_venta_estimada(p_anio int) returns date
language sql immutable set search_path = '' as $$
  select make_date(p_anio, 6, 28) + ((8 - extract(isodow from make_date(p_anio, 6, 28))::int) % 7)
$$;

create or replace function public.nd_fecha_venta(p_anio int) returns date
language sql stable set search_path = '' as $$
  select coalesce((select fecha_venta from public.nd_sorteos where anio = p_anio), public.nd_venta_estimada(p_anio))
$$;

create or replace function public.nd_asegurar_sorteo(p_anio int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_anio < 2020 or p_anio > 2100 then raise exception 'anio_invalido'; end if;
  insert into public.nd_sorteos (anio, fecha_sorteo, fecha_caducidad, fecha_venta)
  values (p_anio, make_date(p_anio, 12, 22), public.nd_caducidad(make_date(p_anio, 12, 22)), public.nd_venta_estimada(p_anio))
  on conflict (anio) do nothing;
end $$;

-- Se pueden apuntar décimos de un año desde que salen a la venta hasta el último día de cobro.
create or replace function public.nd_anio_abierto(p_anio int) returns boolean
language sql stable set search_path = '' as $$
  select public.nd_hoy() between public.nd_fecha_venta(p_anio)
         and coalesce((select fecha_caducidad from public.nd_sorteos where anio = p_anio),
                      public.nd_caducidad(make_date(p_anio, 12, 22)))
$$;

-- Temporada en curso: la de este año desde que salen a la venta sus décimos; antes, la del
-- año pasado. Lo compartido en ella va en presente («compartís») hasta que empieza la siguiente.
create or replace function public.nd_temporada() returns int
language sql stable set search_path = '' as $$
  select case when public.nd_hoy() >= public.nd_fecha_venta(extract(year from public.nd_hoy())::int)
              then extract(year from public.nd_hoy())::int else extract(year from public.nd_hoy())::int - 1 end
$$;

-- Importe en formato español: 1.234,5 → "1.234,50"; sin decimales si son ,00. Truncado, nunca hacia arriba.
create or replace function public.nd_eur(p numeric) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(translate(to_char(trunc(p, 2), 'FM999,999,990.00'), ',.', '.,'), ',00$', '')
$$;

create or replace function public.nd_uid() returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sin_sesion'; end if;
  return auth.uid();
end $$;

create or replace function public.nd_es_miembro(p_decimo uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.nd_decimos d where d.id = p_decimo and d.creado_por = p_user)
      or exists (select 1 from public.nd_participantes p where p.decimo_id = p_decimo and p.user_id = p_user and p.estado = 'aceptado')
$$;

-- Las políticas del bucket no ven las tablas (RLS sin políticas): consultan con estas funciones.
create or replace function public.nd_es_creador(p_decimo uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.nd_decimos d where d.id = p_decimo and d.creado_por = p_user)
$$;

-- Vínculos de cada décimo para la amistad: quien lo apunta y quien lo ha aceptado alguna vez.
-- Si su parte cambia y vuelve a «pendiente» sigue vinculado (user_id se mantiene);
-- solo deja de estarlo si rechaza o sale del décimo (user_id pasa a null).
create or replace function public.nd_miembros() returns table (decimo_id uuid, anio int, user_id uuid)
language sql stable security definer set search_path = '' as $$
  select d.id, d.anio, d.creado_por from public.nd_decimos d
  union
  select p.decimo_id, d.anio, p.user_id from public.nd_participantes p join public.nd_decimos d on d.id = p.decimo_id
  where p.user_id is not null
$$;

create or replace function public.nd_son_amigos(p_a uuid, p_b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_a <> p_b and exists (select 1 from public.nd_miembros() a join public.nd_miembros() b on a.decimo_id = b.decimo_id
                                where a.user_id = p_a and b.user_id = p_b)
$$;

-- JSON de un décimo tal como lo ve p_user.
-- La persona detrás de un participante: su cuenta, el amigo al que se invitó o la cuenta con ese correo.
create or replace function public.nd_persona(p_user uuid, p_invitado uuid, p_email text) returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce(p_user, p_invitado,
    (select pf.user_id from public.nd_perfiles pf where p_email is not null and pf.email = lower(trim(p_email)) limit 1))
$$;

create or replace function public.nd_decimo_json(p_id uuid, p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', d.id, 'anio', d.anio, 'numero', d.numero, 'serie', d.serie, 'fraccion', d.fraccion,
    'formato', d.formato, 'jugado_cent', d.jugado_cent, 'reparto_den', d.reparto_den, 'administracion', d.administracion,
    'codigo', d.codigo, 'comprado_por', d.comprado_por, 'foto_path', d.foto_path,
    'cobrado_at', d.cobrado_at, 'creado_at', d.creado_at, 'actualizado_at', d.actualizado_at,
    'mio', d.creado_por = p_user,
    'creador', (select coalesce(pf.nombre, pf.email) from public.nd_perfiles pf where pf.user_id = d.creado_por),
    'premio_billete', (select pr.importe_billete from public.nd_premios pr where pr.anio = d.anio and pr.numero = d.numero),
    'participantes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'nombre', p.nombre,
        'email', case when d.creado_por = p_user or p.user_id = p_user then p.email end,
        'importe_cent', p.importe_cent, 'reparto_num', p.reparto_num, 'es_custodio', p.es_custodio, 'estado', p.estado,
        'aceptado_at', p.aceptado_at, 'compromiso_at', p.compromiso_at,
        'es_yo', p.user_id = p_user, 'con_cuenta', p.user_id is not null, 'amigo', p.invitado_id is not null,
        'avatar', pf.avatar,
        'token', case when d.creado_por = p_user then p.token end,
        -- Para agrupar a la misma persona entre décimos (solo lo ve quien lo apunta)
        'clave', case when d.creado_por = p_user then coalesce(public.nd_persona(p.user_id, p.invitado_id, p.email)::text, 'e:' || nullif(lower(trim(p.email)), '')) end
      ) order by p.orden, p.creado_at)
      from public.nd_participantes p left join public.nd_perfiles pf on pf.user_id = p.user_id
      where p.decimo_id = d.id), '[]'::jsonb),
    'comentarios', case when p_user is null then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'texto', c.texto, 'creado_at', c.creado_at, 'es_mio', c.user_id = p_user,
        'autor', coalesce(pf.nombre, 'Alguien'), 'avatar', pf.avatar) order by c.creado_at)
      from public.nd_comentarios c left join public.nd_perfiles pf on pf.user_id = c.user_id
      where c.decimo_id = d.id), '[]'::jsonb) end
  )
  from public.nd_decimos d where d.id = p_id
$$;

-- ───────────────────────── API del cliente ─────────────────────────

create or replace function public.nd_estado() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public.nd_uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_meta jsonb := coalesce(auth.jwt() -> 'user_metadata', '{}'::jsonb);
  v_hoy date := public.nd_hoy();
  v_anio int := extract(year from public.nd_hoy())::int;
begin
  insert into public.nd_perfiles (user_id, nombre, email, avatar)
  values (v_uid, coalesce(v_meta ->> 'full_name', v_meta ->> 'name', split_part(v_email, '@', 1)), v_email, v_meta ->> 'avatar_url')
  on conflict (user_id) do update set
    nombre = coalesce(public.nd_perfiles.nombre, excluded.nombre),
    email = excluded.email, avatar = coalesce(excluded.avatar, public.nd_perfiles.avatar);

  -- El sorteo del año en curso y, si aún se puede cobrar, el del año anterior.
  perform public.nd_asegurar_sorteo(v_anio);
  if public.nd_anio_abierto(v_anio - 1) then perform public.nd_asegurar_sorteo(v_anio - 1); end if;

  return jsonb_build_object(
    'me', (select jsonb_build_object('id', user_id, 'nombre', nombre, 'email', email, 'avatar', avatar)
           from public.nd_perfiles where user_id = v_uid),
    'hoy', v_hoy,
    'ahora', now(),
    'sorteos', (select coalesce(jsonb_agg(jsonb_build_object(
        'anio', s.anio, 'fecha_sorteo', s.fecha_sorteo, 'fecha_caducidad', s.fecha_caducidad,
        'precio_decimo_cent', s.precio_decimo_cent, 'estado', s.estado, 'resumen', s.resumen,
        'actualizado_at', s.actualizado_at, 'abierto', public.nd_anio_abierto(s.anio),
        'fecha_venta', public.nd_fecha_venta(s.anio), 'venta_confirmada', s.venta_confirmada,
        'proxima', v_hoy < public.nd_fecha_venta(s.anio)
      ) order by s.anio desc), '[]'::jsonb)
      from public.nd_sorteos s
      where public.nd_anio_abierto(s.anio)
         or (s.anio = v_anio and v_hoy < public.nd_fecha_venta(s.anio))
         or exists (select 1 from public.nd_decimos d where d.anio = s.anio and public.nd_es_miembro(d.id, v_uid))),
    'decimos', (select coalesce(jsonb_agg(public.nd_decimo_json(d.id, v_uid) order by d.anio desc, d.creado_at), '[]'::jsonb)
      from public.nd_decimos d where public.nd_es_miembro(d.id, v_uid)),
    'invitaciones', (select coalesce(jsonb_agg(jsonb_build_object('token', p.token, 'reconfirmar', p.user_id = v_uid, 'decimo', public.nd_decimo_json(p.decimo_id, null))), '[]'::jsonb)
      from public.nd_participantes p join public.nd_decimos d on d.id = p.decimo_id
      where p.estado = 'pendiente' and (p.user_id = v_uid
         or (p.user_id is null and (p.invitado_id = v_uid or (v_email <> '' and lower(p.email) = v_email))))
        and d.creado_por <> v_uid and not public.nd_es_miembro(d.id, v_uid)),
    'amigos', (select coalesce(jsonb_agg(jsonb_build_object('id', a.user_id, 'nombre', coalesce(pf.nombre, 'Sin nombre'), 'avatar', pf.avatar) order by pf.nombre), '[]'::jsonb)
      from (select distinct b.user_id from public.nd_miembros() a join public.nd_miembros() b on a.decimo_id = b.decimo_id
            where a.user_id = v_uid and b.user_id <> v_uid) a left join public.nd_perfiles pf on pf.user_id = a.user_id),
    'contactos', (select coalesce(jsonb_agg(c order by c ->> 'nombre'), '[]'::jsonb) from (
        -- Con el nombre que le diste; si ya es tu amigo, enlazado a su cuenta (sin duplicarlo).
        select distinct on (lower(p.nombre)) jsonb_build_object('nombre', p.nombre, 'email', p.email,
          'amigo_id', case when public.nd_son_amigos(v_uid, public.nd_persona(p.user_id, p.invitado_id, p.email))
                           then public.nd_persona(p.user_id, p.invitado_id, p.email) end) c
        from public.nd_participantes p join public.nd_decimos d on d.id = p.decimo_id
        where public.nd_es_miembro(d.id, v_uid) and coalesce(p.user_id, '00000000-0000-0000-0000-000000000000') <> v_uid
        order by lower(p.nombre), p.email nulls last) x)
  );
end $$;

create or replace function public.nd_perfil_nombre(p_nombre text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if length(trim(coalesce(p_nombre, ''))) = 0 then raise exception 'nombre_vacio'; end if;
  update public.nd_perfiles set nombre = left(trim(p_nombre), 60) where user_id = public.nd_uid();
end $$;

-- Crea o edita un décimo con sus participantes. Solo el creador edita.
-- p: {id?, anio, numero, serie, fraccion, formato, jugado_cent, administracion, codigo,
--     comprado_por, foto_path, reparto_den, participantes:[{id?, nombre, email, reparto_num, es_custodio, es_yo, amigo_id}]}
-- La parte de cada uno es reparto_num / reparto_den de lo jugado: exacta (1/3 es 1/3). Sin reparto_den,
-- el reparto va en céntimos (reparto_den = jugado_cent y reparto_num = importe_cent).
create or replace function public.nd_decimo_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public.nd_uid();
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_anio int := (p ->> 'anio')::int;
  v_old public.nd_decimos;
  v_jugado int := coalesce((p ->> 'jugado_cent')::int, 2000);
  v_den int;
  v_old_den int;
  v_num int;
  v_mantener boolean := false;
  v_formato text := coalesce(p ->> 'formato', 'fisico');
  v_suma int := 0;
  v_part jsonb;
  v_pid uuid;
  v_keep uuid[] := '{}';
  v_prev public.nd_participantes;
  v_yo boolean;
  v_cust boolean;
  v_imp int;
  v_amigo uuid;
  v_orden int := 0;
begin
  if v_id is not null then
    select * into v_old from public.nd_decimos where id = v_id for update;
    if not found then raise exception 'no_existe'; end if;
    if v_old.creado_por <> v_uid then raise exception 'solo_creador'; end if;
    v_anio := v_old.anio;   -- el año no cambia al editar
  else
    if v_anio is null then raise exception 'anio_obligatorio'; end if;
    perform public.nd_asegurar_sorteo(v_anio);
    if not public.nd_anio_abierto(v_anio) then raise exception 'anio_cerrado'; end if;
  end if;

  if (p ->> 'numero') is null or (p ->> 'numero')::int not between 0 and 99999 then raise exception 'numero_invalido'; end if;
  if v_formato = 'electronico' and exists (select 1 from jsonb_array_elements(coalesce(p -> 'participantes', '[]')) e where (e ->> 'es_custodio')::boolean) then
    raise exception 'electronico_sin_custodio';
  end if;
  -- Un cliente antiguo manda solo céntimos: si no cambia ningún importe ni lo jugado, se conserva el
  -- reparto exacto que hubiera (así 1/3 no se convierte en 6,67 + 6,67 + 6,66 al editar otra cosa).
  if not (p ? 'reparto_den') and v_old.id is not null and v_old.jugado_cent = v_jugado and v_old.reparto_den <> v_old.jugado_cent then
    v_mantener := not exists (
      select 1 from jsonb_array_elements(coalesce(p -> 'participantes', '[]')) e
      left join public.nd_participantes x on x.id = nullif(e ->> 'id', '')::uuid and x.decimo_id = v_id
      where x.id is null or coalesce((e ->> 'importe_cent')::int, -1) <> x.importe_cent);
  end if;
  v_den := case when v_mantener then v_old.reparto_den else coalesce(nullif(p ->> 'reparto_den', '')::int, v_jugado) end;
  if v_den < 1 or v_den > 100000 then raise exception 'reparto_invalido'; end if;
  v_old_den := coalesce(v_old.reparto_den, v_den);
  select coalesce(sum(case when v_mantener then x.reparto_num
                           else coalesce((e ->> 'reparto_num')::int, (e ->> 'importe_cent')::int * v_den / v_jugado, 0) end), 0) into v_suma
  from jsonb_array_elements(coalesce(p -> 'participantes', '[]')) e
  left join public.nd_participantes x on x.id = nullif(e ->> 'id', '')::uuid and x.decimo_id = v_id;
  if v_suma > v_den then raise exception 'reparto_excede'; end if;
  if jsonb_array_length(coalesce(p -> 'participantes', '[]')) = 0 then raise exception 'sin_participantes'; end if;
  if jsonb_array_length(coalesce(p -> 'participantes', '[]')) > 50 then raise exception 'demasiados_participantes'; end if;

  if v_id is null then
    insert into public.nd_decimos (anio, numero, serie, fraccion, formato, jugado_cent, reparto_den, administracion, codigo, comprado_por, foto_path, creado_por)
    values (v_anio, (p ->> 'numero')::int, nullif(p ->> 'serie', '')::smallint, nullif(p ->> 'fraccion', '')::smallint, v_formato, v_jugado, v_den,
            nullif(trim(p ->> 'administracion'), ''), nullif(trim(p ->> 'codigo'), ''), nullif(trim(p ->> 'comprado_por'), ''),
            nullif(p ->> 'foto_path', ''), v_uid)
    returning id into v_id;
  else
    update public.nd_decimos set
      numero = (p ->> 'numero')::int, serie = nullif(p ->> 'serie', '')::smallint, fraccion = nullif(p ->> 'fraccion', '')::smallint,
      formato = v_formato, jugado_cent = v_jugado, reparto_den = v_den, administracion = nullif(trim(p ->> 'administracion'), ''),
      codigo = nullif(trim(p ->> 'codigo'), ''), comprado_por = nullif(trim(p ->> 'comprado_por'), ''),
      foto_path = case when p ? 'foto_path' then nullif(p ->> 'foto_path', '') else foto_path end,
      actualizado_at = now()
    where id = v_id;
  end if;

  -- Solo puede haber un custodio: primero se le quita a quien deja de serlo, para que al dárselo a otro
  -- no haya dos a la vez (el índice único lo rechazaría a mitad del bucle).
  update public.nd_participantes x set es_custodio = false, compromiso_at = null
  where x.decimo_id = v_id and x.es_custodio and not exists (
    select 1 from jsonb_array_elements(p -> 'participantes') e
    where nullif(e ->> 'id', '')::uuid = x.id and coalesce((e ->> 'es_custodio')::boolean, false));

  for v_part in select * from jsonb_array_elements(p -> 'participantes') loop
    v_pid := nullif(v_part ->> 'id', '')::uuid;
    v_yo := coalesce((v_part ->> 'es_yo')::boolean, false);
    v_cust := coalesce((v_part ->> 'es_custodio')::boolean, false);
    if v_mantener then
      select reparto_num into v_num from public.nd_participantes where id = nullif(v_part ->> 'id', '')::uuid and decimo_id = v_id;
    else
      v_num := coalesce((v_part ->> 'reparto_num')::int, (v_part ->> 'importe_cent')::int * v_den / v_jugado, 0);
    end if;
    if v_num < 0 then raise exception 'reparto_invalido'; end if;
    v_imp := floor(v_jugado::numeric * v_num / v_den)::int;   -- truncado: un tercio de 20 € se muestra 6,66 €
    v_amigo := nullif(v_part ->> 'amigo_id', '')::uuid;
    if v_amigo is not null and not public.nd_son_amigos(v_uid, v_amigo) then v_amigo := null; end if;
    v_orden := v_orden + 1;
    v_prev := null;
    if v_pid is not null then
      select * into v_prev from public.nd_participantes where id = v_pid and decimo_id = v_id;
    end if;
    if v_prev.id is null then
      insert into public.nd_participantes (decimo_id, nombre, email, user_id, importe_cent, reparto_num, es_custodio, estado, aceptado_at, compromiso_at, invitado_id, orden)
      values (v_id, left(trim(v_part ->> 'nombre'), 60), nullif(lower(trim(v_part ->> 'email')), ''),
              case when v_yo then v_uid end, v_imp, v_num, v_cust,
              case when v_yo then 'aceptado' else 'pendiente' end,
              case when v_yo then now() end,
              case when v_yo and v_cust then now() end,
              case when not v_yo then v_amigo end, v_orden)
      returning id into v_pid;
    else
      -- Si cambia lo que alguien juega o quién custodia, esa persona tiene que volver a confirmarlo.
      update public.nd_participantes set
        nombre = left(trim(v_part ->> 'nombre'), 60),
        email = case when user_id is null then nullif(lower(trim(v_part ->> 'email')), '') else email end,
        invitado_id = case when user_id is null then coalesce(v_amigo, invitado_id) else invitado_id end,
        importe_cent = v_imp, reparto_num = v_num, es_custodio = v_cust, orden = v_orden,
        estado = case when user_id = v_uid then 'aceptado'
                      when (importe_cent <> v_imp or reparto_num::bigint * v_den <> v_num::bigint * v_old_den or es_custodio <> v_cust) and estado = 'aceptado' then 'pendiente'
                      else estado end,
        aviso_at = case when user_id is distinct from v_uid and (importe_cent <> v_imp or reparto_num::bigint * v_den <> v_num::bigint * v_old_den or es_custodio <> v_cust) then null else aviso_at end,
        aceptado_at = case when user_id = v_uid then coalesce(aceptado_at, now())
                           when (importe_cent <> v_imp or reparto_num::bigint * v_den <> v_num::bigint * v_old_den or es_custodio <> v_cust) then null else aceptado_at end,
        compromiso_at = case when not v_cust then null
                             when user_id = v_uid then coalesce(compromiso_at, now())
                             when es_custodio then compromiso_at else null end
      where id = v_pid;
    end if;
    v_keep := v_keep || v_pid;
  end loop;

  delete from public.nd_participantes where decimo_id = v_id and not (id = any(v_keep));

  -- Una persona solo puede estar una vez en cada décimo, aunque se la haya apuntado con otro nombre.
  if exists (select 1 from public.nd_participantes p where p.decimo_id = v_id
             and public.nd_persona(p.user_id, p.invitado_id, p.email) is not null
             group by public.nd_persona(p.user_id, p.invitado_id, p.email) having count(*) > 1) then
    raise exception 'persona_repetida';
  end if;

  -- El creador siempre queda como miembro aunque no juegue (puede apuntar un décimo para otros).
  return public.nd_decimo_json(v_id, v_uid);
end $$;

create or replace function public.nd_decimo_borrar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.nd_decimos where id = p_id and creado_por = public.nd_uid();
  if not found then raise exception 'solo_creador'; end if;
end $$;

create or replace function public.nd_decimo_cobrado(p_id uuid, p_cobrado boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.nd_es_miembro(p_id, public.nd_uid()) then raise exception 'sin_acceso'; end if;
  update public.nd_decimos set cobrado_at = case when p_cobrado then public.nd_hoy() end, actualizado_at = now() where id = p_id;
end $$;

create or replace function public.nd_invitacion_ver(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.nd_uid(); v_p public.nd_participantes;
begin
  select * into v_p from public.nd_participantes where token = p_token;
  if not found then raise exception 'invitacion_no_existe'; end if;
  return jsonb_build_object(
    'token', p_token, 'participante_id', v_p.id, 'estado', v_p.estado,
    'reconfirmar', v_p.user_id = v_uid and v_p.estado = 'pendiente',
    'es_mia', v_p.user_id = v_uid and v_p.estado = 'aceptado', 'ocupada', v_p.user_id is not null and v_p.user_id <> v_uid,
    'ya_miembro', public.nd_es_miembro(v_p.decimo_id, v_uid) and coalesce(v_p.user_id <> v_uid, true),
    'decimo', public.nd_decimo_json(v_p.decimo_id, null));
end $$;

create or replace function public.nd_invitacion_responder(p_token text, p_acepto boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.nd_uid(); v_p public.nd_participantes;
begin
  select * into v_p from public.nd_participantes where token = p_token for update;
  if not found then raise exception 'invitacion_no_existe'; end if;
  if v_p.user_id is not null and v_p.user_id <> v_uid then raise exception 'invitacion_ocupada'; end if;
  if p_acepto then
    if exists (select 1 from public.nd_participantes where decimo_id = v_p.decimo_id and user_id = v_uid and id <> v_p.id) then
      raise exception 'ya_participas';
    end if;
    update public.nd_participantes set user_id = v_uid, estado = 'aceptado', aceptado_at = now(),
      compromiso_at = case when es_custodio then now() end,
      email = coalesce(email, lower(auth.jwt() ->> 'email'))
    where id = v_p.id;
  else
    update public.nd_participantes set user_id = null, estado = 'rechazado', aceptado_at = null, compromiso_at = null where id = v_p.id;
  end if;
end $$;

-- Salir de un décimo en el que te incluyeron.
create or replace function public.nd_decimo_salir(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.nd_uid();
begin
  if exists (select 1 from public.nd_decimos where id = p_id and creado_por = v_uid) then raise exception 'creador_no_sale'; end if;
  update public.nd_participantes set user_id = null, estado = 'rechazado', aceptado_at = null, compromiso_at = null
  where decimo_id = p_id and user_id = v_uid;
end $$;

create or replace function public.nd_push_guardar(p_sub jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.nd_uid();
begin
  if coalesce(p_sub ->> 'endpoint', '') !~ '^https://' then raise exception 'suscripcion_invalida'; end if;
  insert into public.nd_push (endpoint, user_id, sub) values (p_sub ->> 'endpoint', v_uid, p_sub)
  on conflict (endpoint) do update set user_id = v_uid, sub = excluded.sub, creado_at = now();
end $$;

create or replace function public.nd_push_borrar(p_endpoint text) returns void
language plpgsql security definer set search_path = '' as $$
begin delete from public.nd_push where endpoint = p_endpoint and user_id = public.nd_uid(); end $$;

-- ───────────────────────── Servidor (solo service_role) ─────────────────────────

-- Carga la lista de premios de un año. p_lista: {"12345": 1000, ...} en euros por billete.
-- Devuelve los avisos nuevos que hay que mandar (uno por persona y décimo premiado).
create or replace function public.nd_cargar_premios(p_anio int, p_estado int, p_resumen jsonb, p_lista jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_avisos jsonb;
begin
  perform public.nd_asegurar_sorteo(p_anio);
  update public.nd_sorteos set estado = greatest(estado, p_estado), resumen = coalesce(p_resumen, resumen), actualizado_at = now()
  where anio = p_anio;

  if p_lista is not null and p_lista <> '{}'::jsonb then
    create temp table if not exists nd_tmp_lista (numero int primary key, importe int) on commit drop;
    truncate nd_tmp_lista;
    insert into nd_tmp_lista
      select key::int, value::numeric::int from jsonb_each_text(p_lista)
      where key ~ '^\d{1,5}$' and value ~ '^\d+(\.\d+)?$' and value::numeric > 0;
    delete from public.nd_premios pr where pr.anio = p_anio and not exists (select 1 from nd_tmp_lista t where t.numero = pr.numero);
    insert into public.nd_premios (anio, numero, importe_billete)
      select p_anio, numero, importe from nd_tmp_lista
      on conflict (anio, numero) do update set importe_billete = excluded.importe_billete
      where public.nd_premios.importe_billete <> excluded.importe_billete;
  end if;

  with premiados as (
    select p.user_id, d.id decimo_id, d.numero, pr.importe_billete, p.reparto_num,
      d.jugado_cent::numeric * p.reparto_num / (s.precio_decimo_cent::numeric * d.reparto_den) fraccion
    from public.nd_decimos d
    join public.nd_premios pr on pr.anio = d.anio and pr.numero = d.numero
    join public.nd_sorteos s on s.anio = d.anio
    join public.nd_participantes p on p.decimo_id = d.id and p.user_id is not null and p.estado = 'aceptado'
    where d.anio = p_anio
    union all
    -- Quien apunta un décimo para otros (p. ej. comprado para otras personas) también recibe el aviso.
    select d.creado_por, d.id, d.numero, pr.importe_billete, 0, 0
    from public.nd_decimos d
    join public.nd_premios pr on pr.anio = d.anio and pr.numero = d.numero
    where d.anio = p_anio and not exists (
      select 1 from public.nd_participantes x where x.decimo_id = d.id and x.user_id = d.creado_por and x.estado = 'aceptado')
  ), nuevos as (
    insert into public.nd_avisos (user_id, decimo_id, clave, titulo, cuerpo)
    select user_id, decimo_id, 'premio:' || importe_billete,
      'Tu décimo ' || lpad(numero::text, 5, '0') || ' tiene premio',
      public.nd_eur(importe_billete / 10.0) || ' € al décimo'
        || case when reparto_num > 0 then ' · tu parte: ' || public.nd_eur(importe_billete / 10.0 * fraccion) || ' € brutos' else ' · para sus titulares' end
    from premiados
    on conflict (user_id, decimo_id, clave) do nothing
    returning user_id, decimo_id, titulo, cuerpo
  )
  select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb) into v_avisos from nuevos n;
  return v_avisos;
end $$;

-- Invitaciones de un décimo que aún no se han avisado (push al amigo y correo).
create or replace function public.nd_invitaciones_por_avisar(p_decimo uuid, p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r jsonb;
begin
  with pend as (
    update public.nd_participantes p set aviso_at = now()
    from public.nd_decimos d
    where d.id = p.decimo_id and d.id = p_decimo and d.creado_por = p_user
      and p.estado = 'pendiente' and p.aviso_at is null and p.user_id is distinct from p_user
      and (p.user_id is not null or p.invitado_id is not null or p.email is not null)
    returning p.id, p.nombre, p.token, p.importe_cent, p.es_custodio, coalesce(p.user_id, p.invitado_id) invitado_id,
      p.user_id is not null reconfirmar,
      round(100.0 * d.jugado_cent * p.reparto_num / (select precio_decimo_cent from public.nd_sorteos s where s.anio = d.anio) / d.reparto_den, 1) pct,
      coalesce(p.email, (select email from public.nd_perfiles where user_id = p.invitado_id)) email,
      d.numero, d.anio, d.formato
  )
  select coalesce(jsonb_agg(to_jsonb(x) || jsonb_build_object(
      'creador', (select coalesce(nombre, 'Alguien') from public.nd_perfiles where user_id = p_user),
      'precio', (select precio_decimo_cent from public.nd_sorteos s where s.anio = x.anio))), '[]'::jsonb)
  into v_r from pend x;
  return v_r;
end $$;

-- Recordatorios de plazo (30, 7 y 1 día) para décimos premiados sin cobrar.
create or replace function public.nd_recordatorios() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_avisos jsonb;
begin
  with pend as (
    select p.user_id, d.id decimo_id, d.numero, s.fecha_caducidad, (s.fecha_caducidad - public.nd_hoy()) dias
    from public.nd_decimos d
    join public.nd_sorteos s on s.anio = d.anio
    join public.nd_premios pr on pr.anio = d.anio and pr.numero = d.numero
    join public.nd_participantes p on p.decimo_id = d.id and p.user_id is not null and p.estado = 'aceptado'
    where d.cobrado_at is null and public.nd_hoy() between s.fecha_sorteo and s.fecha_caducidad
    union
    select d.creado_por, d.id, d.numero, s.fecha_caducidad, (s.fecha_caducidad - public.nd_hoy())
    from public.nd_decimos d
    join public.nd_sorteos s on s.anio = d.anio
    join public.nd_premios pr on pr.anio = d.anio and pr.numero = d.numero
    where d.cobrado_at is null and public.nd_hoy() between s.fecha_sorteo and s.fecha_caducidad
  ), tramo as (
    select *, case when dias <= 1 then 1 when dias <= 7 then 7 when dias <= 30 then 30 end t from pend
  ), nuevos as (
    insert into public.nd_avisos (user_id, decimo_id, clave, titulo, cuerpo)
    select user_id, decimo_id, 'plazo:' || t,
      case when dias <= 0 then 'Hoy es el último día para cobrar' else 'Quedan ' || dias || case when dias = 1 then ' día' else ' días' end || ' para cobrar' end,
      'Décimo ' || lpad(numero::text, 5, '0') || ' · hasta el ' || to_char(fecha_caducidad, 'DD/MM/YYYY')
    from tramo where t is not null
    on conflict (user_id, decimo_id, clave) do nothing
    returning user_id, decimo_id, titulo, cuerpo
  )
  select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb) into v_avisos from nuevos n;
  return v_avisos;
end $$;

-- ───────────────────────── Comentarios ─────────────────────────

create or replace function public.nd_comentar(p_decimo uuid, p_texto text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.nd_uid();
begin
  if not public.nd_es_miembro(p_decimo, v_uid) then raise exception 'sin_acceso'; end if;
  if length(trim(coalesce(p_texto, ''))) = 0 then raise exception 'comentario_vacio'; end if;
  insert into public.nd_comentarios (decimo_id, user_id, texto) values (p_decimo, v_uid, left(trim(p_texto), 1000));
  return public.nd_decimo_json(p_decimo, v_uid);
end $$;

create or replace function public.nd_comentario_borrar(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.nd_comentarios where id = p_id and user_id = public.nd_uid();
  if not found then raise exception 'sin_acceso'; end if;
end $$;

-- ───────────────────────── Amigos ─────────────────────────
-- Dos personas son amigas en cuanto comparten un décimo con su cuenta: quien lo apunta
-- y quien confirma su parte, o dos que confirman la suya en el mismo décimo.



-- ¿Lo compró esta persona? Se compara «quién lo compró» con su nombre de perfil o con el
-- nombre que tiene en ese décimo (es lo que ponen los botones del editor).
create or replace function public.nd_compro(p_user uuid, p_decimo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.nd_decimos d
    where d.id = p_decimo and d.comprado_por is not null and (
      lower(trim(d.comprado_por)) = (select lower(trim(nombre)) from public.nd_perfiles where user_id = p_user)
      or exists (select 1 from public.nd_participantes p where p.decimo_id = d.id and p.user_id = p_user
                 and lower(trim(p.nombre)) = lower(trim(d.comprado_por)))))
$$;

create or replace function public.nd_amigos() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := public.nd_uid();
begin
  return (
    with m as (select * from public.nd_miembros()),
    j as (
      select b.user_id, count(distinct a.decimo_id) n, max(a.anio) ultimo, min(a.anio) primero,
        count(distinct a.decimo_id) filter (where public.nd_compro(v_uid, a.decimo_id)) compre_yo,
        count(distinct a.decimo_id) filter (where public.nd_compro(b.user_id, a.decimo_id)) compro_amiga,
        count(distinct a.decimo_id) filter (where a.anio = public.nd_temporada()) juntos_act,
        count(distinct a.decimo_id) filter (where a.anio = public.nd_temporada() and public.nd_compro(v_uid, a.decimo_id)) compre_yo_act,
        count(distinct a.decimo_id) filter (where a.anio = public.nd_temporada() and public.nd_compro(b.user_id, a.decimo_id)) compro_amiga_act
      from m a join m b on a.decimo_id = b.decimo_id and b.user_id <> a.user_id
      where a.user_id = v_uid group by b.user_id
    )
    select coalesce(jsonb_agg(jsonb_build_object('id', j.user_id, 'nombre', coalesce(pf.nombre, 'Sin nombre'), 'avatar', pf.avatar,
      'juntos', j.n, 'ultimo', j.ultimo, 'primero', j.primero, 'compre_yo', j.compre_yo, 'compro_amiga', j.compro_amiga,
      'juntos_act', j.juntos_act, 'compre_yo_act', j.compre_yo_act, 'compro_amiga_act', j.compro_amiga_act)
      order by j.ultimo desc, j.n desc, pf.nombre), '[]'::jsonb)
    from j left join public.nd_perfiles pf on pf.user_id = j.user_id);
end $$;

-- Cifras de una persona: solo recuentos, nunca importes ni décimos que no compartís.
create or replace function public.nd_cifras(p_user uuid, p_anio int) returns jsonb
language sql stable security definer set search_path = '' as $$
  with j as (
    select d.anio, d.numero, p.es_custodio, pr.importe_billete, s.estado,
           -- fracción del décimo que juega esta persona (1/3 exacto)
           d.jugado_cent::numeric * p.reparto_num / coalesce(d.reparto_den, d.jugado_cent) / s.precio_decimo_cent f,
           d.jugado_cent::numeric * p.reparto_num / coalesce(d.reparto_den, d.jugado_cent) / 100 gastado
    from public.nd_participantes p join public.nd_decimos d on d.id = p.decimo_id
    join public.nd_sorteos s on s.anio = d.anio
    left join public.nd_premios pr on pr.anio = d.anio and pr.numero = d.numero
    where p.user_id = p_user and p.estado = 'aceptado' and p.reparto_num > 0
  ), r as (
    -- Solo sorteos ya celebrados. Ganado = premio neto tras el gravamen (20 % de lo que pase de 40.000 € por décimo, prorrateado).
    select gastado, coalesce(importe_billete / 10.0 * f - greatest(0, importe_billete / 10.0 * f - 40000 * f) * 0.2, 0) ganado
    from j where estado >= 2
  )
  select jsonb_build_object(
    'decimos_anio', count(*) filter (where anio = p_anio),
    'decimos_total', count(*),
    'anios', count(distinct anio),
    'premiados', count(*) filter (where importe_billete is not null),
    'custodio', count(*) filter (where es_custodio),
    'terminacion', (select numero % 10 from j group by numero % 10 order by count(*) desc, max(anio) desc limit 1),
    'desde', min(anio),
    -- Porcentaje de lo ganado (neto) sobre lo gastado; solo el porcentaje, nunca importes.
    'rentabilidad', (select case when sum(gastado) > 0 then round(100 * sum(ganado) / sum(gastado))::int end from r))
  from j
$$;

create or replace function public.nd_amigo(p_amigo uuid, p_anio int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := public.nd_uid();
begin
  if not exists (select 1 from public.nd_miembros() a join public.nd_miembros() b on a.decimo_id = b.decimo_id
                 where a.user_id = v_uid and b.user_id = p_amigo) or p_amigo = v_uid then
    raise exception 'no_amigos';
  end if;
  return (
    with comun as (
      select distinct a.decimo_id from public.nd_miembros() a join public.nd_miembros() b on a.decimo_id = b.decimo_id
      where a.user_id = v_uid and b.user_id = p_amigo
    ), cd as (
      select d.*, pr.importe_billete, s.precio_decimo_cent from comun c join public.nd_decimos d on d.id = c.decimo_id
      join public.nd_sorteos s on s.anio = d.anio
      left join public.nd_premios pr on pr.anio = d.anio and pr.numero = d.numero
    )
    select jsonb_build_object(
      'amigo', (select jsonb_build_object('id', user_id, 'nombre', coalesce(nombre, 'Sin nombre'), 'avatar', avatar) from public.nd_perfiles where user_id = p_amigo),
      'anio', p_anio,
      'yo', public.nd_cifras(v_uid, p_anio),
      'amiga', public.nd_cifras(p_amigo, p_anio),
      'juntos', jsonb_build_object(
        'total', (select count(*) from cd),
        'compre_yo', (select count(*) from cd where public.nd_compro(v_uid, cd.id)),
        'compro_amiga', (select count(*) from cd where public.nd_compro(p_amigo, cd.id)),
        'total_act', (select count(*) from cd where anio = public.nd_temporada()),
        'compre_yo_act', (select count(*) from cd where anio = public.nd_temporada() and public.nd_compro(v_uid, cd.id)),
        'compro_amiga_act', (select count(*) from cd where anio = public.nd_temporada() and public.nd_compro(p_amigo, cd.id)),
        'anio', (select count(*) from cd where anio = p_anio),
        'anios', (select count(distinct anio) from cd),
        'desde', (select min(anio) from cd),
        'premiados', (select count(*) from cd where importe_billete is not null),
        'premio', (select coalesce(sum(importe_billete / 10.0 * jugado_cent / precio_decimo_cent), 0) from cd where importe_billete is not null),
        'terminacion', (select numero % 10 from cd group by numero % 10 order by count(*) desc, max(anio) desc limit 1),
        'repetido', (select jsonb_build_object('numero', numero, 'veces', count(*)) from cd group by numero having count(*) > 1 order by count(*) desc limit 1),
        'guarda_yo', (select count(*) from cd d join public.nd_participantes p on p.decimo_id = d.id where p.es_custodio and p.user_id = v_uid),
        'guarda_amiga', (select count(*) from cd d join public.nd_participantes p on p.decimo_id = d.id where p.es_custodio and p.user_id = p_amigo),
        'ultimos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'anio', anio, 'numero', numero, 'premio_billete', importe_billete) order by anio desc, creado_at desc), '[]'::jsonb)
                    from (select * from cd order by anio desc, creado_at desc limit 12) x)
      )));
end $$;

-- ───────────────────────── Purga de fotos ─────────────────────────
-- Las fotos solo sirven mientras se puede cobrar: al día siguiente del último día de
-- cobro, la función nd-resultados borra la carpeta del décimo y limpia foto_path.

create or replace function public.nd_fotos_caducadas() returns table (id uuid, foto_path text)
language sql stable security definer set search_path = '' as $$
  select d.id, d.foto_path from public.nd_decimos d join public.nd_sorteos s on s.anio = d.anio
  where d.foto_path is not null and public.nd_hoy() > s.fecha_caducidad
$$;

create or replace function public.nd_fotos_purgadas(p_ids uuid[]) returns void
language sql security definer set search_path = '' as $$
  update public.nd_decimos set foto_path = null where id = any(p_ids)
$$;

-- ───────────────────────── Latido ─────────────────────────
-- La llama un proceso externo dos veces por semana para que el proyecto gratuito de
-- Supabase no se pause por inactividad. Solo devuelve la hora: no lee ningún dato.
create or replace function public.nd_latido() returns timestamptz
language sql stable set search_path = '' as $$ select now() $$;

-- ───────────────────────── Permisos ─────────────────────────

revoke all on function public.nd_cargar_premios(int, int, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.nd_recordatorios() from public, anon, authenticated;
revoke all on function public.nd_asegurar_sorteo(int) from public, anon, authenticated;
revoke all on function public.nd_decimo_json(uuid, uuid) from public, anon, authenticated;
revoke all on function public.nd_es_miembro(uuid, uuid) from public, anon;
revoke all on function public.nd_miembros() from public, anon, authenticated;
revoke all on function public.nd_cifras(uuid, int) from public, anon, authenticated;
revoke all on function public.nd_compro(uuid, uuid) from public, anon, authenticated;
revoke all on function public.nd_son_amigos(uuid, uuid) from public, anon, authenticated;
revoke all on function public.nd_persona(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.nd_invitaciones_por_avisar(uuid, uuid) from public, anon, authenticated;
revoke all on function public.nd_es_creador(uuid, uuid) from public, anon;
grant execute on function public.nd_es_miembro(uuid, uuid), public.nd_es_creador(uuid, uuid) to authenticated;  -- las usan las políticas del bucket
revoke all on function public.nd_fotos_caducadas() from public, anon, authenticated;
revoke all on function public.nd_fotos_purgadas(uuid[]) from public, anon, authenticated;
grant execute on function public.nd_cargar_premios(int, int, jsonb, jsonb), public.nd_recordatorios(),
  public.nd_fotos_caducadas(), public.nd_fotos_purgadas(uuid[]), public.nd_invitaciones_por_avisar(uuid, uuid) to service_role;

do $$ declare f text; begin
  foreach f in array array['nd_estado()', 'nd_perfil_nombre(text)', 'nd_decimo_guardar(jsonb)', 'nd_decimo_borrar(uuid)',
    'nd_decimo_cobrado(uuid, boolean)', 'nd_invitacion_ver(text)', 'nd_invitacion_responder(text, boolean)',
    'nd_decimo_salir(uuid)', 'nd_push_guardar(jsonb)', 'nd_push_borrar(text)', 'nd_comentar(uuid, text)',
    'nd_comentario_borrar(bigint)', 'nd_amigos()', 'nd_amigo(uuid, int)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- ───────────────────────── Fotos del décimo ─────────────────────────
-- Bucket privado nd-decimos; ruta <decimo_id>/<archivo>. Solo los miembros del décimo.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nd-decimos', 'nd-decimos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists nd_fotos_ver on storage.objects;
create policy nd_fotos_ver on storage.objects for select to authenticated
  using (bucket_id = 'nd-decimos' and public.nd_es_miembro(((storage.foldername(name))[1])::uuid, auth.uid()));
drop policy if exists nd_fotos_subir on storage.objects;
create policy nd_fotos_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'nd-decimos' and public.nd_es_creador(((storage.foldername(name))[1])::uuid, auth.uid()));
drop policy if exists nd_fotos_borrar on storage.objects;
create policy nd_fotos_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'nd-decimos' and public.nd_es_creador(((storage.foldername(name))[1])::uuid, auth.uid()));

revoke all on function public.nd_latido() from public;
grant execute on function public.nd_latido() to anon, authenticated;

-- Fechas de venta: estimación para los años sin ella; 2026 empezó el 29 de junio (confirmado).
update public.nd_sorteos set fecha_venta = public.nd_venta_estimada(anio) where fecha_venta is null;
update public.nd_sorteos set fecha_venta = date '2026-06-29', venta_confirmada = true where anio = 2026 and not venta_confirmada;
