/**
 * Expediente clínico: historia, consentimientos y notas de evolución.
 *
 * Todo es dato de salud: los errores llevan solo el mensaje de la base, nunca el
 * contenido. Mismo patrón que `pacientes.ts` (cliente de sesión + RLS).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { armarSugerencias } from './historia-clinica';
import type {
  Consentimiento,
  Database,
  DatosHistoria,
  HistoriaClinica,
  NotaEvolucion,
  Parentesco,
} from './supabase/tipos';

type Cliente = SupabaseClient<Database>;

const PREFIJO_PNG = 'data:image/png;base64,';
const MAX_FIRMA = 300_000;
/** Un lienzo en blanco exporta ~1–2 KB; una firma real pesa bastante más. */
const MIN_FIRMA = 2_500;

/** Valida una firma que viene del navegador. `null` si no sirve. */
export function firmaValida(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  if (!valor.startsWith(PREFIJO_PNG)) return null;
  if (valor.length > MAX_FIRMA || valor.length < MIN_FIRMA) return null;
  if (!/^[A-Za-z0-9+/=]+$/.test(valor.slice(PREFIJO_PNG.length))) return null;
  return valor;
}

export async function obtenerHistoria(
  supabase: Cliente,
  pacienteId: string
): Promise<HistoriaClinica | null> {
  const { data, error } = await supabase
    .from('historias_clinicas')
    .select('*')
    .eq('paciente_id', pacienteId)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer la historia clínica: ${error.message}`);
  return data;
}

export async function guardarHistoria(
  supabase: Cliente,
  pacienteId: string,
  valores: {
    no_expediente: string;
    fecha: string;
    datos: DatosHistoria;
    firma_tutor?: string | null;
  }
): Promise<void> {
  const fila: Database['public']['Tables']['historias_clinicas']['Insert'] = {
    paciente_id: pacienteId,
    no_expediente: valores.no_expediente.slice(0, 40),
    fecha: valores.fecha,
    datos: valores.datos,
  };
  // Sin firma nueva se conserva la guardada: no se manda la columna.
  if (valores.firma_tutor) {
    fila.firma_tutor = valores.firma_tutor;
    fila.firmada_en = new Date().toISOString();
  }
  const { error } = await supabase
    .from('historias_clinicas')
    .upsert(fila, { onConflict: 'paciente_id' });
  if (error) throw new Error(`No se pudo guardar la historia clínica: ${error.message}`);
}

export async function listarConsentimientos(
  supabase: Cliente,
  pacienteId: string
): Promise<Consentimiento[]> {
  const { data, error } = await supabase
    .from('consentimientos')
    .select('*')
    .eq('paciente_id', pacienteId)
    .order('firmado_en', { ascending: false });
  if (error) throw new Error(`No se pudieron leer los consentimientos: ${error.message}`);
  return data ?? [];
}

export async function firmarConsentimiento(
  supabase: Cliente,
  datos: {
    paciente_id: string;
    version_texto: string;
    firmante_nombre: string;
    parentesco: Parentesco;
    autoriza_imagen: boolean;
    firma: string;
  }
): Promise<void> {
  const { error } = await supabase.from('consentimientos').insert(datos);
  if (error) throw new Error(`No se pudo guardar el consentimiento: ${error.message}`);
}

export async function listarNotas(supabase: Cliente, pacienteId: string): Promise<NotaEvolucion[]> {
  const { data, error } = await supabase
    .from('notas_evolucion')
    .select('*')
    .eq('paciente_id', pacienteId)
    .order('fecha', { ascending: false })
    .order('creado_en', { ascending: false });
  if (error) throw new Error(`No se pudieron leer las notas de evolución: ${error.message}`);
  return data ?? [];
}

export interface DatosNota {
  fecha: string;
  procedimientos: string;
  plan_proxima_cita: string;
  indicaciones: string;
}

const recortar = (n: DatosNota): DatosNota => ({
  fecha: n.fecha,
  procedimientos: n.procedimientos.slice(0, 4000),
  plan_proxima_cita: n.plan_proxima_cita.slice(0, 4000),
  indicaciones: n.indicaciones.slice(0, 4000),
});

export async function crearNota(supabase: Cliente, pacienteId: string, nota: DatosNota): Promise<void> {
  const { error } = await supabase
    .from('notas_evolucion')
    .insert({ paciente_id: pacienteId, ...recortar(nota) });
  if (error) throw new Error(`No se pudo guardar la nota: ${error.message}`);
}

export async function actualizarNota(supabase: Cliente, id: string, nota: DatosNota): Promise<void> {
  const { error } = await supabase.from('notas_evolucion').update(recortar(nota)).eq('id', id);
  if (error) throw new Error(`No se pudo actualizar la nota: ${error.message}`);
}

export async function borrarNota(supabase: Cliente, id: string): Promise<void> {
  const { error } = await supabase.from('notas_evolucion').delete().eq('id', id);
  if (error) throw new Error(`No se pudo borrar la nota: ${error.message}`);
}

export interface ResumenExpediente {
  historia: { campos: number; firmada: boolean; fecha: string } | null;
  /** Último consentimiento firmado, sin la imagen de la firma (pesa mucho). */
  consentimiento: { firmado_en: string; firmante_nombre: string; version_texto: string } | null;
  notas: number;
  ultimaNota: string | null;
}

/** Lo justo para la ficha: nunca trae firmas ni textos clínicos completos. */
export async function resumenExpediente(
  supabase: Cliente,
  pacienteId: string
): Promise<ResumenExpediente> {
  const [h, c, n] = await Promise.all([
    supabase
      .from('historias_clinicas')
      .select('datos, firmada_en, fecha')
      .eq('paciente_id', pacienteId)
      .maybeSingle(),
    supabase
      .from('consentimientos')
      .select('firmado_en, firmante_nombre, version_texto')
      .eq('paciente_id', pacienteId)
      .order('firmado_en', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('notas_evolucion')
      .select('fecha', { count: 'exact' })
      .eq('paciente_id', pacienteId)
      .order('fecha', { ascending: false })
      .limit(1),
  ]);
  if (h.error) throw new Error(`No se pudo leer el expediente: ${h.error.message}`);
  if (c.error) throw new Error(`No se pudo leer el expediente: ${c.error.message}`);
  if (n.error) throw new Error(`No se pudo leer el expediente: ${n.error.message}`);

  const respondidos = h.data
    ? Object.values(h.data.datos).filter((v) => typeof v === 'string' && v !== '').length
    : 0;
  return {
    historia: h.data
      ? { campos: respondidos, firmada: !!h.data.firmada_en, fecha: h.data.fecha }
      : null,
    consentimiento: c.data ?? null,
    notas: n.count ?? 0,
    ultimaNota: n.data?.[0]?.fecha ?? null,
  };
}

/**
 * Sugerencias para «Dr. que lo remite», colonia y municipio: lo que ya se capturó
 * en otras historias. Solo lee `datos`; nada de esto sale del servidor.
 */
export async function sugerenciasHistoria(
  supabase: Cliente
): Promise<ReturnType<typeof armarSugerencias>> {
  const { data, error } = await supabase
    .from('historias_clinicas')
    .select('datos')
    .order('actualizado_en', { ascending: false })
    .limit(500);
  if (error) throw new Error(`No se pudieron leer las sugerencias: ${error.message}`);
  return armarSugerencias((data ?? []).map((f) => f.datos));
}
