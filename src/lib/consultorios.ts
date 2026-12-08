import type { SupabaseClient } from '@supabase/supabase-js';
import type { Consultorio, Database } from './supabase/tipos';

type Cliente = SupabaseClient<Database>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Un id que no es UUID no puede existir: evita mandar basura a Postgres. */
export function esIdConsultorio(valor: unknown): valor is string {
  return typeof valor === 'string' && UUID.test(valor);
}

/** Quita espacios sobrantes y recorta al límite de la columna (80). */
export function limpiarNombre(bruto: string): string {
  return bruto.replace(/\s+/g, ' ').trim().slice(0, 80);
}

/**
 * Todos los consultorios, activos primero y por nombre.
 *
 * `soloActivos` es para los selectores de alta (cita, pago, ficha): no se
 * ofrece un consultorio cerrado. Los listados y las etiquetas usan la lista
 * completa, porque el historial puede apuntar a uno desactivado.
 */
export async function listar(
  supabase: Cliente,
  opciones: { soloActivos?: boolean } = {}
): Promise<Consultorio[]> {
  let consulta = supabase
    .from('consultorios')
    .select('*')
    .order('activo', { ascending: false })
    .order('nombre', { ascending: true });
  if (opciones.soloActivos) consulta = consulta.eq('activo', true);
  const { data, error } = await consulta;
  if (error) throw new Error(`No se pudieron cargar los consultorios: ${error.message}`);
  return (data ?? []) as Consultorio[];
}

/** id → nombre, para pintar etiquetas sin un join por cada fila. */
export function nombresPorId(consultorios: Consultorio[]): Map<string, string> {
  return new Map(consultorios.map((c) => [c.id, c.nombre]));
}

export async function crear(supabase: Cliente, nombre: string): Promise<void> {
  const { error } = await supabase.from('consultorios').insert({ nombre });
  if (error) {
    // 23505: unique_violation sobre lower(nombre).
    if (error.code === '23505') throw new Error('Ya existe un consultorio con ese nombre.');
    throw new Error(`No se pudo crear el consultorio: ${error.message}`);
  }
}

export async function renombrar(supabase: Cliente, id: string, nombre: string): Promise<void> {
  const { error } = await supabase.from('consultorios').update({ nombre }).eq('id', id);
  if (error) {
    if (error.code === '23505') throw new Error('Ya existe un consultorio con ese nombre.');
    throw new Error(`No se pudo renombrar el consultorio: ${error.message}`);
  }
}

export async function cambiarActivo(supabase: Cliente, id: string, activo: boolean): Promise<void> {
  const { error } = await supabase.from('consultorios').update({ activo }).eq('id', id);
  if (error) throw new Error(`No se pudo cambiar el consultorio: ${error.message}`);
}

/** Ids de los consultorios a los que va un paciente. */
export async function deLosPacientes(
  supabase: Cliente,
  pacienteIds: string[]
): Promise<Map<string, string[]>> {
  const mapa = new Map<string, string[]>();
  if (pacienteIds.length === 0) return mapa;
  const { data, error } = await supabase
    .from('paciente_consultorios')
    .select('paciente_id, consultorio_id')
    .in('paciente_id', pacienteIds);
  if (error) throw new Error(`No se pudieron cargar los consultorios: ${error.message}`);
  for (const fila of data ?? []) {
    const lista = mapa.get(fila.paciente_id) ?? [];
    lista.push(fila.consultorio_id);
    mapa.set(fila.paciente_id, lista);
  }
  return mapa;
}

export async function deUnPaciente(supabase: Cliente, pacienteId: string): Promise<string[]> {
  return (await deLosPacientes(supabase, [pacienteId])).get(pacienteId) ?? [];
}

/** Pacientes que van a un consultorio, para filtrar el listado. */
export async function pacientesEn(supabase: Cliente, consultorioId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('paciente_consultorios')
    .select('paciente_id')
    .eq('consultorio_id', consultorioId)
    .limit(5000);
  if (error) throw new Error(`No se pudo filtrar por consultorio: ${error.message}`);
  return (data ?? []).map((f) => f.paciente_id);
}

/**
 * Deja al paciente asignado exactamente a `ids`.
 *
 * No hay transacción en PostgREST: primero se agregan los que faltan y después
 * se quitan los que sobran, así un fallo a medias deja al paciente con de más
 * (visible y corregible) y nunca sin ninguno.
 */
export async function asignar(supabase: Cliente, pacienteId: string, ids: string[]): Promise<void> {
  const deseados = [...new Set(ids.filter(esIdConsultorio))];
  const actuales = await deUnPaciente(supabase, pacienteId);

  const nuevos = deseados.filter((id) => !actuales.includes(id));
  if (nuevos.length > 0) {
    const { error } = await supabase
      .from('paciente_consultorios')
      .insert(nuevos.map((consultorio_id) => ({ paciente_id: pacienteId, consultorio_id })));
    if (error) throw new Error(`No se pudo asignar el consultorio: ${error.message}`);
  }

  const sobran = actuales.filter((id) => !deseados.includes(id));
  if (sobran.length > 0) {
    const { error } = await supabase
      .from('paciente_consultorios')
      .delete()
      .eq('paciente_id', pacienteId)
      .in('consultorio_id', sobran);
    if (error) throw new Error(`No se pudo quitar el consultorio: ${error.message}`);
  }
}

/** Lo que llega de un `<select name="consultorio">`: un id válido o `null`. */
export function aConsultorioOpcional(bruto: FormDataEntryValue | null): string | null {
  const valor = String(bruto ?? '');
  return esIdConsultorio(valor) ? valor : null;
}

/**
 * `asignar` para cuando la ficha ya existe: no lanza, devuelve si salió bien. Así
 * un fallo aquí no hace parecer que la ficha no se creó, y reintentar no la
 * duplica; quien llama manda a la ficha con un aviso.
 */
export async function asignarSinFallar(
  supabase: Cliente,
  pacienteId: string,
  ids: string[]
): Promise<boolean> {
  try {
    await asignar(supabase, pacienteId, ids);
    return true;
  } catch (e) {
    console.error('[admin] consultorios del paciente:', e instanceof Error ? e.message : 'desconocido');
    return false;
  }
}

/** Lo que se cuenta de cada consultorio en el módulo. */
export interface ResumenConsultorio {
  pacientes: number;
  /** Citas programadas o confirmadas de ahora en adelante. */
  citasProximas: number;
  /** Cobrado en el periodo, en pesos. */
  cobrado: number;
}

/**
 * Pacientes, citas próximas y cobrado del periodo de TODOS los consultorios en
 * tres consultas, en vez de tres por tarjeta. El volumen de un consultorio
 * cabe de sobra en un `limit`; si algún día no, esto es lo primero que migra a
 * una vista SQL.
 *
 * `desde` y `hasta` son días 'AAAA-MM-DD' (`pagos.pagado_el` es `date`).
 */
export async function resumenes(
  supabase: Cliente,
  periodo: { desde: string; hasta: string }
): Promise<Map<string, ResumenConsultorio>> {
  const [vinculos, citas, pagos] = await Promise.all([
    supabase.from('paciente_consultorios').select('consultorio_id').limit(5000),
    supabase
      .from('citas')
      .select('consultorio_id')
      .not('consultorio_id', 'is', null)
      .in('estado', ['programada', 'confirmada'])
      .gte('inicia_en', new Date().toISOString())
      .limit(5000),
    supabase
      .from('pagos')
      .select('consultorio_id, monto')
      .not('consultorio_id', 'is', null)
      .gte('pagado_el', periodo.desde)
      .lte('pagado_el', periodo.hasta)
      .limit(5000),
  ]);
  for (const { error } of [vinculos, citas, pagos]) {
    if (error) throw new Error(`No se pudo resumir los consultorios: ${error.message}`);
  }

  const mapa = new Map<string, ResumenConsultorio>();
  const de = (id: string) => {
    let r = mapa.get(id);
    if (!r) mapa.set(id, (r = { pacientes: 0, citasProximas: 0, cobrado: 0 }));
    return r;
  };
  for (const f of vinculos.data ?? []) de(f.consultorio_id).pacientes += 1;
  for (const f of citas.data ?? []) if (f.consultorio_id) de(f.consultorio_id).citasProximas += 1;
  // Centavos enteros: sumar flotantes de dinero acumula error.
  const centavos = new Map<string, number>();
  for (const f of pagos.data ?? []) {
    if (!f.consultorio_id) continue;
    centavos.set(f.consultorio_id, (centavos.get(f.consultorio_id) ?? 0) + Math.round(Number(f.monto) * 100));
  }
  for (const [id, c] of centavos) de(id).cobrado = c / 100;
  return mapa;
}

export async function obtener(supabase: Cliente, id: string): Promise<Consultorio | null> {
  const { data, error } = await supabase.from('consultorios').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(`No se pudo cargar el consultorio: ${error.message}`);
  return (data ?? null) as Consultorio | null;
}
