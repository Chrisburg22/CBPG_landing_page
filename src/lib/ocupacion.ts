import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/tipos';
import { listarDelDia } from '@/lib/citas';
import { partesEnMexico } from '@/lib/tiempo';
import { ajenos, ocupacionDeEventos } from '@/lib/google/externos';
import { eventosDelCalendario } from '@/lib/google/lectura';

export interface Hueco {
  /** Minutos desde medianoche, hora de México. */
  inicio: number;
  fin: number;
  /** De dónde sale: una cita del panel o un evento del calendario compartido. */
  origen: 'cita' | 'google';
}

/**
 * Lo ocupado de un día: citas vivas del panel + eventos del calendario
 * compartido que no son citas del panel.
 *
 * Las dos lecturas van en paralelo. Si la de citas falla, esto lanza (sin citas
 * la franja mentiría); si falla la de Google, se devuelve lo del panel y
 * `google` dice el motivo.
 *
 * Solo minutos y origen: ni nombres ni títulos. La franja no necesita más.
 */
export async function ocupacionDelDia(
  supabase: SupabaseClient<Database>,
  dia: string
): Promise<{ ocupado: Hueco[]; google: string }> {
  const [citas, lectura] = await Promise.all([
    listarDelDia(supabase, dia),
    eventosDelCalendario(dia, dia),
  ]);

  const deCitas: Hueco[] = citas
    .filter((c) => c.estado !== 'cancelada')
    .map((c) => {
      const { hora, minuto } = partesEnMexico(new Date(c.inicia_en));
      const inicio = hora * 60 + minuto;
      return { inicio, fin: inicio + c.duracion_min, origen: 'cita' as const };
    });

  const deGoogle: Hueco[] = ocupacionDeEventos(
    ajenos(lectura.eventos, citas.map((c) => c.google_evento_id)),
    dia
  ).map((t) => ({ ...t, origen: 'google' as const }));

  return { ocupado: [...deCitas, ...deGoogle], google: lectura.error };
}
