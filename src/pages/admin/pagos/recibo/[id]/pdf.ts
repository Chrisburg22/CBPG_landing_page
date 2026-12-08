import type { APIRoute } from 'astro';
import { folioDePago, obtenerPago } from '@/lib/pagos';
import { generarReciboPdf } from '@/lib/recibo-pdf';
import { dinero, fechaLarga } from '@/lib/formato';
import { doctor } from '@/config/site';
import { ETIQUETA_METODO_PAGO, ETIQUETA_TIPO_PAGO } from '@/lib/supabase/tipos';

export const prerender = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * El recibo como PDF, para compartirlo o descargarlo.
 *
 * Pasa por el middleware como el resto de /admin y lee con la sesión de quien
 * pregunta: RLS decide si el pago existe para esa persona. Responde en línea
 * (`inline`) para que el navegador lo abra en su visor, que ya trae imprimir y
 * descargar; `?descargar=1` lo fuerza como archivo. Nunca se cachea: el recibo
 * lleva el nombre de un paciente.
 */
export const GET: APIRoute = async ({ params, url, locals }) => {
  const id = params.id ?? '';
  if (!UUID.test(id)) return new Response('Recibo no encontrado', { status: 404 });

  try {
    const pago = await obtenerPago(locals.supabase, id);
    if (!pago) return new Response('Recibo no encontrado', { status: 404 });

    const folio = folioDePago(pago);
    const pdf = generarReciboPdf({
      consulta: `Dra. ${doctor.name}`,
      especialidad: doctor.specialty,
      telefono: doctor.phone,
      horario: doctor.schedule,
      folio,
      fecha: fechaLarga(pago.pagado_el),
      paciente: pago.pacientes?.nombre ?? 'Paciente',
      tratamiento: pago.pacientes?.tratamiento ?? null,
      concepto: pago.concepto || ETIQUETA_TIPO_PAGO[pago.tipo],
      tipo: ETIQUETA_TIPO_PAGO[pago.tipo],
      metodo: ETIQUETA_METODO_PAGO[pago.metodo],
      importe: dinero(pago.monto),
      nota: pago.nota,
    });

    const modo = url.searchParams.get('descargar') === '1' ? 'attachment' : 'inline';
    return new Response(pdf, {
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': `${modo}; filename="Recibo-${folio}.pdf"`,
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
      },
    });
  } catch (e) {
    console.error('[admin] no se pudo generar el PDF del recibo:', e instanceof Error ? e.message : 'desconocido');
    return new Response('No pudimos generar el recibo', { status: 502 });
  }
};
