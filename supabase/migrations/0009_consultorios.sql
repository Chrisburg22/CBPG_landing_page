-- Consultorios: dónde se atiende a cada paciente.
--
-- La doctora trabaja en varios consultorios y un mismo paciente puede ir a más
-- de uno, así que la relación paciente ↔ consultorio es muchos a muchos. La
-- lista de consultorios la mantiene ella desde el panel (no es una lista fija en
-- el código), por eso es una tabla y no un CHECK.
--
-- Cada cita y cada pago apuntan además a UN consultorio —el de ese día, el de
-- ese cobro—, porque saber que el paciente va a dos no dice dónde ocurrió esto.
-- Nulo en lo que ya existía: no se inventa un consultorio para el historial.

create table public.consultorios (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 1 and 80),
  -- Un consultorio que se cierra se desactiva, no se borra: citas, pagos y
  -- fichas viejas siguen apuntando a él y el historial tiene que seguir
  -- diciendo dónde pasó.
  activo boolean not null default true
);

-- Sin distinguir mayúsculas: «Centro» y «centro» son el mismo consultorio.
create unique index consultorios_nombre_unico on public.consultorios (lower(nombre));

alter table public.consultorios enable row level security;

-- Lo leen las dos cuentas (recepción lo necesita para agendar); solo la doctora
-- lo cambia. Sin política de DELETE a propósito, por lo de arriba.
create policy "consultorios: lectura admin"
  on public.consultorios for select using (privado.es_admin());
create policy "consultorios: alta solo doctora"
  on public.consultorios for insert with check (privado.es_doctora());
create policy "consultorios: actualizacion solo doctora"
  on public.consultorios for update using (privado.es_doctora());

grant select on public.consultorios to authenticated;
grant insert (nombre) on public.consultorios to authenticated;
grant update (nombre, activo) on public.consultorios to authenticated;

-- A qué consultorios va cada paciente.
create table public.paciente_consultorios (
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  consultorio_id uuid not null references public.consultorios(id),
  creado_en timestamptz not null default now(),
  primary key (paciente_id, consultorio_id)
);

create index paciente_consultorios_consultorio
  on public.paciente_consultorios (consultorio_id);

alter table public.paciente_consultorios enable row level security;

-- Solo la doctora: es parte de la ficha del paciente, y recepción no lee
-- `pacientes`. Recepción agenda eligiendo el consultorio a mano.
create policy "paciente_consultorios: lectura solo doctora"
  on public.paciente_consultorios for select using (privado.es_doctora());
create policy "paciente_consultorios: alta solo doctora"
  on public.paciente_consultorios for insert with check (privado.es_doctora());
create policy "paciente_consultorios: baja solo doctora"
  on public.paciente_consultorios for delete using (privado.es_doctora());

grant select on public.paciente_consultorios to authenticated;
grant insert (paciente_id, consultorio_id) on public.paciente_consultorios to authenticated;
grant delete on public.paciente_consultorios to authenticated;

-- Consultorio de cada cita y de cada pago. ON DELETE SET NULL por simetría con
-- el resto de referencias opcionales, aunque la interfaz nunca borra uno.
alter table public.citas
  add column consultorio_id uuid references public.consultorios(id) on delete set null;
alter table public.pagos
  add column consultorio_id uuid references public.consultorios(id) on delete set null;

create index citas_consultorio on public.citas (consultorio_id);
create index pagos_consultorio on public.pagos (consultorio_id);

-- Las dos tablas ya tienen GRANT por columna: la nueva hay que añadirla a mano.
grant insert (consultorio_id) on public.citas to authenticated;
grant update (consultorio_id) on public.citas to authenticated;
grant insert (consultorio_id) on public.pagos to authenticated;
grant update (consultorio_id) on public.pagos to authenticated;
