import type { APIRoute } from 'astro';
import { ocupacionDelDia, resumenDelMes } from '@/lib/ocupacion';

export const prerender = false;

/**
 * Lo agendado, para el calendario del formulario de cita.
 *
 * - `?dia=AAAA-MM-DD`: lo de ese día con hora y título (citas del panel y
 *   eventos del calendario compartido de Google), para la franja de ocupación,
 *   las horas marcadas y la lista «Agendado ese día».
 * - `?mes=AAAA-MM`: cuántas cosas hay cada día de las seis semanas que dibuja
 *   el calendario, para los puntos de los días.
 *
 * GET y de solo lectura: no escribe nada, así que no le hace falta la defensa de
 * `checkOrigin`, que cubre formularios. Pasa por el middleware como el resto de
 * /admin, con la sesión y RLS de quien pregunta. Ver `src/lib/ocupacion.ts`
 * para qué datos salen y cuáles no.
 */
const JSON_PRIVADO = { 'content-type': 'application/json', 'cache-control': 'private, no-store' };

export const GET: APIRoute = async ({ url, locals }) => {
  const dia = url.searchParams.get('dia') ?? '';
  const mes = url.searchParams.get('mes') ?? '';
  const esDia = /^\d{4}-\d{2}-\d{2}$/.test(dia);
  const esMes = /^\d{4}-(0[1-9]|1[0-2])$/.test(mes);
  if (!esDia && !esMes) {
    return new Response(JSON.stringify({ error: 'dia' }), { status: 400, headers: JSON_PRIVADO });
  }

  try {
    if (esMes) {
      const { dias, google } = await resumenDelMes(locals.supabase, mes);
      return new Response(JSON.stringify({ dias, googleError: google !== '' }), { headers: JSON_PRIVADO });
    }
    const { ocupado, google } = await ocupacionDelDia(locals.supabase, dia);
    return new Response(JSON.stringify({ ocupado, googleError: google !== '' }), { headers: JSON_PRIVADO });
  } catch (e) {
    console.error('[admin] ocupación:', e instanceof Error ? e.message : 'desconocido');
    return new Response(JSON.stringify({ error: 'carga' }), { status: 502, headers: JSON_PRIVADO });
  }
};
