-- Expediente clínico: historia clínica, consentimiento informado y notas de
-- evolución de ortodoncia.
--
-- Son los tres papeles que la doctora llenaba a mano (el cuarto, las
-- indicaciones al paciente, es texto fijo del consultorio y vive en
-- `src/config/indicaciones.ts`: no hay nada que guardar por paciente).
--
-- TODO ESTO ES DATO DE SALUD. Misma regla que `pacientes.notas`: nunca a logs,
-- nunca a una URL, nunca con set:html. Y solo la doctora lo toca: la
-- recepcionista no lee `pacientes`, así que tampoco lee su expediente. La
-- separación está en RLS, no en la interfaz.
--
-- Las tres tablas cuelgan de `pacientes` con ON DELETE CASCADE: si algún día se
-- borra un paciente por una petición de supresión de datos, su expediente se va
-- con él en vez de quedar huérfano.

-- ---------------------------------------------------------------------------
-- Historia clínica: una por paciente.
--
-- Los ~70 campos del formulario van en un `jsonb` y no en columnas. Son
-- respuestas de un cuestionario que la doctora puede querer ajustar (una opción
-- nueva, un campo más) y que nunca se consultan por columna: se leen y se
-- escriben enteros. La forma la valida `src/lib/historia-clinica.ts`; aquí solo
-- se exige que sea un objeto y que no crezca sin límite.
-- ---------------------------------------------------------------------------

create table public.historias_clinicas (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),

  -- UNIQUE: una sola historia por paciente. Guardar dos veces es actualizar.
  paciente_id uuid not null unique references public.pacientes(id) on delete cascade,

  no_expediente text not null default '' check (char_length(no_expediente) <= 40),
  fecha date not null default current_date,

  datos jsonb not null default '{}'::jsonb
    check (jsonb_typeof(datos) = 'object' and octet_length(datos::text) <= 65536),

  -- Firma del padre/madre/tutor al pie de la historia, como PNG en data-URL.
  -- Opcional: la historia se puede llenar sin que nadie firme todavía.
  firma_tutor text
    check (
      firma_tutor is null
      or (firma_tutor like 'data:image/png;base64,%' and char_length(firma_tutor) <= 300000)
    ),
  firmada_en timestamptz
);

create trigger historias_clinicas_tocar_actualizado_en
  before update on public.historias_clinicas
  for each row execute function public.tocar_actualizado_en();

alter table public.historias_clinicas enable row level security;

-- Sin política de DELETE: una historia no se borra, se corrige.
create policy "historias_clinicas: lectura solo doctora"
  on public.historias_clinicas for select using (privado.es_doctora());
create policy "historias_clinicas: alta solo doctora"
  on public.historias_clinicas for insert with check (privado.es_doctora());
create policy "historias_clinicas: actualizacion solo doctora"
  on public.historias_clinicas for update using (privado.es_doctora());

grant select on public.historias_clinicas to authenticated;
grant insert (paciente_id, no_expediente, fecha, datos, firma_tutor, firmada_en)
  on public.historias_clinicas to authenticated;
grant update (no_expediente, fecha, datos, firma_tutor, firmada_en)
  on public.historias_clinicas to authenticated;

-- ---------------------------------------------------------------------------
-- Consentimiento informado.
--
-- Es evidencia de que alguien aceptó una redacción concreta en una fecha, así
-- que NO se edita ni se borra: sin política de UPDATE ni de DELETE y sin GRANT
-- de ninguno de los dos. Si hay que firmar otra vez (cambió el texto, o el
-- paciente cumplió la mayoría de edad), se inserta otra fila y el panel enseña la
-- más reciente.
--
-- `version_texto` dice QUÉ redacción se firmó: el texto vive en
-- `src/config/consentimiento.ts` y cuando cambie, la versión sube. Sin esto, un
-- consentimiento firmado en 2026 pasaría a «decir» lo que diga el texto de 2028.
-- ---------------------------------------------------------------------------

create table public.consentimientos (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),

  paciente_id uuid not null references public.pacientes(id) on delete cascade,

  version_texto text not null check (char_length(version_texto) between 1 and 20),
  firmante_nombre text not null check (char_length(firmante_nombre) between 1 and 120),
  parentesco text not null
    check (parentesco = any (array['paciente', 'madre', 'padre', 'tutor'])),

  -- El texto incluye la autorización de usar fotografías, radiografías y modelos
  -- con fines académicos. Se guarda aparte porque es lo único que el firmante
  -- podría querer aceptar o no.
  autoriza_imagen boolean not null default false,

  firma text not null
    check (firma like 'data:image/png;base64,%' and char_length(firma) <= 300000),
  firmado_en timestamptz not null default now()
);

create index consentimientos_paciente on public.consentimientos (paciente_id, firmado_en desc);

alter table public.consentimientos enable row level security;

create policy "consentimientos: lectura solo doctora"
  on public.consentimientos for select using (privado.es_doctora());
create policy "consentimientos: alta solo doctora"
  on public.consentimientos for insert with check (privado.es_doctora());

grant select on public.consentimientos to authenticated;
grant insert (paciente_id, version_texto, firmante_nombre, parentesco, autoriza_imagen, firma)
  on public.consentimientos to authenticated;

-- ---------------------------------------------------------------------------
-- Notas de evolución: una fila por cita atendida.
--
-- Las cuatro columnas son las del papel: fecha, procedimientos realizados, plan
-- para la próxima cita e indicaciones al paciente. A diferencia del consentimiento
-- sí se pueden corregir y borrar: son apuntes de trabajo y un error de dedo no
-- debe quedarse para siempre.
-- ---------------------------------------------------------------------------

create table public.notas_evolucion (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),

  paciente_id uuid not null references public.pacientes(id) on delete cascade,

  fecha date not null default current_date,
  procedimientos text not null default '' check (char_length(procedimientos) <= 4000),
  plan_proxima_cita text not null default '' check (char_length(plan_proxima_cita) <= 4000),
  indicaciones text not null default '' check (char_length(indicaciones) <= 4000)
);

create index notas_evolucion_paciente on public.notas_evolucion (paciente_id, fecha desc);

create trigger notas_evolucion_tocar_actualizado_en
  before update on public.notas_evolucion
  for each row execute function public.tocar_actualizado_en();

alter table public.notas_evolucion enable row level security;

create policy "notas_evolucion: lectura solo doctora"
  on public.notas_evolucion for select using (privado.es_doctora());
create policy "notas_evolucion: alta solo doctora"
  on public.notas_evolucion for insert with check (privado.es_doctora());
create policy "notas_evolucion: actualizacion solo doctora"
  on public.notas_evolucion for update using (privado.es_doctora());
create policy "notas_evolucion: baja solo doctora"
  on public.notas_evolucion for delete using (privado.es_doctora());

grant select on public.notas_evolucion to authenticated;
grant insert (paciente_id, fecha, procedimientos, plan_proxima_cita, indicaciones)
  on public.notas_evolucion to authenticated;
grant update (fecha, procedimientos, plan_proxima_cita, indicaciones)
  on public.notas_evolucion to authenticated;
grant delete on public.notas_evolucion to authenticated;
