-- Un tercer tipo de cita: «extraoficial».
--
-- Para lo que la doctora atiende fuera del flujo normal de valoración y
-- control (un favor, una revisión rápida, alguien que pasa sin cita formal).
-- Es un CHECK sobre texto y no un enum: ampliarlo no bloquea la tabla.
--
-- El CHECK de `tipo` se declaró en línea en 0007, sin nombre. Se busca por su
-- definición en vez de suponer el nombre que Postgres le dio.

do $$
declare
  restriccion text;
begin
  for restriccion in
    select conname
    from pg_constraint
    where conrelid = 'public.citas'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%valoracion%'
  loop
    execute format('alter table public.citas drop constraint %I', restriccion);
  end loop;
end $$;

alter table public.citas
  add constraint citas_tipo_check
  check (tipo = any (array['valoracion', 'control', 'extraoficial']));
