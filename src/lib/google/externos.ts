// Importaciones RELATIVAS y no con el alias `@/`, como en `plan.ts`: este
// módulo también lo carga `e2e/google.spec.ts`, que corre en Node sin el
// resolvedor de Astro.
import { APERTURA, CIERRE, cierreDe } from '../horario';
import { limitesDelDia } from '../tiempo';
import type { EventoCalendario } from './calendario';

/**
 * Lo que hay en el calendario compartido y no salió del panel, puesto en la
 * agenda: comidas, congresos, días libres o citas que la doctora apuntó
 * directamente en Google.
 *
 * Todo aquí es puro —sin red ni base de datos— porque es donde un error no se
 * ve hasta que dos pacientes llegan a la misma hora.
 */

const MINUTOS_DIA = 24 * 60;

/**
 * Quita los eventos que ya son citas del panel.
 *
 * Dos señales, porque cada una cubre un hueco de la otra: la marca de origen
 * solo la llevan los eventos creados desde que existe, y el id guardado en la
 * cita solo está si la sincronización llegó a anotarlo.
 */
export function ajenos(
  eventos: EventoCalendario[],
  idsDeCitas: Iterable<string>
): EventoCalendario[] {
  const propios = new Set([...idsDeCitas].filter(Boolean));
  return eventos.filter((e) => !e.delPanel && !propios.has(e.id));
}

/**
 * Qué parte de ese día mexicano ocupa el evento, en minutos desde medianoche.
 * `null` si no lo toca.
 *
 * Por diferencia de instantes y no leyendo la hora de pared: un evento que
 * empieza la víspera o acaba al día siguiente se recorta a este día sin
 * casos especiales.
 */
export function tramoDelDia(
  evento: Pick<EventoCalendario, 'todoElDia' | 'desde' | 'hasta'>,
  dia: string
): { inicio: number; fin: number } | null {
  if (evento.todoElDia) {
    // Fechas de calendario, fin exclusivo: un evento del 10 tiene hasta = 11.
    return evento.desde <= dia && dia < evento.hasta ? { inicio: 0, fin: MINUTOS_DIA } : null;
  }

  const medianoche = new Date(limitesDelDia(dia).desde).getTime();
  const inicio = Math.round((new Date(evento.desde).getTime() - medianoche) / 60_000);
  const fin = Math.round((new Date(evento.hasta).getTime() - medianoche) / 60_000);
  if (Number.isNaN(inicio) || Number.isNaN(fin)) return null;

  const desde = Math.max(0, inicio);
  const hasta = Math.min(MINUTOS_DIA, fin);
  return hasta > desde ? { inicio: desde, fin: hasta } : null;
}

/**
 * Los huecos que esos eventos bloquean ese día, para la franja de ocupación.
 * Un evento marcado «Disponible» en Google no bloquea nada.
 */
export function ocupacionDeEventos(
  eventos: EventoCalendario[],
  dia: string
): { inicio: number; fin: number }[] {
  return eventos
    .filter((e) => e.ocupa)
    .map((e) => tramoDelDia(e, dia))
    .filter((t): t is { inicio: number; fin: number } => t !== null);
}

export interface BloqueExterno {
  evento: EventoCalendario;
  /** Porcentaje de la jornada de APERTURA a CIERRE, como los bloques de cita. */
  top: number;
  alto: number;
  desde: string;
  hasta: string;
  corto: boolean;
}

function hhmm(minutos: number): string {
  return `${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, '0')}`;
}

/**
 * Coloca los eventos de un día en la rejilla.
 *
 * A diferencia de las citas, uno que se sale del horario se RECORTA a la
 * jornada en vez de irse a «fuera de horario»: esa lista es para citas que
 * alguien tiene que atender, y un congreso de 8 a 20 sí tapa la jornada. Los de
 * todo el día van aparte, como aviso encima de la rejilla.
 */
export function colocarEventos(
  eventos: EventoCalendario[],
  dia: string
): { bloques: BloqueExterno[]; todoElDia: EventoCalendario[] } {
  const apertura = APERTURA * 60;
  const cierre = (cierreDe(dia) ?? CIERRE) * 60;
  const jornada = (CIERRE - APERTURA) * 60;
  const bloques: BloqueExterno[] = [];
  const todoElDia: EventoCalendario[] = [];

  for (const evento of eventos) {
    if (evento.todoElDia) {
      if (tramoDelDia(evento, dia)) todoElDia.push(evento);
      continue;
    }
    const tramo = tramoDelDia(evento, dia);
    if (!tramo) continue;
    const inicio = Math.max(tramo.inicio, apertura);
    const fin = Math.min(tramo.fin, cierre);
    if (fin <= inicio) continue;

    bloques.push({
      evento,
      top: ((inicio - apertura) / jornada) * 100,
      alto: ((fin - inicio) / jornada) * 100,
      desde: hhmm(tramo.inicio),
      hasta: hhmm(tramo.fin),
      corto: fin - inicio <= 30,
    });
  }

  return { bloques, todoElDia };
}
