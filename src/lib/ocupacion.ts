import type { SupabaseClient } from '@supabase/supabase-js';
import { ETIQUETA_TIPO_CITA, type Cita, type Database } from '@/lib/supabase/tipos';
import { listarDelDia, listarEntre } from '@/lib/citas';
import { diaEnMexico, lunesDeLaSemana, partesEnMexico, sumarDias } from '@/lib/tiempo';
import { ajenos, tramoDelDia } from '@/lib/google/externos';
import { eventosDelCalendario } from '@/lib/google/lectura';

/**
 * Qué hay agendado, para el calendario del formulario de cita: lo de un día con
 * detalle y lo de un mes en cuentas.
 *
 * Junta dos fuentes leídas EN PARALELO: las citas del panel (Supabase) y los
 * eventos del calendario compartido de Google que no son citas del panel. Si
 * falla Supabase, lanza (sin citas, el calendario mentiría); si falla Google,
 * devuelve lo del panel y `google` dice el motivo.
 *
 * Lleva títulos —nombre del paciente y tipo, o el título del evento— porque es
 * lo que la doctora y recepción ya ven en la agenda; nunca notas, teléfonos ni
 * descripciones. Los eventos privados de Google llegan como «Ocupado».
 */

export interface Hueco {
  /** Minutos desde medianoche, hora de México. */
  inicio: number;
  fin: number;
  /** De dónde sale: una cita del panel o un evento del calendario compartido. */
  origen: 'cita' | 'google';
  /** Lo que se enseña: «Control · Ana» o el título del evento de Google. */
  titulo: string;
  /** `false` si en Google está marcado «Disponible»: se ve, pero no ocupa. */
  ocupa: boolean;
  /** Todo el día (solo eventos de Google). */
  todoElDia: boolean;
}

type Cliente = SupabaseClient<Database>;

const vivas = (citas: Cita[]) => citas.filter((c) => c.estado !== 'cancelada');

function huecoDeCita(c: Cita): Hueco {
  const { hora, minuto } = partesEnMexico(new Date(c.inicia_en));
  const inicio = hora * 60 + minuto;
  return {
    inicio,
    fin: inicio + c.duracion_min,
    origen: 'cita',
    titulo: `${ETIQUETA_TIPO_CITA[c.tipo]} · ${c.nombre_contacto}`,
    ocupa: true,
    todoElDia: false,
  };
}

export async function ocupacionDelDia(
  supabase: Cliente,
  dia: string
): Promise<{ ocupado: Hueco[]; google: string }> {
  const [citas, lectura] = await Promise.all([
    listarDelDia(supabase, dia),
    eventosDelCalendario(dia, dia),
  ]);

  const deGoogle: Hueco[] = [];
  for (const e of ajenos(lectura.eventos, citas.map((c) => c.google_evento_id))) {
    const tramo = tramoDelDia(e, dia);
    if (!tramo) continue;
    deGoogle.push({
      ...tramo,
      origen: 'google',
      titulo: e.titulo || 'Ocupado',
      ocupa: e.ocupa,
      todoElDia: e.todoElDia,
    });
  }

  const ocupado = [...vivas(citas).map(huecoDeCita), ...deGoogle].sort(
    (a, b) => a.inicio - b.inicio || a.fin - b.fin
  );
  return { ocupado, google: lectura.error };
}

/**
 * Las seis semanas que dibuja el calendario para ese mes (de lunes a domingo),
 * igual que la rejilla del selector: así también los días grises de los meses
 * vecinos llevan su marca.
 */
export function rejillaDelMes(mes: string): { primerDia: string; ultimoDia: string } {
  const primerDia = lunesDeLaSemana(`${mes}-01`);
  return { primerDia, ultimoDia: sumarDias(primerDia, 41) };
}

/** Cuántas citas y cuántos eventos de Google hay cada día del mes visible. */
export async function resumenDelMes(
  supabase: Cliente,
  mes: string
): Promise<{ dias: Record<string, { citas: number; google: number }>; google: string }> {
  const { primerDia, ultimoDia } = rejillaDelMes(mes);
  const [citas, lectura] = await Promise.all([
    listarEntre(supabase, primerDia, ultimoDia),
    eventosDelCalendario(primerDia, ultimoDia),
  ]);

  const dias: Record<string, { citas: number; google: number }> = {};
  const de = (d: string) => (dias[d] ??= { citas: 0, google: 0 });

  for (const c of vivas(citas)) de(diaEnMexico(c.inicia_en)).citas += 1;

  const externos = ajenos(lectura.eventos, citas.map((c) => c.google_evento_id));
  for (let d = primerDia; d <= ultimoDia; d = sumarDias(d, 1)) {
    for (const e of externos) if (tramoDelDia(e, d)) de(d).google += 1;
  }

  return { dias, google: lectura.error };
}
