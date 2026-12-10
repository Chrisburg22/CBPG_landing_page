import { limitesDelRango } from '@/lib/tiempo';
import { ErrorGoogle, listarEventos, type Buscador, type EventoCalendario } from './calendario';
import { guardarUltimoError, hayCredenciales, sesionValida } from './almacen';

/**
 * Leer el calendario compartido para la agenda.
 *
 * Misma regla que `sincronizar.ts`, al revés: **la agenda del panel nunca deja
 * de cargar porque Google falle o tarde**. Esto no lanza; devuelve lo que pudo
 * leer y, si algo salió mal, un motivo para enseñarlo discretamente.
 */

export interface Lectura {
  eventos: EventoCalendario[];
  /** `true` si hay un calendario conectado del que leer. */
  conectado: boolean;
  /** Motivo legible si la lectura falló. Vacío si salió bien o no hay conexión. */
  error: string;
}

/**
 * Lo que la página está dispuesta a esperar a Google. La agenda carga en
 * paralelo con Supabase, así que esto solo pesa si Google es el más lento; si
 * se pasa, la agenda sale igual, sin los eventos de Google y con un aviso.
 */
const ESPERA_MS = 4_000;

function conLimite(buscar: Buscador): Buscador {
  return ((url: string | URL | Request, opciones?: RequestInit) =>
    buscar(url, { ...opciones, signal: AbortSignal.timeout(ESPERA_MS) })) as Buscador;
}

/** Los eventos del calendario conectado entre dos días mexicanos, ambos incluidos. */
export async function eventosDelCalendario(
  primerDia: string,
  ultimoDia: string,
  buscar: Buscador = fetch
): Promise<Lectura> {
  // Sin credenciales ni siquiera se lee la fila de la integración.
  if (!hayCredenciales()) return { eventos: [], conectado: false, error: '' };
  const limitado = conLimite(buscar);
  try {
    const sesion = await sesionValida(limitado);
    if (!sesion) return { eventos: [], conectado: false, error: '' };

    const { desde, hasta } = limitesDelRango(primerDia, ultimoDia);
    const eventos = await listarEventos(limitado, {
      token: sesion.token,
      calendarioId: sesion.calendarioId,
      desde,
      hasta,
    });
    return { eventos, conectado: true, error: '' };
  } catch (e) {
    // Ni títulos ni ids al registro: solo el motivo técnico.
    const mensaje =
      e instanceof ErrorGoogle && e.estado === 0
        ? 'Google no respondió a tiempo'
        : e instanceof Error
          ? e.message
          : 'Error desconocido';
    console.error('[google] no se pudo leer el calendario:', mensaje);
    if (e instanceof ErrorGoogle && e.reautenticar) {
      await guardarUltimoError(`${mensaje}. Vuelve a conectar el calendario.`);
    }
    return { eventos: [], conectado: true, error: mensaje };
  }
}
