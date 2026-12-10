import type { APIRoute } from 'astro';
import { ocupacionDelDia } from '@/lib/ocupacion';

export const prerender = false;

/**
 * Los huecos ocupados de un día, para la franja de ocupación del formulario de
 * cita.
 *
 * GET y de solo lectura: no escribe nada, así que no le hace falta la defensa de
 * `checkOrigin`, que cubre formularios. Pasa por el middleware como el resto de
 * /admin, con la sesión y RLS de quien pregunta.
 *
 * Junta las citas del panel con los eventos del calendario compartido de Google
 * (ver `src/lib/ocupacion.ts`). Devuelve minutos desde medianoche en hora de
 * México y el origen de cada hueco, nada más: ni nombres, ni teléfonos, ni
 * títulos de eventos. La franja solo necesita saber qué está ocupado.
 */
export const GET: APIRoute = async ({ url, locals }) => {
  const dia = url.searchParams.get('dia') ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) {
    return new Response(JSON.stringify({ error: 'dia' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  try {
    const { ocupado, google } = await ocupacionDelDia(locals.supabase, dia);
    return new Response(JSON.stringify({ ocupado, googleError: google !== '' }), {
      headers: { 'content-type': 'application/json', 'cache-control': 'private, no-store' },
    });
  } catch (e) {
    console.error('[admin] ocupación:', e instanceof Error ? e.message : 'desconocido');
    return new Response(JSON.stringify({ error: 'carga' }), {
      status: 502,
      headers: { 'content-type': 'application/json' },
    });
  }
};
